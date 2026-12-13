#!/usr/bin/env bash
# Installiert Craft im Web-Container aus der versionierten Project Config.
# Das Admin-Passwort wird über stdin gelesen, damit es weder in der
# Shell-Historie noch in Protokollen auftaucht.
# Aufruf: printf '%s\n' "$PASSWORD" | ddev exec bash scripts/setup/craft-install.sh <email> <username>

set -euo pipefail

email="${1:?E-Mail fehlt}"
username="${2:?Benutzername fehlt}"

# Bestehende Installationen niemals erneut installieren
if php craft install/check >/dev/null 2>&1; then
    echo "Craft ist bereits installiert, Installation wird übersprungen."
    exit 0
fi

IFS= read -r password || true

if [ -z "${password}" ]; then
    echo "Kein Passwort übergeben." >&2
    exit 1
fi

php craft install \
    --interactive=0 \
    --email="${email}" \
    --username="${username}" \
    --password="${password}" \
    --site-name='$CRAFT_SITE_NAME' \
    --site-url='$PRIMARY_SITE_URL' \
    --language='$CRAFT_SITE_LANGUAGE'
