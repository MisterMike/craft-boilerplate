# Auftrag – Craft 5 Project Starterkit

Du arbeitest als verantwortlicher Craft- und Frontend-Entwickler im Zielrepository. Implementiere ein vollständiges, klonbares GitHub-Template für Schweizer Kundenwebsites. Nach einem frischen Clone sollen wenige Eingaben genügen, um lokal die Startseite, den Styleguide und das Control Panel zu öffnen. Liefere funktionierenden Code, Konfiguration, Dokumentation und Tests. Arbeite nach einer kurzen Bestandsaufnahme selbständig durch alle Phasen. Halte offene Annahmen fest. Frage nur bei echten Blockaden oder riskanten Eingriffen nach.

Die am Ende enthaltenen Projektregeln gehören in die AGENTS.md im Repository-Root. Führe sie mit bestehenden Vorgaben zusammen. Eine separat mitgelieferte AGENTS.md enthält dieselben Regeln. Das optionale project.zip ist ausschliesslich eine Referenz. Die folgenden Angaben reichen auch ohne ZIP für die Umsetzung aus.

## 1. Projektstart und Wartung

- Prüfe zuerst Dateien, Git-Status, bestehende Versionen und Konventionen. Bewahre fremde Änderungen. Starte in einem leeren Repo mit einer passenden offiziellen Craft-5-Projektstruktur. Nutze bei bestehender Installation deren kompatible Vorgaben. Prüfe aktuelle Kompatibilität der gewählten Releases anhand der Herstellerdokumentation. Bleibe bei Craft 5, Alpine 3 und Tailwind 4. Versioniere Composer- und npm-Lockfiles, pinne eine kompatible Node-LTS-Version und dokumentiere PHP und MariaDB.
- Zielumgebung ist standardmässig DDEV mit MariaDB, PHP, HTTPS und Webroot web/. Halte den Frontend-Kern CMS-unabhängig. Keine Laravel-Implementierung. Liefere .ddev-Konfiguration, .env.example, .gitignore, .editorconfig, Craft-Bootstrap, config/general.php, config/vite.php, notwendige Routen, Project Config, web/.htaccess und alle erforderlichen Einstiegsdateien. Verwende Craft Vite und CKEditor. Keine impliziten Lizenzen oder Abhängigkeiten von Kundenplugins.
- Richte ein ausführbares ./setup.sh mit überschaubaren Hilfsskripten ein. Der Host benötigt möglichst nur Git, eine laufende Containerumgebung und DDEV. Frage Projektname, Handle, lokale Domain, Sprache (de-CH), Zeitzone (Europe/Zurich) und lokale Admin-Daten ab. Leite sinnvolle Defaults ab. Behandle Passwörter verdeckt und ohne Protokollierung. Erzeuge pro Installation neue Schlüssel und App-ID. Behalte vorhandene Werte bei.
- Automatisiere DDEV-Start, Umgebungsdatei, composer install, npm ci, Craft-Installation aus versionierter Project Config inklusive Plugins, Asset-Verzeichnisse, ersten Build und Smoke-Test in einer funktionierenden Reihenfolge. Prüfe die tatsächlich unterstützten CLI-Optionen. Keine doppelte Installation von Plugins oder Konfiguration. Erkenne bestehende Datenbanken und teilweise abgeschlossene Setups. Wiederholung darf keine Inhalte löschen, Schlüssel rotieren oder Admin-Konten überschreiben. Gib am Ende die getesteten URLs und den Dev-Befehl aus.
- ddev npm run dev startet Vite mit funktionierendem HTTPS, HMR und Twig-Reload. Der initiale Build muss auch ohne laufenden Dev-Server nutzbar sein. Prüfe die URLs aus Browser und PHP-Container, CORS, Websocket-Port, Manifestpfad und gehashte Assets in web/dist/. In Produktion keine Dev-Server-Verbindung, öffentlichen Sourcemaps oder Node-Anforderung. Frontend-Assets im Deployment-Artefakt mitliefern.
- Projekt als eigenständige Momentaufnahme versionieren. README, CHANGELOG und Starterversion mitliefern. Keine eigene öffentliche CLI, kein automatischer Rückabgleich mit Kundenprojekten. Kein externes Publizieren.

