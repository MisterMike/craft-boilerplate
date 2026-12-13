# Changelog

Alle wesentlichen Änderungen am Starterkit. Format nach [Keep a Changelog](https://keepachangelog.com/de/1.1.0/), Versionierung nach [Semantic Versioning](https://semver.org/lang/de/). Die Starterversion steht in `package.json`.

Projekte, die aus diesem Starter entstehen, sind eigenständige Momentaufnahmen. Es gibt keinen automatischen Rückabgleich.

## [Unreleased]

### Geändert

- CI/CD vereinfacht: `ci.yml` ersetzt durch `deploy.yml` (ein Job: Check, Build, rsync, Composer und `craft up` auf dem Server, Smoke-Test) und `starterkit-tests.yml` (umfassende Tests, nur manuell, ohne Deployment)
- Deployment überträgt das ganze Projekt ausser den Einträgen in `deployment-exclude-list.txt` statt eines festen Release-Verzeichnisses. Composer läuft auf dem Server, `vendor/` wird nicht mehr übertragen.
- Zielverzeichnis wird vor rsync geprüft (Pfadformat, nicht Root/Home, `.env` mit passendem `CRAFT_ENVIRONMENT`)
- Optional: DB-Backup vor der Übertragung (`DEPLOY_BACKUP`), Leeren von `web/cpresources/` für Hostpoint/NFS (`CLEAR_CP_RESOURCES`), HTTP-Auth für den Smoke-Test (`SITE_BASIC_AUTH`)
- `config/license.key` wird nicht mehr versioniert oder deployt, sondern bleibt auf dem Server
- Icons von `frontend/icons/` nach `templates/_icons/`, Theme-Initialisierung von `frontend/js/theme-init.js` nach `templates/_partials/theme-init.twig`; `frontend/` enthält nur noch Build-Quellen und wird nicht deployt
- `DEPLOY_BACKUP=true` bricht ab, wenn Craft, `vendor/` oder die Datenbank fehlen, statt das Backup zu überspringen
- Smoke-Test ohne Abruf von Assets, damit `SITE_BASIC_AUTH` nur an `SITE_URL` geht
- `check-build.js` mit fester Manifest-Konstante; `frontend/js/styleguide.js` ist nur in `starterkit-tests.yml` Pflicht
- Exclude-Liste und `.gitignore` um `auth.json`, `.npmrc`, Lint-Caches und `coverage/` ergänzt

### Neu

- `scripts/check-build.js` prüft Vite-Manifest, alle Dateien daraus und fehlende Sourcemaps
- Dry-Run für manuelle Deployments (`dry_run`, standardmässig aktiv): zeigt nur die rsync-Änderungen

### Behoben

- Icons und Theme-Initialisierung fehlten in Produktion, weil Twig sie aus `frontend/` las und das alte Release-Verzeichnis `frontend/` nicht enthielt. Beide liegen jetzt unter `templates/`.

### Entfernt

- `.github/workflows/ci.yml`, `scripts/deploy/backup.sh`, `scripts/deploy/remote.sh`, Variable `SERVER_PHP_VERSION`

## [1.0.0] – 2026-12-12

### Neu

- DDEV-Umgebung mit PHP 8.4, MariaDB 11.4, Node 24 und HTTPS-Vite-Port; idempotentes `setup.sh` mit verdeckter Passwortabfrage, Schlüsseln pro Installation und Smoke-Test
- Craft CMS 5 mit CKEditor und Craft Vite; Project Config mit Homepage (Single), Pages (Structure), Volumes für Bilder und Dokumente, generischem Feldpool und neun Matrix-Blöcken
- Frontend mit Vite 8, Tailwind CSS 4 und Alpine.js 3; Cascade Layers, OKLCH-Tokens, Light/Dark/System-Theme ohne Flackern
- Komponenten in den Gruppen ui, content, navigation, media und forms mit automatischer CSS- und Alpine-Erkennung
- Komponenten-Generator (`npm run component`) mit interaktivem Modus
- Zentrale Bildkomponente mit Transforms, srcset, AVIF/WebP nach Serverunterstützung, ohne Hochskalierung
- Entwicklungs-Styleguide unter `/styleguide`
- Fehlerseiten 403, 404, 500, 503 und statische Wartungsseite
- ESLint, Stylelint, Prettier, Twig-Prüfungen, Bundle-Analyse, Playwright mit axe
- GitHub Actions für Qualität, Build und Installationstest sowie optionales rsync-Deployment nach Staging und Produktion (standardmässig aus)
- Dokumentation zu Setup, Tests und Deployment

### Geändert

- Design-Token-System vereinfacht: `theme.css` in elf nummerierten Abschnitten, kleine benannte Palette statt Farbskalen (`--neutral-*`, `--primary-100…900` entfernt), semantische Typografie (`--text-h1…h6`, `body`, `lead`, `small`) mit korrigierter fluider Berechnung, funktionale Radien und Schatten, Zustände per `color-mix()`
- Styleguide-Übersicht liest die Tokens direkt aus dem CSS und zeigt aufgelöste Werte mit kopierbarem `var()`
- Akzentflächen über `data-accent` mit lokal neu belegten semantischen Farben, neue Option „Markenfarbe“ (`brand`) im Feld `akzent`; gleiche Akzente hintereinander teilen den Abstand (`section--joined`); Footer schliesst bündig an farbige Abschnitte an
- Neue Prüfungen `scripts/check-tokens.js` und `tests/e2e/contrast.spec.js`; Token-Regeln in `AGENTS.md`
