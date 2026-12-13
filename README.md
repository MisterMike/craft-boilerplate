# Craft Starter

Klonbares Starterkit für Schweizer Kundenwebsites mit Craft CMS 5, Tailwind CSS 4 und Alpine.js 3.
Nach einem frischen Clone genügen wenige Eingaben, um lokal Startseite, Styleguide und Control Panel zu öffnen.

Starterversion: siehe `version` in `package.json` und [CHANGELOG.md](CHANGELOG.md).

## Voraussetzungen

Auf dem Host werden nur Git, eine laufende Containerumgebung (z. B. OrbStack, Docker Desktop, Colima) und [DDEV](https://ddev.com) ab 1.24 benötigt. PHP, Composer, Node und MariaDB laufen im Container.

| Komponente | Version                                                   |
| ---------- | --------------------------------------------------------- |
| PHP        | 8.4 (DDEV)                                                |
| MariaDB    | 11.4 (DDEV)                                               |
| Node       | 24 LTS (`.nvmrc`, DDEV)                                   |
| Craft CMS  | 5.x (`composer.lock`), Edition Solo                       |
| Plugins    | CKEditor, Vite (nystudio107)                              |
| Frontend   | Vite 8, Tailwind CSS 4, Alpine.js 3 (`package-lock.json`) |

## Start

```bash
./setup.sh
```

Das Skript fragt beim ersten Lauf nach Projektname, Handle, lokaler Domain, Sprache (Standard `de-CH`), Zeitzone (Standard `Europe/Zurich`) und den lokalen Admin-Daten. Das Passwort wird verdeckt abgefragt und über stdin an Craft übergeben, es landet weder in Protokollen noch in der Shell-Historie.

Ablauf: DDEV konfigurieren und starten → `.env` aus `.env.example` → `composer install` → `npm ci` → App-ID und Security Key erzeugen → Upload-Verzeichnisse → Craft-Installation aus der Project Config inklusive Plugins → Build → Smoke-Test → Ausgabe der URLs.

`setup.sh` darf beliebig oft laufen. Vorhandene Werte in `.env`, Schlüssel, Inhalte und Admin-Konten bleiben erhalten. Bei bestehender Installation führt es `craft up` aus. Eine Datenbank mit Tabellen, aber ohne Craft-Installation, wird nicht angetastet: Das Skript bricht mit einem Hinweis ab.

Ohne Rückfragen, z. B. für Automatisierung:

```bash
SETUP_NONINTERACTIVE=1 SETUP_PROJECT_NAME="Muster AG" SETUP_HANDLE=muster \
SETUP_ADMIN_EMAIL=admin@example.test SETUP_ADMIN_USER=admin SETUP_ADMIN_PASSWORD='…' ./setup.sh
```

### URLs (Standard-Handle `craft-starter`)

- Website: https://craft-starter.ddev.site/
- Styleguide (nur `CRAFT_ENVIRONMENT=dev`): https://craft-starter.ddev.site/styleguide
- Control Panel: https://craft-starter.ddev.site/admin
- Mailpit: `ddev mailpit`

## Befehle

Alle npm-Befehle im Container ausführen (`ddev npm run …`), damit `node_modules` zur Container-Architektur passt. Ausnahme: die Browser-Tests laufen auf dem Host (siehe [Tests](#tests)).

| Befehl                                                                 | Zweck                                                         |
| ---------------------------------------------------------------------- | ------------------------------------------------------------- |
| `ddev npm run dev`                                                     | Vite mit HTTPS, HMR und Twig-Reload (Port 5173)               |
| `ddev npm run build`                                                   | Produktionsbuild nach `web/dist/` (gehasht, ohne Sourcemaps)  |
| `ddev npm run check`                                                   | Komponentenprüfung, Lint und Formatprüfung                    |
| `ddev npm run lint` / `lint:fix`                                       | ESLint, Stylelint, Twig-Prüfung                               |
| `ddev npm run format` / `format:check`                                 | Prettier                                                      |
| `ddev npm run analyze`                                                 | Initiales JS/CSS gzip gegen Budget (30 KB / 25 KB)            |
| `ddev exec node scripts/check-build.js`                                | Build prüfen: Vite-Manifest, Dateien daraus, keine Sourcemaps |
| `ddev npm run component -- content/event-card --alpine`                | Neue Komponente erzeugen; ohne Argument interaktiv            |
| `npm run test:e2e`                                                     | Playwright mit axe (auf dem Host)                             |
| `ddev exec php scripts/craft/lint-twig.php`                            | Twig-Syntax aller Templates mit Craft-Erweiterungen           |
| `ddev exec php scripts/craft/test-content.php seed\|check-cta\|remove` | Testseite `/starter-test` mit allen Matrix-Blöcken            |

Ohne laufenden Devserver nutzt Craft automatisch den letzten Build. Nach `npm run dev` daher vor dem Commit einmal `npm run build` ausführen, wenn der Build lokal weiterhin gebraucht wird.

## Struktur

```
config/               Craft-Konfiguration, Project Config, Routen (Styleguide nur in dev)
frontend/
  css/                app.css (Layer-Reihenfolge), theme.css (Tokens), base/, layout/, utilities/
  js/                 app.js, alpine.js, stores/, services/, utils/
  images/             Beispielbilder für den Styleguide
templates/
  _components/<gruppe>/<name>/   Twig, CSS und bei Bedarf JS pro Komponente
  _layouts/ _partials/            Grundlayout, Head, Theme-Init, Matrix-Ausgabe
  _icons/                         Lokale SVG-Icons (currentColor), von Twig zur Laufzeit gelesen
  _matrix/                        Zuordnung Matrix-Handle → Adapter-Template
  _entries/                       Homepage, Page
  _errors/                        403, 404, 500, 503
  _styleguide/                    Entwicklungs-Styleguide
scripts/              Setup-, Prüf-, Generator- und Craft-Hilfsskripte (nicht deployt)
tests/e2e/            Playwright-Tests
web/                  Document Root (index.php, .htaccess, maintenance.html, dist/)
deployment-exclude-list.txt   Was rsync beim Deployment nicht überträgt und nicht löscht
```

Komponentengruppen: `ui`, `content`, `navigation`, `media`, `forms`. CSS und Alpine-Module werden über `import.meta.glob` automatisch eingebunden, es gibt keine manuelle Importliste. Aus `mobile-navigation.js` wird die Alpine-Komponente `mobileNavigation`. Gleichnamige Komponenten in verschiedenen Gruppen brechen Build und `npm run check` mit beiden Pfaden ab.

## Inhaltsmodell

- Sections: `homepage` (Single) und `pages` (Structure, drei Ebenen)
- Volumes: `images` (mit Alt-Text-Feld) und `documents`, lokal unter `web/uploads/`
- Feldpool: `plainText`, `textPlainMultiline`, `richText`, `singleLink`, `lightswitch`, `integerNumber`, `assetSingle`, `assetMultiple`, `entrySingle`, `entryMulti`, `dateField`, `datetimeField`, `timeField`, `contentMatrix` sowie die Optionsfelder `akzent`, `imageTransformSettings`, `boxTyp`, `boxIcon`, `colorboxColor`
- Matrix-Blöcke: `image`, `text`, `textImage`, `callToAction`, `infobox`, `imageGallery`, `imageSlider`, `colorbox`, `downloads`

Die lokalen Handles folgen der Tabelle im Auftrag. Globale Felder werden über ihre `fieldUid` mehrfach verwendet, z. B. `plainText` als `headline` und `buttonText` im CTA. Alle UIDs wurden mit Craft neu erzeugt. Aus dem Referenzprojekt wurden weder UIDs noch Lizenzschlüssel oder Inhalte übernommen.

Bewusst weggelassen:

- Entry Types `events`, `news`, `partner`, `weather` und `form`: Sie benötigen projektspezifische Daten oder Plugins. Die News-Card bleibt als UI-Komponente im Styleguide.
- `kategorie`: Entries-Relation ohne passende Zielstruktur im Grundsetup.
- `dropdownWeather`, `formieForm`, `dynamicInclude`: Diese Felder hängen von Fremdplugins ab.

Unbekannte Matrix-Typen erscheinen nur im Devmodus als Hinweis und werden sonst übersprungen. Fehlende Medien und leere Felder führen nicht zu Fehlern.

## Entscheidungen

- **Theme:** `templates/_partials/theme-init.twig` wird inline im `<head>` ausgegeben (ca. 0,9 KB gzip). Es setzt `data-theme` vor dem ersten Paint und ist mit dem Alpine-Store verbunden. Ohne Storage-Zugriff funktioniert die Umschaltung im Speicher. Ohne JavaScript greifen `color-scheme` und `light-dark()`.
- **Design Tokens:** `frontend/css/theme.css` ist in elf nummerierte Abschnitte gegliedert. Für ein neues Corporate Design genügen meist Abschnitt 01 (Marken-, Kontrast-, Neutral- und Statusfarben), 03 (Schriften und Grössen), 05 (Abschnittsabstände) und 06 (Radien). Es gibt eine kleine benannte Palette ohne Farbskalen. Komponenten verwenden nur semantische Farben (`--color-*`), Zustände wie Hover und Tönungen entstehen per `color-mix()`. Links, Fokus und ausgewählte Bedienelemente begrenzen die Helligkeit der Markenfarbe, damit auch helle Markenfarben lesbar bleiben. Die Regeln stehen in `AGENTS.md`, die Übersicht unter `/styleguide/foundations`.
- **Akzentflächen:** Das Matrix-Feld `akzent` setzt `data-accent` (`subtle`, `strong`, `brand`). Die Regeln in `theme.css` belegen dort die semantischen Farben neu, sodass alle Komponenten ohne Sonderfälle passen. Folgen zwei Blöcke mit demselben Akzent, setzt `content-matrix.twig` `section--joined` und der Abstand erscheint nur einmal. Projektfarben (z. B. „Creme“, „Dunkelgrün“) sind eine weitere Regel plus eine Feldoption.
- **Farben** nur in OKLCH, neutrale Farben mit Farbton `none`. Die Tailwind-Standardpalette ist entfernt (`--color-*: initial`).
- **Typografie:** Fluide Grössen `--text-h1` bis `--text-small` zwischen 22.5rem und 80rem Viewportbreite. Die Überschriften sind zentral in `base/typography.css` definiert; `.h1` bis `.h6` trennen die optische Grösse von der Dokumenthierarchie.
- **Cascade Layers** in der Reihenfolge theme, base, vendors, layout, components, utilities. Komponenten-CSS kommt aus einem eigenen Modul (`component-styles.js`), damit die Layer-Deklaration im Bundle zuerst steht.
- **Styleguide-CSS** wird getrennt erzeugt, damit Demo-Klassen das Website-CSS nicht vergrössern. Die Route ist serverseitig nur in `dev` registriert, in Produktion antwortet sie mit 404.
- **Video** als Zwei-Klick-Lösung: YouTube und Vimeo laden erst nach dem Klick.
- **Bilder:** Kein Hochskalieren, auch nicht bei Seitenverhältnis-Crop. AVIF und WebP nur, wenn der Server sie unterstützt.
- **CSRF:** Tokens werden zur Laufzeit über `/actions/users/session-info` geholt, nicht ins gecachte HTML geschrieben. Das ist Blitz-kompatibel.
- **Twig-Prüfung:** Es gibt keinen ausgereiften Twig-Formatter für Craft-Syntax. Darum prüft `scripts/lint-twig.js` Einrückung, Tabs, Kopfkommentare und `only` bei Komponenten-Includes. `scripts/craft/lint-twig.php` parst alle Templates mit der Twig-Umgebung von Craft.

## Tests

```bash
npx playwright install chromium   # einmalig auf dem Host
ddev exec php scripts/craft/test-content.php seed   # für die Matrix-Tests
npm run test:e2e
```

Die Tests laufen auf dem Host gegen `PRIMARY_SITE_URL` aus `.env` oder `BASE_URL`. Abgedeckt sind Konsole, axe (WCAG 2.2 AA), horizontaler Überlauf, Skip-Link, mobiles Menü, Dropdown, Dialog mit Fokusrückgabe, Accordion, Tabs, Galerie, Toast, Theme-Persistenz, Systemwechsel, fehlender Storage, Darstellung ohne JS, Formulare, Matrix mit Craft-Daten und Bildtransforms. Screenshots in 390 × 844, 768 × 1024 und 1440 × 1000 in beiden Themes landen unter `test-results/screenshots/`.

Automatisierte Tests belegen keine vollständige Barrierefreiheit. Manuelle Prüfungen: siehe [docs/TESTING.md](docs/TESTING.md).

## CI/CD

Zwei getrennte Workflows unter `.github/workflows/`:

- `deploy.yml`: Standard für Kundenprojekte. Ein Job auf einem Runner: Konfiguration prüfen, `npm run check`, Build mit Manifestprüfung, optional DB-Backup, rsync mit `deployment-exclude-list.txt`, Composer und `craft up` auf dem Server, Smoke-Test. `develop` geht nach Staging, `main` nach Produktion. „Run workflow“ zeigt standardmässig nur die Dateiänderungen (Dry-Run). Im Starter ausgeschaltet. Aktivieren mit der Repository-Variable `DEPLOY_ENABLED=true` und GitHub Environments, siehe [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).
- `starterkit-tests.yml`: umfassende Prüfung des Starters selbst. Nur manuell über „Run workflow“, ohne Deployment. Enthält Installation aus der Project Config mit MariaDB, Idempotenz, Config-Diff, Twig-Syntax, CTA-Instanzen, Bundle-Grössen und Browser-Tests. Siehe [docs/TESTING.md](docs/TESTING.md#starterkit-tests).

## Deployment

Siehe [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).