## 2. Craft-Inhaltsmodell

Lege eine schlanke Project Config an. Verwende eine Homepage als Single, Pages als Structure, lokale Volumes für Bilder und Dokumente, pflegbare Alt-Texte und eine CKEditor-Konfiguration. Nutze Craft zum Erzeugen und Validieren der Konfiguration. Keine Kundendaten, fest codierten Referenz-UUIDs, fremden Site-URLs, Plugin-Einstellungen oder verwaisten UIDs übernehmen. Prüfe Quellen, Dateitypen, Übersetzungsmethode und Layouts im neuen Projekt. Keine leere Datenbank als Ersatz für einen Installationstest.

Der generische Feldpool orientiert sich an den folgenden Handles. Behalte ihre Schreibweise bei.

- plainText und textPlainMultiline als einzeiliger bzw. mehrzeiliger Plain Text, richText als CKEditor, singleLink als Link, lightswitch als Schalter und integerNumber mit null Dezimalstellen.
- assetSingle und assetMultiple für ein bzw. mehrere Assets. Ermögliche die erforderlichen Bild- und Dokumentquellen. entrySingle und entryMulti für einen bzw. mehrere Einträge. dateField, datetimeField und timeField für Datum, Datum mit Zeit und Uhrzeit.
- contentMatrix als Matrix. Verwende akzent, imageTransformSettings, boxTyp, boxIcon und colorboxColor, soweit die unten beschriebenen Blöcke sie brauchen. Reduziere Auswahlwerte auf neutrale, tatsächlich unterstützte Optionen. Mappe Optionen auf feste Varianten und Bildprofile.
- Im Referenzprojekt ist kategorie eine Entries-Relation. Übernimm sie nur mit passender Zielstruktur. Lasse dropdownWeather, formieForm und dynamicInclude samt zugehörigen Fremdplugins im Grundsetup weg.

Stelle für Homepage und Pages eine funktionierende contentMatrix bereit. Die folgenden neun Blöcke bilden die vorgeschlagene neutrale Auswahl aus den 14 Typen im Referenzprojekt. Links stehen die globalen Felder, rechts nach dem Pfeil die lokalen Handles. Ohne Pfeil bleibt der Handle erhalten.

| Entry Type | Feldzuordnung |
| --- | --- |
| image | assetSingle → imageAsset, plainText → imageCaption, akzent, imageTransformSettings, lightswitch → isNarrow |
| text | plainText → headline, richText, akzent |
| textImage | assetSingle → image, richText, lightswitch → reverse, akzent |
| callToAction | plainText → headline, textPlainMultiline → text, assetSingle, singleLink → buttonLink, plainText → buttonText, akzent |
| infobox | plainText → boxTitle, richText → boxText, boxTyp, akzent |
| imageGallery | assetMultiple → galleryImages |
| imageSlider | akzent, assetMultiple → sliderImages |
| colorbox | richText → boxText, boxIcon, colorboxColor |
| downloads | assetMultiple → downloadItems |

Die weiteren Referenztypen events, news, partner, weather und form benötigen projektspezifische Daten oder Plugins. Dokumentiere die Auslassungen. Eine News-Card bleibt als UI-Beispiel verfügbar. Rendere Matrix-Einträge über eine feste Zuordnung bekannter Handles zu Twig-Adaptern. Verarbeite fehlende Medien, leere Felder und unbekannte Typen kontrolliert. Prüfe, dass alle angebotenen Optionen auf das Frontend wirken. Ermögliche einen sinnvollen ersten Seitenaufruf ohne Kundendaten.

## 3. Komponenten und Build

