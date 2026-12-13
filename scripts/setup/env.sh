#!/usr/bin/env bash
# Hilfsfunktionen für die .env-Datei. Werden von setup.sh eingebunden.
# Vorhandene Werte bleiben erhalten; nur fehlende oder leere Schlüssel werden gesetzt.

# Liest den Wert eines Schlüssels (ohne umschliessende Anführungszeichen).
env_get() {
    local key="$1"
    local file="${2:-.env}"

    [ -f "$file" ] || return 0
    # Fehlender Schlüssel ist kein Fehler (pipefail)
    { grep -E "^${key}=" "$file" || true; } | tail -n 1 | cut -d= -f2- | sed -E 's/^"(.*)"$/\1/'
}

# Setzt einen Schlüssel nur, wenn er fehlt oder leer ist.
env_set_default() {
    local key="$1"
    local value="$2"
    local file="${3:-.env}"
    local current

    current="$(env_get "$key" "$file")"

    if [ -n "$current" ]; then
        return 0
    fi

    # Werte mit Leerzeichen in Anführungszeichen setzen
    if [[ "$value" == *" "* ]]; then
        value="\"${value}\""
    fi

    if grep -qE "^${key}=" "$file"; then
        # Ersetzen ohne sed-Sonderzeichenprobleme
        local tmp
        tmp="$(mktemp)"
        awk -v key="$key" -v value="$value" -F= '
            $1 == key { print key "=" value; next }
            { print }
        ' "$file" > "$tmp" && cat "$tmp" > "$file" && rm -f "$tmp"
    else
        printf '%s=%s\n' "$key" "$value" >> "$file"
    fi
}
