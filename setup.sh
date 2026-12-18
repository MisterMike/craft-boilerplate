#!/usr/bin/env bash
# Einrichtung des Craft-Starters mit DDEV.
#
# Fragt Projektdaten und lokale Admin-Daten ab, startet DDEV, installiert
# Abhängigkeiten, installiert Craft aus der versionierten Project Config,
# baut das Frontend und prüft die wichtigsten URLs.
#
# Wiederholbar: Vorhandene .env-Werte, Schlüssel, Datenbankinhalte und
# Admin-Konten bleiben unverändert.
#
# Nicht-interaktiv (z. B. für Tests): SETUP_NONINTERACTIVE=1 sowie optional
# SETUP_PROJECT_NAME, SETUP_HANDLE, SETUP_DOMAIN, SETUP_LANGUAGE, SETUP_TIMEZONE,
# SETUP_ADMIN_EMAIL, SETUP_ADMIN_USER und SETUP_ADMIN_PASSWORD setzen.

set -euo pipefail

cd "$(dirname "$0")"
source scripts/setup/env.sh

NONINTERACTIVE="${SETUP_NONINTERACTIVE:-0}"

# Hilfe und Argumente funktionieren auch ohne installierte Containerwerkzeuge.
case "${1:-}" in
    -h|--help)
        cat <<'HELP'
Aufruf: ./init.sh [--non-interactive]

Startet DDEV, installiert Abhängigkeiten und Craft und baut das Frontend.
Vorhandene Umgebungswerte, Schlüssel und Inhalte bleiben erhalten.

Optionen:
    --non-interactive   Standardwerte und SETUP_*-Variablen ohne Rückfragen nutzen
    -h, --help          Diese Hilfe anzeigen

Projektdaten: SETUP_PROJECT_NAME, SETUP_HANDLE, SETUP_DOMAIN,
             SETUP_LANGUAGE, SETUP_TIMEZONE
Neue Installation: SETUP_ADMIN_EMAIL, SETUP_ADMIN_USER, SETUP_ADMIN_PASSWORD
Das Admin-Passwort muss mindestens 8 Zeichen lang sein.
HELP
        exit 0
        ;;
    --non-interactive)
        NONINTERACTIVE=1
        shift
        ;;
esac

[ "$#" -eq 0 ] || { printf 'Unbekanntes Argument: %s\n' "$1" >&2; exit 1; }

# Ausgabe
step() { printf '\n\033[1m==> %s\033[0m\n' "$1"; }
info() { printf '    %s\n' "$1"; }
fail() { printf '\n\033[31mFehler: %s\033[0m\n' "$1" >&2; exit 1; }

# Eingabe mit Standardwert; im nicht-interaktiven Modus gilt der Standard
ask() {
    local prompt="$1"
    local default="$2"
    local answer=""

    if [ "$NONINTERACTIVE" = "1" ]; then
        printf '%s' "$default"
        return
    fi

    read -r -p "    ${prompt} [${default}]: " answer </dev/tty \
        || fail "Keine Terminaleingabe möglich. Für Automatisierung --non-interactive verwenden."
    printf '%s' "${answer:-$default}"
}

# Verdeckte Passworteingabe mit Bestätigung; wird nie ausgegeben oder protokolliert
ask_password() {
    local first second

    if [ "$NONINTERACTIVE" = "1" ]; then
        [ -n "${SETUP_ADMIN_PASSWORD:-}" ] || fail "SETUP_ADMIN_PASSWORD fehlt."
        [ "${#SETUP_ADMIN_PASSWORD}" -ge 8 ] || fail "Das Admin-Passwort muss mindestens 8 Zeichen lang sein."
        printf '%s' "$SETUP_ADMIN_PASSWORD"
        return
    fi

    while true; do
        read -r -s -p "    Admin-Passwort (mind. 8 Zeichen): " first </dev/tty || fail "Passworteingabe abgebrochen."
        printf '\n' >&2
        read -r -s -p "    Passwort wiederholen: " second </dev/tty || fail "Passworteingabe abgebrochen."
        printf '\n' >&2

        if [ "${#first}" -lt 8 ]; then
            printf '    Das Passwort ist zu kurz.\n' >&2
        elif [ "$first" != "$second" ]; then
            printf '    Die Passwörter stimmen nicht überein.\n' >&2
        else
            printf '%s' "$first"
            return
        fi
    done
}