- Globale Dateien unter frontend/css/ mit app.css, theme.css, base/, layout/ und utilities/ sowie frontend/js/ mit app.js, alpine.js, stores/, services/ und utils/. Lokale Icons, Fonts und Bilder unter frontend/. Lege nur benötigte Dateien an.
- Twig unter templates/ mit _layouts/, _partials/, _components/, _styleguide/ und Fehlerseiten. Erprobe die gemeinsame Ablage pro Komponente. Beispiel templates/_components/content/news-card/news-card.twig und news-card.css. JS nur bei Interaktion. Gruppiere nach ui, content, navigation, media und forms.
- Automatisiere CSS-Erkennung mit deterministischer Reihenfolge im Components-Layer und Alpine-Registrierung vor dem einmaligen Alpine.start(). Nutze bevorzugt Vite-Bordmittel, für Alpine etwa import.meta.glob. Überführe mobile-navigation.js in mobileNavigation. Brich bei Namenskollisionen mit beiden Pfaden ab. Stelle sicher, dass Hinzufügen und Löschen während des Dev-Betriebs und im Produktionsbuild funktionieren. Keine manuell nachzuführende Importliste. Vermeide doppelte CSS-Ausgabe. Prüfe, dass Tailwind alle Twig- und JS-Quellen erfasst und Demo-Code die Produktionsgrössen nicht unbemerkt verfälscht.
- Implementiere npm run component -- content/event-card --alpine und einen interaktiven Modus. Erzeuge kommentierte, korrekt formatierte Vorlagen mit passenden Namen. Prüfe Pfade und Kollisionen vor dem Schreiben. Kein Überschreiben. Keine leeren JS-Dateien.
- Halte lokalen Alpine-State in Komponenten, globalen Zustand in Theme- und Notification-Stores. Biete einen schlanken Fetch-Service mit JSON- und Fehlerbehandlung, Query-Parametern, Abbruch, Timeout und optionalem Craft-CSRF-Adapter. Keine sitzungsabhängigen Daten oder statischen CSRF-Tokens im gemeinsam gecachten HTML. Entwickle Blitz-kompatibel ohne Blitz-Pflicht. Nutze Intl und Craft-Übersetzungen.

## 4. Gestaltung und Komponentenbestand

- Gestalte neutral, dezent und funktional. Semantische HTML-Struktur, gut lesbare Typografie, sichtbarer Fokus und klare Zustände. Keine aufwendige Markenwelt. Setze Tailwind über die Vite-Integration ein. Nutze native CSS-Layer in der Reihenfolge theme, base, vendors, layout, components, utilities. Kein Sass, jQuery, Bootstrap, zweiter Reset oder routinemässiges @apply.
- Zentralisiere in theme.css Grundpalette und semantische Farben inklusive Text auf Aktionsflächen, Feedback, Rahmen, Fokus und Schatten. Entferne die Tailwind-Standardfarbpalette. Eigene Farbdefinitionen ausschliesslich in OKLCH, inklusive Transparenzen. Verwende für dynamische semantische Aliase bei Bedarf @theme inline. Definiere Schriftfamilien, Gewichte, Zeilenhöhen, fluide Grössen und Abstände mit clamp(), Breiten, Breakpoints, Radien, Bewegung und Stapelreihenfolge. Lokale Fonts nur mit Lizenz, sonst Systemfonts. Lokale optimierte SVG-Icons via currentColor.
- Light, Dark und System als Standardauswahl. Ermittle das Theme vor dem ersten Paint, speichere die Präferenz robust, reagiere im Systemmodus auf Änderungen und unterstütze CSS-Systemfarben bei deaktiviertem JS. Beachte fehlenden Storage-Zugriff. Teile die Logik konsistent mit dem Alpine-Store. Prüfe Kontrast und native Formulare in beiden Themes.
- Nutze Media Queries fürs Seitenlayout und Container Queries für geeignete Komponenten. Liefere Wrapper, Section, Stack, Cluster, Split, Lesebreite, Header, Footer und CKEditor-Rich-Text inklusive Listen, Links, Tabellen, Bildern, Zitaten und eingebetteten Medien.
- Navigation umfasst Skip-Link, Hauptmenü, mobiles Offcanvas, Dropdown, Breadcrumbs, Pagination, Sprachwechsel bei mehreren Sites und Theme-Umschalter.
- Inhalt umfasst alle Matrix-Darstellungen, Hero, generische Card, News-Card, Teaser, Accordion, Tabs, Zitat, Figure, responsive Tabelle und Video. Nutze gemeinsame Bausteine. Galerie und Slider müssen ohne schwere Bibliothek bedienbar sein.
- UI umfasst Button in Primary, Secondary, Outline und Ghost, Icon-Button, Badge, Icon, nativen Dialog, Alert, Toast, Tooltip, Ladeindikator, Skeleton, Leerzustand und Trenner.
- Formulare umfassen Field-Wrapper, Label, Hilfetext, Fehlerzuordnung, Inputs, Textarea, Select, Checkbox, Radio, Switch, Dateiupload und Fieldset. Bevorzuge native Elemente. Unterstütze Tastatur, Fokusführung, mehrere Instanzen, eindeutige IDs und reduzierte Bewegung. Ziel WCAG 2.2 AA.
- Zentrale Craft-Bildkomponente mit Transforms, srcset, sizes, Seitenverhältnis, Focal Point, Breite und Höhe, Alt-Text und dekorativem Modus. Vermeide Hochskalierung. Lazy Loading ausserhalb des initialen Sichtbereichs, gezielte Priorisierung des Hero-Bilds. WebP und AVIF nur mit Serverunterstützung, Fallback und optionalem picture für Art Direction.
- Erstelle 403-, 404-, 500- und Wartungsseiten. Halte die Fehlerausgabe bei ausgefallenem Backend möglichst unabhängig.

