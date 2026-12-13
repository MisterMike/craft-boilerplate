# Craft Starter – Regeln für Änderungen

## Lesbarkeit und Kommentare

- Rücke sämtlichen handgeschriebenen Code konsistent und nach seiner logischen Struktur ein. Verwende vier Leerzeichen pro Ebene, bei YAML zwei. Beachte technisch erforderliche Ausnahmen. Lass generierte Dateien wie Craft Project Config und Lockfiles in ihrem nativen Format.
- Gliedere Twig und JavaScript mit kurzen deutschen Kommentaren vor jedem fachlichen Funktionsbereich. Nutze in Twig unsichtbare Twig-Kommentare und in JS Zeilenkommentare. Benenne Zweck oder Grund, vermeide die Wiederholung einzelner Anweisungen. Auch kleine Dateien erhalten einen kurzen Hinweis zum Zweck.
- Trenne Abschnitte mit Leerzeilen. Brich lange Attribute, Parameterlisten und komplexe Ausdrücke sinnvoll um. Verwende sprechende englische Bezeichner, JSDoc für erklärungsbedürftige Schnittstellen und kurze Methoden. Halte Kommentare bei Änderungen aktuell.
- Übernimm diese Regeln in Generatorvorlagen. Prüfe vor Abgabe Formatierung, Lesbarkeit und Kommentare auch in Twig.

## Komponenten und Frontend

- Eine Komponente pro Ordner unter `templates/_components/<gruppe>/<name>/`. Verwende kebab-case und gleichnamige Twig-, CSS- und bei Bedarf JS-Dateien. Jede Alpine-Komponente hat ein eigenes ES-Modul mit einer Factory als Default-Export. Halte Stores, Services und globale Styles unter `frontend/`. `frontend/` enthält nur Build-Quellen und wird nicht deployt; Dateien, die Twig zur Laufzeit liest (Icons, Inline-Skripte), liegen unter `templates/` (z. B. `templates/_icons/`).
- Dokumentiere Twig-Parameter und übergib sie explizit mit `only`. Löse Craft-Abfragen und das Mapping von Matrix-Feldern vor dem Aufruf der UI-Komponente. Vermeide Abfragen in Schleifen. Übersetze sichtbare Standardtexte. Verwende sichere Twig-Ausgabe und vollständige Tailwind-Klassennamen.
- Tailwind im Markup für Layout, Grid, Flex, Sichtbarkeit und situative Abstände. Wiederkehrende Gestaltung gehört in die jeweilige CSS-Datei. Nutze flaches BEM, native CSS-Regeln, Cascade Layers und semantische Variablen aus `theme.css`. Definiere eigene Farbwerte ausschliesslich in OKLCH. Prüfe beide Themes.
- Bevorzuge natives HTML und Tastaturbedienung. Beachte Fokusführung, reduzierte Bewegung und mehrere Instanzen pro Seite. Entferne Listener und laufende Requests beim Abbau. Lade grosse optionale Bibliotheken bei Bedarf.
- Ergänze neue Komponenten im Entwicklungs-Styleguide einschliesslich Grenzfällen. Prüfe relevante Browser-Tests, `npm run check` und `npm run build` in der Projektumgebung. Melde ausgelassene Tests ausdrücklich.
- Halte private Daten, Zugangsdaten und lokale URLs aus versionierten Dateien heraus. Schütze vorhandene Installationen und Daten. Dokumentiere zusätzliche Abhängigkeiten und Konfigurationsänderungen.

## Deployment und CI