craft() { ddev exec php craft "$@"; }

# ---------------------------------------------------------------------------
step "Voraussetzungen prüfen"

command -v ddev >/dev/null || fail "DDEV ist nicht installiert: https://ddev.readthedocs.io"
command -v docker >/dev/null || fail "Die Docker-CLI fehlt. Bitte eine Containerumgebung installieren."
command -v curl >/dev/null || fail "curl ist nicht installiert."
docker info >/dev/null 2>&1 || fail "Die Containerumgebung (z. B. Docker, OrbStack) läuft nicht."
info "DDEV $(ddev --version | awk '{print $3}') gefunden."

# ---------------------------------------------------------------------------
step "Projektdaten"

current_name="$(awk -F': ' '/^name:/ {print $2}' .ddev/config.yaml)"
directory_handle="$(basename "$PWD" | tr '[:upper:]' '[:lower:]' | sed -E 's/[^a-z0-9]+/-/g; s/^-+|-+$//g')"

if [ -f .env ]; then
    info ".env vorhanden, bestehende Werte werden übernommen."
    handle="$current_name"
else
    default_handle="${SETUP_HANDLE:-$directory_handle}"
    [ "$current_name" != "craft-starter" ] && default_handle="${SETUP_HANDLE:-$current_name}"

    default_name="$(printf '%s' "$default_handle" | awk -F- '{ for (i = 1; i <= NF; i++) $i = toupper(substr($i, 1, 1)) substr($i, 2) } 1' OFS=' ')"
    project_name="$(ask 'Projektname' "${SETUP_PROJECT_NAME:-$default_name}")"
    handle="$(ask 'Handle (DDEV-Projektname)' "$default_handle")"
    domain="$(ask 'Lokale Domain' "${SETUP_DOMAIN:-${handle}.ddev.site}")"
    language="$(ask 'Sprache' "${SETUP_LANGUAGE:-de-CH}")"
    timezone="$(ask 'Zeitzone' "${SETUP_TIMEZONE:-Europe/Zurich}")"

    [[ "$handle" =~ ^[a-z0-9][a-z0-9-]*$ ]] || fail "Ungültiger Handle: nur Kleinbuchstaben, Ziffern und Bindestriche."
    [[ "$domain" =~ ^[a-z0-9.-]+$ ]] || fail "Ungültige Domain."

    # DDEV-Konfiguration nur bei Abweichungen anpassen
    ddev_args=()
    if [ "$handle" != "$current_name" ]; then
        # DDEV bindet den Projektpfad an den bisherigen Namen. Nur die lokale
        # Registrierung lösen; Datenvolumes des alten Namens bleiben erhalten.
        info "DDEV-Registrierung für ${current_name} vor der Umbenennung lösen."
        ddev stop --unlist
        ddev_args+=("--project-name=${handle}")
    fi
    [ "$domain" != "${handle}.ddev.site" ] && ddev_args+=("--additional-fqdns=${domain}")
    ddev_args+=("--timezone=${timezone}")
    ddev config "${ddev_args[@]}" >/dev/null

    # .env aus der Vorlage erzeugen
    (umask 077; cp .env.example .env)
    for key in CRAFT_SYSTEM_NAME CRAFT_SITE_NAME CRAFT_SITE_LANGUAGE CRAFT_TIMEZONE PRIMARY_SITE_URL; do
        awk -v key="$key" -F= '$1 != key' .env > .env.tmp && cat .env.tmp > .env && rm -f .env.tmp
    done
    env_set_default CRAFT_SYSTEM_NAME "$project_name"
    env_set_default CRAFT_SITE_NAME "$project_name"
    env_set_default CRAFT_SITE_LANGUAGE "$language"
    env_set_default CRAFT_TIMEZONE "$timezone"
    env_set_default PRIMARY_SITE_URL "https://${domain}"
    info ".env erstellt."
fi

site_url="$(env_get PRIMARY_SITE_URL)"
[ -n "$site_url" ] || fail "PRIMARY_SITE_URL fehlt in .env."

# Der Tabellencheck und alle Craft-Befehle müssen dieselbe lokale Datenbank verwenden.
[ "$(env_get CRAFT_ENVIRONMENT)" = "dev" ] || fail "Init ist nur für CRAFT_ENVIRONMENT=dev vorgesehen."
[ "$(env_get CRAFT_DB_SERVER)" = "db" ] && [ "$(env_get CRAFT_DB_DATABASE)" = "db" ] \
    || fail "Init benötigt die lokale DDEV-Datenbank (CRAFT_DB_SERVER=db, CRAFT_DB_DATABASE=db)."