## 5. Styleguide, Tests und Übergabe

- /styleguide ist ausschliesslich in der Entwicklungsumgebung erreichbar. Sperre die Route serverseitig und prüfe Produktion auf 404. Nutze dieselben Komponenten und lokale Beispieldaten ohne redaktionelle Vorarbeit. Zeige Navigation, Farbwerte und Token-Namen, Typografie, Abstände, Icons, alle Varianten, kopierbare Twig-Aufrufe, leere und lange Inhalte, Fehler-, Lade- und deaktivierte Zustände. Biete Theme-Wechsel und responsive Vorschau. Verwende echte Craft-Daten für separate Integrationstests der Matrix und Bildtransforms.
- Richte ESLint, Stylelint, Prettier und EditorConfig versionskompatibel ein. Decke Twig durch einen geeigneten kompatiblen Formatter oder dokumentierte separate Prüfung ab. Kein pauschales Abschalten von Prüfungen. Skripte für dev, build, lint, lint:fix, format, format:check, check, analyze und test:e2e. Messe initiales JS und CSS inklusive aller statischen Abhängigkeiten gzip-komprimiert auf der Startseite. Orientierungswerte 30 KB JS und 25 KB CSS. Berichte Abweichungen und Ursachen.
- Verwende Playwright mit axe-core. Teste Konsole, Navigation, Dialog mit Fokus-Rückgabe, Accordion, Theme-Persistenz und Systemwechsel, Formulare und horizontalen Überlauf. Erzeuge Screenshots bei 390 × 844, 768 × 1024 und 1440 × 1000 in beiden Themes. Ergänze manuelle Prüfungen für Tastatur, Zoom und ersten Paint. Automatisierte Tests allein belegen keine vollständige Barrierefreiheit.
- Prüfe in einer isolierten Testumgebung die Neuinstallation und eine zweite Ausführung ohne Datenverlust. Teste das Speichern und erneute Laden unterschiedlicher CTA-Werte für headline und buttonText, ihre Ausgabe und die gemeinsame fieldUid. Erzeuge und entferne eine Testkomponente, prüfe CSS, Alpine und Build jeweils vorher und nachher. Prüfe HMR und Twig-Reload sowie den Produktionsbetrieb bei gestopptem Dev-Server.
- Liefere GitHub Actions für Qualitätsprüfung, Build und reproduzierbaren Installationstest mit isolierter Datenbank. Kein automatisches Deployment. Dokumentiere Shared Hosting mit web/ als Document Root, Composer ohne Dev-Pakete, Build-Artefakt, Backups, Migrationen, Project Config, Queue-Cron, Dateirechte, Apache und Nginx. Beschreibe den Wechsel von lokaler Konfiguration zu Staging und Produktion.
- Schliesse mit einer kompakten Übergabe ab. Nenne Startbefehle, URLs, getroffene Entscheidungen, Messwerte, bestandene und fehlgeschlagene Prüfungen sowie konkrete Blockaden. Falls Docker oder DDEV fehlen, arbeite alle unabhängig prüfbaren Punkte ab, liefere die ausführbaren Tests und kennzeichne ausstehende Laufzeitprüfungen. Keine erfundenen Testergebnisse.

