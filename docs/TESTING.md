# Prüfungen

## Automatisiert

„Deploy“ steht für `deploy.yml`, „Starter“ für `starterkit-tests.yml`.

| Prüfung                                    | Befehl                                            | Wo                     |
| ------------------------------------------ | ------------------------------------------------- | ---------------------- |
| Komponentenstruktur, Namenskollisionen     | `npm run check`                                   | lokal, Deploy, Starter |
| ESLint, Stylelint, Prettier                | `npm run check`                                   | lokal, Deploy, Starter |
| Design Tokens: definiert, keine Farbskalen | `node scripts/check-tokens.js` (Teil von `check`) | lokal, Deploy, Starter |
| Twig: Einrückung, Kopfkommentar, `only`    | `node scripts/lint-twig.js` (Teil von `lint`)     | lokal, Deploy, Starter |
| Build: Vite-Manifest, Dateien, ohne `.map` | `node scripts/check-build.js`                     | lokal, Deploy, Starter |
| Smoke-Test der deployten Website           | Schritt „Smoke-Test“                              | Deploy                 |
| Twig-Syntax mit Craft-Erweiterungen        | `php scripts/craft/lint-twig.php`                 | DDEV, Starter          |
| Bundle-Grössen (30 KB JS / 25 KB CSS gzip) | `npm run analyze`                                 | lokal, Starter         |
| Installation, zweiter Lauf, Config-Diff    | `starterkit-tests.yml`                            | Starter                |
| CTA-Instanzen mit gemeinsamer `fieldUid`   | `php scripts/craft/test-content.php check-cta`    | DDEV, Starter          |
| Browser, axe, Interaktionen, Screenshots   | `npm run test:e2e`                                | Host, Starter          |
| Kontrast der Farb-Tokens, beide Themes     | `npx playwright test contrast`                    | Host, Starter          |

Screenshots landen in `test-results/screenshots`, mit `SCREENSHOT_DIR` lässt sich ein anderes Ziel setzen, etwa für Vorher-nachher-Vergleiche. Nach einer Änderung der Markenfarben in `theme.css` immer den Kontrasttest laufen lassen.

Für die Matrix-Tests muss die Testseite vorhanden sein: `ddev exec php scripts/craft/test-content.php seed`. Entfernen mit `remove`. Das Skript läuft nur in `dev`, ausser `STARTER_ALLOW_TEST_CONTENT=1` ist gesetzt.

## Starterkit-Tests

`.github/workflows/starterkit-tests.yml` prüft den Starter selbst in einem Job: Qualität, Build, Bundle-Grössen, Craft-Installation aus der Project Config gegen MariaDB 11.4, zweiter Lauf ohne Änderungen, Config-Diff, Twig-Syntax, Testinhalte und CTA-Instanzen, lokaler PHP-Webserver mit Smoke-Test und Playwright mit axe. Berichte liegen danach als Artefakt `playwright-report` beim Lauf.

Start: GitHub → Actions → Starterkit-Tests → „Run workflow“, Branch wählen. Der Workflow läuft nur manuell, deployt nie und ist keine Voraussetzung für das Deployment einer Kundenwebsite. Vor jeder neuen Starterversion laufen lassen.

## Manuell

Automatisierte Prüfungen belegen keine vollständige Barrierefreiheit. Vor jeder Abnahme zusätzlich prüfen:

### Tastatur

- [ ] Alle Bedienelemente der Seite mit Tab, Shift+Tab, Enter, Leertaste und Pfeiltasten erreichbar und bedienbar
- [ ] Fokus jederzeit sichtbar und nie hinter Header oder Overlays verborgen
- [ ] Skip-Link als erstes fokussierbares Element
- [ ] Offcanvas, Dialog und Galerie halten den Fokus und geben ihn beim Schliessen zurück
- [ ] Dropdown und Tooltip schliessen mit Esc
- [ ] Keine Tastaturfallen in eingebetteten Inhalten

### Zoom und Textgrösse

- [ ] Browser-Zoom 200 % und 400 % (entspricht 320 px Breite): kein horizontales Scrollen ausser bei Tabellen und Slider, kein abgeschnittener Inhalt
- [ ] Nur Textgrösse vergrössern (Firefox „Nur Text zoomen“): Layout bleibt nutzbar
- [ ] Textabstände nach WCAG 1.4.12 (Bookmarklet) ohne Überlappungen

### Erster Paint und Themes

- [ ] Mit gespeichertem Dark-Theme neu laden (auch mit gedrosseltem Netz): kein heller Blitz
- [ ] Systemmodus: Betriebssystem-Theme umschalten, Seite folgt ohne Neuladen
- [ ] JavaScript deaktiviert: Systemfarben greifen, Inhalte von Tabs und Accordion sind lesbar, mobiles Menü bietet einen Fallback
- [ ] Native Formularelemente (Select, Datei, Checkbox) in beiden Themes lesbar

### Bewegung und Medien

- [ ] `prefers-reduced-motion: reduce`: keine Slide- oder Scroll-Animationen
- [ ] Video lädt erst nach Klick, kein Request an YouTube beim Seitenaufruf
- [ ] Screenreader-Stichprobe (VoiceOver oder NVDA): Überschriftenstruktur, Landmarks, Formularfehler, Live-Region der Toasts

### Redaktion

- [ ] Im Control Panel jede Matrix-Option einmal setzen und die Wirkung im Frontend prüfen
- [ ] Bild mit Focal Point und sehr kleines Bild (kein Hochskalieren)
- [ ] CTA zweimal auf einer Seite mit unterschiedlichen Werten, speichern, neu laden