# ---------------------------------------------------------------------------
step "DDEV starten"

ddev start >/dev/null
info "Projekt $(awk -F': ' '/^name:/ {print $2}' .ddev/config.yaml) läuft."

# ---------------------------------------------------------------------------
step "Abhängigkeiten installieren"

ddev composer install --no-interaction --no-progress
ddev npm ci --no-audit --no-fund

# ---------------------------------------------------------------------------
step "Schlüssel und Verzeichnisse"

# Erzeugt App-ID und Security Key nur, wenn sie fehlen; Ausgabe unterdrückt,
# damit keine Schlüssel im Terminal oder in CI-Protokollen erscheinen
[ -n "$(env_get CRAFT_APP_ID)" ] || craft setup/app-id >/dev/null
[ -n "$(env_get CRAFT_SECURITY_KEY)" ] || craft setup/keys >/dev/null
info "App-ID und Security Key vorhanden."

mkdir -p web/uploads/images web/uploads/documents storage
info "Upload-Verzeichnisse vorhanden."

# ---------------------------------------------------------------------------
step "Craft installieren"

if craft install/check >/dev/null 2>&1; then
    info "Craft ist bereits installiert. Ausstehende Migrationen und Project Config werden angewendet."
    craft up --interactive=0
else
    table_count="$(ddev mysql -N -e 'SHOW TABLES' 2>/dev/null | wc -l | tr -d ' ')"

    if [ "$table_count" != "0" ]; then
        fail "Die Datenbank enthält ${table_count} Tabellen, aber keine vollständige Craft-Installation.
       Es wird nichts gelöscht. Datenbank prüfen, ggf. sichern (ddev export-db) und manuell leeren."
    fi

    admin_email="$(ask 'Admin-E-Mail' "${SETUP_ADMIN_EMAIL:-admin@example.test}")"
    admin_user="$(ask 'Admin-Benutzername' "${SETUP_ADMIN_USER:-admin}")"
    admin_password="$(ask_password)"

    # Passwort nur über stdin an den Container übergeben
    printf '%s\n' "$admin_password" | ddev exec bash scripts/setup/craft-install.sh "$admin_email" "$admin_user"
    unset admin_password

    craft install/check >/dev/null 2>&1 || fail "Die Craft-Installation ist fehlgeschlagen."
    info "Craft installiert, Plugins aus der Project Config aktiviert."
fi

# ---------------------------------------------------------------------------
step "Frontend bauen"

ddev npm run check
ddev npm run build
ddev exec node scripts/check-build.js frontend/js/styleguide.js

# ---------------------------------------------------------------------------
step "Smoke-Test"

smoke_failed=0
check_url() {
    local url="$1"
    local expected="$2"
    local status

    status="$(curl -sk --connect-timeout 5 --max-time 30 -o /dev/null -w '%{http_code}' "$url" || true)"

    if [ "$status" = "$expected" ]; then
        info "OK   ${status}  ${url}"
    else
        info "FEHL ${status}  ${url} (erwartet ${expected})"
        smoke_failed=1
    fi
}

check_url "${site_url}/" 200
check_url "${site_url}/styleguide" 200
check_url "${site_url}/admin/login" 200
check_url "${site_url}/setup-smoke-test-404" 404

# Erreichbarkeit aus dem PHP-Container prüfen
if [ "$(ddev exec curl -sk --connect-timeout 5 --max-time 30 -o /dev/null -w '%{http_code}' "${site_url}/")" = "200" ]; then
    info "OK   200  ${site_url}/ (aus dem Web-Container)"
else
    info "FEHL Startseite aus dem Web-Container nicht erreichbar"
    smoke_failed=1
fi

[ "$smoke_failed" = "0" ] || fail "Der Smoke-Test ist fehlgeschlagen."

# ---------------------------------------------------------------------------
step "Fertig"

cat <<INFO
    Website:        ${site_url}/
    Styleguide:     ${site_url}/styleguide
    Control Panel:  ${site_url}/admin

    Entwicklung mit HMR:  ddev npm run dev
    Tests:                npm run test:e2e   (siehe README)
INFO