## Verbindlicher Inhalt der AGENTS.md

# Craft Starter – Regeln für Änderungen

## Lesbarkeit und Kommentare

- Rücke sämtlichen handgeschriebenen Code konsistent und nach seiner logischen Struktur ein. Verwende vier Leerzeichen pro Ebene, bei YAML zwei. Beachte technisch erforderliche Ausnahmen. Lass generierte Dateien wie Craft Project Config und Lockfiles in ihrem nativen Format.
- Gliedere Twig und JavaScript mit kurzen deutschen Kommentaren vor jedem fachlichen Funktionsbereich. Nutze in Twig unsichtbare Twig-Kommentare und in JS Zeilenkommentare. Benenne Zweck oder Grund, vermeide die Wiederholung einzelner Anweisungen. Auch kleine Dateien erhalten einen kurzen Hinweis zum Zweck.
- Trenne Abschnitte mit Leerzeilen. Brich lange Attribute, Parameterlisten und komplexe Ausdrücke sinnvoll um. Verwende sprechende englische Bezeichner, JSDoc für erklärungsbedürftige Schnittstellen und kurze Methoden. Halte Kommentare bei Änderungen aktuell.
- Übernimm diese Regeln in Generatorvorlagen. Prüfe vor Abgabe Formatierung, Lesbarkeit und Kommentare auch in Twig.

## Komponenten und Frontend

- Eine Komponente pro Ordner unter `templates/_components/<gruppe>/<name>/`. Verwende kebab-case und gleichnamige Twig-, CSS- und bei Bedarf JS-Dateien. Jede Alpine-Komponente hat ein eigenes ES-Modul mit einer Factory als Default-Export. Halte Stores, Services und globale Styles unter `frontend/`.
- Dokumentiere Twig-Parameter und übergib sie explizit mit `only`. Löse Craft-Abfragen und das Mapping von Matrix-Feldern vor dem Aufruf der UI-Komponente. Vermeide Abfragen in Schleifen. Übersetze sichtbare Standardtexte. Verwende sichere Twig-Ausgabe und vollständige Tailwind-Klassennamen.
- Tailwind im Markup für Layout, Grid, Flex, Sichtbarkeit und situative Abstände. Wiederkehrende Gestaltung gehört in die jeweilige CSS-Datei. Nutze flaches BEM, native CSS-Regeln, Cascade Layers und semantische Variablen aus `theme.css`. Definiere eigene Farbwerte ausschliesslich in OKLCH. Prüfe beide Themes.
- Bevorzuge natives HTML und Tastaturbedienung. Beachte Fokusführung, reduzierte Bewegung und mehrere Instanzen pro Seite. Entferne Listener und laufende Requests beim Abbau. Lade grosse optionale Bibliotheken bei Bedarf.
- Ergänze neue Komponenten im Entwicklungs-Styleguide einschliesslich Grenzfällen. Prüfe relevante Browser-Tests, `npm run check` und `npm run build` in der Projektumgebung. Melde ausgelassene Tests ausdrücklich.
- Halte private Daten, Zugangsdaten und lokale URLs aus versionierten Dateien heraus. Schütze vorhandene Installationen und Daten. Dokumentiere zusätzliche Abhängigkeiten und Konfigurationsänderungen.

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