- `.github/workflows/deploy.yml` bleibt schlank: ein Job, `npm run check`, Build, `scripts/check-build.js`, rsync, Composer und `craft up` auf dem Server, Smoke-Test. Keine Browser-Tests, Craft-Installationen oder PHP-Prüfungen auf dem Runner. `npm run check` muss ohne PHP und Datenbank laufen.
- Umfangreiche Prüfungen gehören in `.github/workflows/starterkit-tests.yml`. Er wird nur über `workflow_dispatch` gestartet und deployt nie.
- Keine Hosts, Benutzer, Pfade oder Domains in Workflows. Projektwerte stehen in GitHub Environments (siehe `docs/DEPLOYMENT.md`).
- Neue Dateien und Verzeichnisse werden automatisch deployt. Reine Entwicklungsdateien und neue persistente Serverpfade trägst du in `deployment-exclude-list.txt` ein: am Projekt-Root verankert (`/pfad/`), im passenden Abschnitt, ohne globale Muster wie `*.css` oder `*.js`. Kein `--delete-excluded`.
- Verweise aus Twig auf `@root/frontend/…` sind verboten, weil `frontend/` nicht deployt wird. Prüfe Änderungen an der Liste mit einem rsync-Dry-Run in ein temporäres Verzeichnis. Auf dem Server zeigt „Run workflow“ mit `dry_run` die Änderungen ohne Wirkung.

## Design Tokens

`frontend/css/theme.css` ist die einzige Quelle für projektspezifische Gestaltungsentscheidungen. Halte das System klein. Neue Tokens entstehen nur bei konkretem, wiederholtem Bedarf.

- Behalte die nummerierten Abschnitte 01 bis 11 und ihre Reihenfolge bei. Werte, die pro Kunde angepasst werden, stehen oben.
- **Grundfarben (01):** Wenige benannte Farben, darunter `--primary`, `--secondary`, `--accent` und `--on-*`. Neutrale Farben heissen `--white`, `--black`, `--grey-light`, `--grey` und `--grey-dark` (britisches „grey“); dazu die Statusfarben. Führe keine numerischen oder automatisch generierten Farbskalen ein (`--primary-100`, `--neutral-50`). `node scripts/check-tokens.js` bricht dabei ab.
- Neutrale Farben erhalten den Farbton `none`, z. B. `oklch(97.5% 0 none)`. Sonst verschiebt `color-mix()` in OKLCH den Farbton der Markenfarbe.
- **Komponenten:** Sie verwenden nur semantische Farben (`--color-*`) und funktionale Tokens wie `--gap-*`, `--section-*`, `--radius-*`, `--shadow-*` und `--text-*`. Keine Grundfarben, keine Farbwerte, keine eigenen Paletten. Ausnahme: `var(--black)` und `var(--white)` als Mischpartner in `color-mix()`.
- **Abgeleitete Zustände** werden lokal berechnet. Hover über `color-mix(in oklch, … 85%, var(--black))`, Tönungen über `color-mix(in oklch, var(--color-*) 15%, var(--color-surface))`, neutrale Hover-Flächen über `--color-hover`. Erst wenn dieselbe Ableitung an mehreren Stellen gebraucht wird, wird sie zentral in `theme.css` definiert. Explizite Farben aus dem Corporate Design haben Vorrang vor berechneten.
- **Hell und Dunkel** nur über `light-dark()` in den semantischen Farben, keine zweite Palette. Text, Links und Zustände (`--color-link`, `--color-focus`, `--color-control`) begrenzen die Helligkeit der Markenfarbe, damit auch helle Markenfarben lesbar bleiben. Text auf Markenfarben steuert `--on-*`.
- **Akzentflächen:** Hintergründe von Abschnitten (Matrix-Feld `akzent`) nur über `data-accent` und eine Regel in `theme.css`, die die semantischen Farben lokal neu belegt. Keine parallelen Variablen wie `--akzent-*` und keine Sonderregeln in Komponenten (`[data-accent] .cta`). `--color-surface` ist dort die Fläche für Karten. Neue Akzentfläche: Regel in `theme.css`, Option im Feld `akzent`, Wert in `content-matrix.twig` und in `ACCENTS` in `tests/e2e/contrast.spec.js`.
- **Abschnittsabstände:** Abschnitte haben Innenabstand (`--section-*`), keine negativen Aussenabstände. Gleicher Hintergrund wie der Vorgänger wird im Template als `section--joined` markiert, nicht über CSS-Kombinationen pro Farbe.
- **Typografie:** Semantische Grössen `--text-h1` bis `--text-h6`, `--text-body`, `--text-lead` und `--text-small`. Fluide Werte erreichen Minimum und Maximum exakt bei 22.5rem und 80rem; die Formel steht in `theme.css`. Die Standarddarstellung der Überschriften steht in `base/typography.css`, die optische Grösse lässt sich mit `.h1` bis `.h6` lösen.
- **Abstände:** Nur `--section-*` und `--gap-*` als Tokens. Alles andere über die Tailwind-Spacing-Skala, keine parallele Spacing-Skala.
- **Tailwind:** Nur Tokens, die als Utility gebraucht werden, kommen in `@theme static`, alle anderen in `:root`. Vermeide Namenskollisionen zwischen Namespaces (z. B. keine Farbe `body`, solange `--text-body` eine Schriftgrösse ist).
- Neue Farbtokens nimmst du in `tests/e2e/contrast.spec.js` auf. Die Styleguide-Übersicht liest die Tokens automatisch aus dem CSS. Prüfe beide Themes und mindestens WCAG 2.2 AA.

