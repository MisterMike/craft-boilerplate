#!/usr/bin/env bash
# Gemeinsamer Einstieg für neue Projekte; die Setup-Logik bleibt zentral.

set -euo pipefail

exec bash "$(dirname "$0")/setup.sh" "$@"