## Bestehende Felddefinitionen wiederverwenden

Bei jeder neuen oder geänderten Komponente, auch bei Matrix-Eintragstypen, zuerst die globalen Felder unter `config/project/fields/` und vergleichbare Layouts unter `config/project/entryTypes/` prüfen.

1. Verwende ein passendes bestehendes Feld über dessen `fieldUid`. Prüfe neben dem Feldtyp die Einstellungen, insbesondere Mehrzeiligkeit, Übersetzungsmethode, Validierung, erlaubte Quellen, Anzahl der Relationen, Auswahlwerte und Editor-Konfiguration.
2. Vergib Bezeichnung, eindeutigen sprechenden Handle, Hinweise und Pflichtstatus direkt im Feldlayout, soweit Craft dies unterstützt. Nutze in Twig den Handle der Instanz. Ein anderer Name, eine andere Komponente oder eine zusätzliche Verwendung rechtfertigt kein neues globales Feld.
3. Verwende dasselbe Feld bei Bedarf mehrfach im selben Layout, sofern der Feldtyp dies erlaubt. Jede Instanz erhält eine eigene Layout-Element-UID. Erhalte bestehende Instanz-UIDs bei Änderungen.
4. Lege nur dann ein neues globales Feld an, wenn keine vorhandene Definition die Anforderungen erfüllt. Dokumentiere im Änderungsbericht kurz, welches Feld geprüft wurde und welche Einstellung fehlt. Ändere gemeinsam genutzte Einstellungen nur, wenn die Änderung für alle betroffenen Verwendungen beabsichtigt ist.
5. Prüfe im Project-Config-Diff, ob ausschliesslich die erwarteten Felder und Layouts geändert wurden. Teste bei mehrfacher Verwendung mit unterschiedlichen Werten, dass Speichern, erneutes Öffnen und Twig-Ausgabe die Instanzen getrennt behandeln.

## Beispiele aus dem Referenzprojekt

- `callToAction` verwendet `plainText` für `headline` und `buttonText`. Beide Instanzen teilen die Felddefinition und speichern eigene Inhalte.
- Prüfe für mehrzeiligen Text `textPlainMultiline`, für formatierten Inhalt `richText`.
- Wähle je nach Anzahl und zugelassenen Quellen `assetSingle` oder `assetMultiple` sowie `entrySingle` oder `entryMulti`.
- `integerNumber` erlaubt keine Nachkommastellen. Prüfe für Dezimalwerte zuerst weitere Zahlenfelder, bevor du ein neues anlegst.

Massgeblich ist immer die aktuelle Project Config des jeweiligen Projekts.
