# Deployment

Das Starterkit deployt mit `.github/workflows/deploy.yml` auf klassisches Shared Hosting. Bevorzugt wird Hostpoint. Ein einziger Job auf einem GitHub-Runner prüft und baut das Frontend, überträgt das Projekt per rsync und aktualisiert Craft über SSH. Auf dem Server laufen nur PHP und Composer. Node und Docker sind dort nicht nötig.

Im Starter ist das Deployment ausgeschaltet. Pro Kundenprojekt wird es einmalig eingerichtet, wie unten beschrieben.

## Ablauf

| Schritt | Was passiert                                                                                     | Wo     |
| ------- | ------------------------------------------------------------------------------------------------ | ------ |
| 1–2     | Checkout, Konfiguration prüfen: Branch, Variablen, Secrets, `DEPLOY_PATH`, Exclude-Liste         | Runner |
| 3–5     | Node aus `.nvmrc`, `npm ci`, `npm run check` (Komponenten, Tokens, ESLint, Stylelint, Prettier)  | Runner |
| 6–7     | `npm run build`, `node scripts/check-build.js` (Manifest, alle Dateien daraus, keine Sourcemaps) | Runner |
| 8       | SSH mit hinterlegtem Host-Schlüssel, Zielverzeichnis prüfen                                      | Server |
| 9       | optional: DB-Backup (`DEPLOY_BACKUP=true`), Abbruch bei Fehler                                   | Server |
| 10      | rsync mit `--delete` und `deployment-exclude-list.txt`                                           | Server |
| 11      | `composer install --no-dev --optimize-autoloader` mit `REMOTE_PHP`                               | Server |
| 12–13   | `php craft up`, `php craft clear-caches/all`                                                     | Server |
| 14      | optional: `web/cpresources/` leeren (`CLEAR_CP_RESOURCES=true`)                                  | Server |
| 15      | Smoke-Test über HTTP                                                                             | Runner |

Jeder Schritt ist in `deploy.yml` kommentiert. Schlägt ein Schritt fehl, bricht der Job ab. Vor Schritt 10 ist auf dem Server dann noch nichts verändert.

### Branches und Environments

| Auslöser                                      | Environment                          |
| --------------------------------------------- | ------------------------------------ |
| Push auf `develop`                            | `staging`                            |
| Push auf `main`                               | `production`                         |
| „Run workflow“ auf `develop` bzw. `main`      | wie oben, standardmässig als Dry-Run |
| „Run workflow“ auf einem anderen Branch o. Ä. | Abbruch                              |

### Dry-Run

„Run workflow“ hat die Option „Nur Dateiänderungen anzeigen“ (`dry_run`), standardmässig aktiv. Dann prüft der Workflow Konfiguration und Zielverzeichnis, baut und prüft das Frontend und führt rsync mit `--dry-run --itemize-changes` aus. Im Log des Schritts „Dateiänderungen anzeigen (Dry-Run)“ steht jede vorgesehene Änderung: `<f` bzw. `>f` für Übertragungen, `cd` für neue Verzeichnisse, `*deleting` für Löschungen. Backup, Composer, Craft-Befehle, Cache-Bereinigung und Smoke-Test entfallen, auf dem Server ändert sich nichts. Für ein echtes manuelles Deployment die Option abwählen. Pushes auf `main` und `develop` deployen immer echt.

Production wird nur aus `main` deployt. Der Workflow prüft das selbst. Zusätzlich lassen sich in GitHub unter Settings → Environments → `production` die Deployment-Branches auf `main` beschränken und Required Reviewers festlegen.

Pro Environment läuft immer nur ein Deployment. Ein laufendes Deployment wird durch einen weiteren Push nicht abgebrochen, der neue Lauf wartet. Kommen während eines Deployments mehrere Pushes, startet danach nur der neueste.

## Servervoraussetzungen

- SSH-Zugang mit Schlüssel, rsync und Composer 2 auf dem Server (bei Hostpoint vorhanden)
- PHP 8.2 oder neuer als CLI und im Web (getestet mit 8.4) mit den Erweiterungen von Craft: bcmath, ctype, curl, dom, gd oder imagick, intl, json, mbstring, openssl, pcre, pdo_mysql, zip
- MariaDB 10.6 oder neuer bzw. MySQL 8 (getestet mit MariaDB 11.4)
- `memory_limit` mindestens 256M, `max_execution_time` mindestens 120 s
- Document Root zeigt auf `<DEPLOY_PATH>/web`. `config/`, `storage/`, `vendor/` und `.env` liegen ausserhalb des öffentlichen Pfads.

Die PHP-CLI muss dieselbe Hauptversion haben wie das Web-PHP. Composer und Craft laufen beide mit `REMOTE_PHP`. Auf Hostpoint die verfügbaren Versionen mit `ssh <user>@<host> 'php -v'` prüfen. Weicht die Standardversion ab, `REMOTE_PHP` auf das passende Binary setzen. Ist `REMOTE_PHP` nicht `php`, startet der Workflow Composer als `"$REMOTE_PHP" "$(command -v composer)"`. Dafür muss `composer` ein PHP-Script bzw. Phar sein, kein Shell-Wrapper.

Composer läuft ohne `--no-scripts`. Die `composer.json` des Starters enthält nur `post-root-package-install`, und das greift bei `composer install` nicht. Eigene Scripts eines Projekts sollen auf dem Server bewusst laufen. Composer-Plugins wie der Craft-Plugin-Installer sind davon unabhängig.

## Neues Hostpoint-Projekt einrichten

### 1. Server vorbereiten

1. Im Hostpoint Control Panel Datenbank und Datenbankbenutzer anlegen, je für Staging und Produktion.
2. Per SSH das Projektverzeichnis anlegen, z. B. `mkdir -p www/ch.example.staging`.
3. Darin die `.env` aus `.env.example` anlegen und die Werte setzen (siehe [Umgebung](#umgebung-auf-staging-und-produktion)). `CRAFT_ENVIRONMENT` muss genau dem Namen des GitHub-Environments entsprechen, also `staging` oder `production`. Der Workflow deployt nur in ein Verzeichnis, dessen `.env` dazu passt.
4. Im Control Panel den Document Root der Domain auf `www/ch.example.staging/web` setzen.

### 2. Deploy-Schlüssel und Known Hosts

```bash
# Eigener Schlüssel nur für dieses Projekt, ohne Passphrase
ssh-keygen -t ed25519 -N '' -C 'deploy example.ch' -f deploy_example

# Öffentlichen Schlüssel auf dem Server hinterlegen
ssh-copy-id -i deploy_example.pub <user>@<host>

# Host-Schlüssel abfragen und den Fingerprint mit den Angaben des Hosters vergleichen
ssh-keyscan -p 22 <host> > known_hosts
ssh-keygen -lf known_hosts
```

- `SSH_PRIVATE_KEY`: Inhalt von `deploy_example`
- `SSH_KNOWN_HOSTS`: Inhalt von `known_hosts`, aber erst nach dem Abgleich des Fingerprints. Der Workflow verbindet sich nur mit `StrictHostKeyChecking yes` und fragt Host-Schlüssel nie selbst ab.

Die lokalen Schlüsseldateien danach löschen. Sie gehören weder ins Repository noch in Logs.

### 3. GitHub einrichten

1. Settings → Environments: `staging` und `production` anlegen. Bei `production` die Deployment-Branches auf `main` beschränken.
2. Pro Environment die folgenden Variablen und Secrets hinterlegen.
3. Settings → Secrets and variables → Actions → Variables: Repository-Variable `DEPLOY_ENABLED` auf `true` setzen. Erst dann läuft der Workflow.

| Name                 | Art      | Pflicht | Bedeutung                                                                         |
| -------------------- | -------- | ------- | --------------------------------------------------------------------------------- |
| `DEPLOY_HOST`        | Variable | ja      | SSH-Host, z. B. der Server aus dem Hostpoint Control Panel                        |
| `DEPLOY_USER`        | Variable | ja      | SSH-Benutzer                                                                      |
| `DEPLOY_PATH`        | Variable | ja      | Projektverzeichnis relativ zum Home (`www/ch.example.staging`) oder absolut       |
| `SITE_URL`           | Variable | ja      | öffentliche URL der Umgebung, für den Smoke-Test                                  |
| `DEPLOY_PORT`        | Variable | nein    | SSH-Port, Standard `22`                                                           |
| `REMOTE_PHP`         | Variable | nein    | PHP-CLI für Composer und Craft, Standard `php`                                    |
| `DEPLOY_BACKUP`      | Variable | nein    | `true`: DB-Backup vor der Übertragung                                             |
| `CLEAR_CP_RESOURCES` | Variable | nein    | `true`: `web/cpresources/` nach dem Deployment vollständig leeren (Hostpoint/NFS) |
| `SSH_PRIVATE_KEY`    | Secret   | ja      | privater Deploy-Schlüssel                                                         |
| `SSH_KNOWN_HOSTS`    | Secret   | ja      | geprüfte Zeile(n) aus `ssh-keyscan`                                               |
| `SITE_BASIC_AUTH`    | Secret   | nein    | `benutzer:passwort`, wenn Staging per HTTP-Authentifizierung geschützt ist        |

`DEPLOY_ENABLED` ist eine Repository-Variable. Alle anderen Werte gehören ins jeweilige Environment. Im Workflow stehen keine Host-, Benutzer-, Verzeichnis- oder Domainnamen.

### 4. Erstinstallation

1. `DEPLOY_BACKUP` noch nicht setzen. Workflow einmal echt laufen lassen (Push oder „Run workflow“ ohne Dry-Run, vorher gern mit Dry-Run prüfen). Dateien und `vendor/` landen auf dem Server. Der Schritt „Craft aktualisieren“ bricht danach mit dem Hinweis ab, dass Craft nicht installiert ist. Das ist bei der Erstinstallation erwartet.
2. Auf dem Server App-ID und Security Key erzeugen (schreibt in die `.env`) und Craft installieren oder eine lokal aufgebaute Datenbank importieren:

    ```bash
    cd www/ch.example.staging
    php craft setup/app-id && php craft setup/keys
    php craft install --email=… --username=… \
        --site-name='$CRAFT_SITE_NAME' --site-url='$PRIMARY_SITE_URL' --language='$CRAFT_SITE_LANGUAGE'
    # oder: php craft db/restore <dump.sql>
    ```

    Das Passwort nicht als Argument übergeben. Craft fragt es interaktiv ab.

3. Workflow erneut ausführen. Ab jetzt läuft er vollständig inklusive Smoke-Test. Erst jetzt bei Bedarf `DEPLOY_BACKUP=true` setzen.

## Schutz vor Datenverlust

Weil rsync mit `--delete` arbeitet, bricht der Workflow vor der Übertragung ab, wenn:

- `DEPLOY_PATH` leer ist, mit `/` allein, `~` oder `.`/`..` arbeitet, versteckte Segmente oder andere Zeichen als `A–Z a–z 0–9 . _ -` enthält
- das Verzeichnis auf dem Server fehlt
- das aufgelöste Verzeichnis das Root, das Home oder ein Verzeichnis oberhalb des Homes ist
- dort keine `.env` mit `CRAFT_ENVIRONMENT=<environment>` liegt. Das verhindert auch Verwechslungen zwischen Staging und Produktion.
- `deployment-exclude-list.txt` fehlt oder einen der geschützten Pfade nicht enthält
- der Build unvollständig ist

## Exclude-Liste anpassen

`deployment-exclude-list.txt` im Projekt-Root steuert, was rsync **nicht** überträgt. Alles andere geht mit, auch neue Verzeichnisse wie `modules/`, `migrations/` oder eigene PHP-Klassen. Eine Liste der zu kopierenden Ordner gibt es bewusst nicht.

- Ausgeschlossene Pfade werden auf dem Server auch nicht gelöscht. So bleiben `.env`, `config/license.key`, `storage/`, `vendor/`, `web/uploads/`, `web/cpresources/` und `web/.well-known/` erhalten. Nie `--delete-excluded` verwenden.
- Muster mit führendem `/` gelten nur am Projekt-Root. `/src/` trifft also nicht `modules/example/src/`.
- Neue persistente Serverpfade, z. B. ein weiteres Asset-Volume ausserhalb von `web/uploads/`, im Abschnitt „Serverseitige Daten“ ergänzen.
- `frontend/` ist vollständig ausgeschlossen, ebenso CSS- und JS-Dateien unter `templates/_components/`. Diese Dateien verarbeitet nur Vite, auf dem Server liegt das Ergebnis in `web/dist/`. Was Twig zur Laufzeit liest, gehört deshalb unter `templates/`: Icons in `templates/_icons/`, die Theme-Initialisierung in `templates/_partials/theme-init.twig`.
- Unter `scripts/` sind die bestehenden Unterordner einzeln ausgeschlossen. Ein neuer Ordner wie `scripts/cron/` geht automatisch mit.

Änderungen an der Liste vorher lokal testen, z. B. mit `rsync -an --delete --itemize-changes --exclude-from=deployment-exclude-list.txt ./ /tmp/deploy-test/`.

## Backups

- **Vor Migrationen:** `craft up` sichert die Datenbank selbst nach `storage/backups/`, sobald Migrationen ausstehen (`backupOnUpdate`, Standard `true`). Reine Project-Config-Änderungen lösen kein Backup aus.
- **Vor jedem Deployment (optional):** Mit `DEPLOY_BACKUP=true` läuft vor der Übertragung `php craft db/backup`. Voraussetzungen: `craft` und `vendor/` liegen auf dem Server, Craft ist installiert und die Datenbank erreichbar. Fehlt etwas oder schlägt das Backup fehl, bricht das Deployment vor rsync mit einer Fehlermeldung ab. Übersprungen wird es nie, ausser im Dry-Run. Bei der Erstinstallation `DEPLOY_BACKUP` deshalb erst nach der Installation setzen.
- **Aufbewahrung:** Craft behält in `storage/backups/` die neuesten 20 Backups (`maxBackups`, per `CRAFT_MAX_BACKUPS` anpassbar). Das Verzeichnis ist von rsync geschützt.
- **Regelmässig:** täglich per Cron (siehe [Queue und Cron](#queue-und-cron)). Zusätzlich die Backups des Hosters nutzen und regelmässig ausserhalb des Servers sichern.
- **Dateien:** `web/uploads/` sichern. `vendor/`, `web/dist/` und `web/cpresources/` lassen sich aus dem Repository neu erzeugen.
- Wiederherstellung regelmässig auf Staging testen.

## CP Resources auf Hostpoint

Auf dem NFS-Speicher von Hostpoint überspringt `clear-caches/all` beim Leeren von `web/cpresources/` Dateien in grossen Ordnern, etwa den CKEditor-Übersetzungen. Craft hält die halb leeren Ordner danach für publiziert und kopiert die fehlenden Dateien nie mehr nach. Im Control Panel fehlen dann Skripte.

Mit `CLEAR_CP_RESOURCES=true` leert der Workflow nach `clear-caches/all` den Inhalt von `web/cpresources/` vollständig. Vorher prüft er, dass der Ordner tatsächlich im Projektverzeichnis liegt und kein Symlink ist. Craft veröffentlicht die Dateien beim nächsten Aufruf des Control Panels neu.

## Wenn ein Deployment fehlschlägt

1. Im Actions-Log den fehlgeschlagenen Schritt öffnen. Fehler der Prüfungen erscheinen als `::error::` mit Ursache.
2. **Vor „Dateien übertragen“** (Konfiguration, Check, Build, SSH, Zielprüfung, Backup): Auf dem Server hat sich nichts geändert. Ursache beheben und erneut pushen oder „Run workflow“ ausführen.
3. **Bei „Dateien übertragen“ oder „Composer“:** Der Code ist eventuell teilweise neu, `vendor/` passt dann womöglich nicht zum Code. `--delay-updates` hält das Zeitfenster klein. Ursache beheben, mit einem Dry-Run prüfen, was sich noch ändern würde, und dann erneut deployen. Bleibt die Website bis dahin fehlerhaft, `php craft off` setzen.
4. **Bei „Craft aktualisieren“:** `craft up` bricht bei fehlerhaften Migrationen selbst ab und nennt das Backup in `storage/backups/`. Bei Bedarf per SSH `php craft db/restore storage/backups/<datei>` ausführen und den letzten funktionierenden Stand deployen (`git revert` und Push).
5. **Beim Smoke-Test:** Die Website ist deployt, antwortet aber nicht wie erwartet. Seite und `storage/logs/` prüfen und den Fehler beheben, oder per `git revert` zurückgehen.
6. Wartungsmodus bei Bedarf von Hand: `php craft off` bzw. `php craft on`.

## Umgebung auf Staging und Produktion

`.env` auf dem Server aus `.env.example` anlegen und anpassen:

| Variable                               | Staging                  | Produktion               |
| -------------------------------------- | ------------------------ | ------------------------ |
| `CRAFT_ENVIRONMENT`                    | `staging`                | `production`             |
| `CRAFT_DEV_MODE`                       | `false`                  | `false`                  |
| `CRAFT_ALLOW_ADMIN_CHANGES`            | `false`                  | `false`                  |
| `CRAFT_DISALLOW_ROBOTS`                | `true`                   | `false`                  |
| `PRIMARY_SITE_URL`                     | Staging-URL              | Live-URL                 |
| `CRAFT_DB_*`                           | Zugangsdaten des Hosters | Zugangsdaten des Hosters |
| `VITE_DEV_SERVER_PUBLIC` / `_INTERNAL` | leer                     | leer                     |

- `CRAFT_APP_ID` und `CRAFT_SECURITY_KEY` pro Umgebung einmalig erzeugen und danach nie mehr ändern. Ein neuer Security Key macht verschlüsselte Daten und Sitzungen ungültig.
- Ausserhalb von `dev` gilt: Styleguide-Route nicht registriert (404), kein Devserver, keine Updates über das Control Panel, keine Strukturänderungen im Control Panel.
- `.env` nie versionieren und keine echten Zugangsdaten in `.env.example` schreiben.
- `config/license.key` ist versioniert nicht vorgesehen und durch die Exclude-Liste geschützt. Craft legt den Schlüssel auf dem Server selbst an. Bei kostenpflichtigen Editionen oder Plugins den Schlüssel dort hinterlegen oder als `CRAFT_LICENSE_KEY` in die `.env` des Servers schreiben.

## Starterkit-Tests

Die umfassende Prüfung des Starters selbst steht in `.github/workflows/starterkit-tests.yml`. Sie läuft nur manuell über Actions → Starterkit-Tests → „Run workflow“ und deployt nie. Siehe [TESTING.md](TESTING.md#starterkit-tests). Für Kundenprojekte ist sie keine Voraussetzung.

## Project Config

- Strukturänderungen (Felder, Sections, Entry Types, Plugins) nur lokal mit `CRAFT_ALLOW_ADMIN_CHANGES=true` vornehmen und `config/project/` committen.
- Auf Staging und Produktion ausschliesslich über `php craft up` übernehmen.
- Vor dem Commit den Diff prüfen: Es sollten nur die beabsichtigten Felder und Layouts geändert sein (siehe AGENTS.md).

## Queue und Cron

Craft arbeitet Hintergrundjobs (Bildtransforms, Suchindex, E-Mails) über die Queue ab. Auf Shared Hosting die Ausführung bei Webanfragen abschalten und per Cron laufen lassen:

```php
// config/general.php, nur für Produktion
->runQueueAutomatically(false)
```

```cron
* * * * * cd /pfad/zum/projekt && php craft queue/run > /dev/null 2>&1
15 3 * * * cd /pfad/zum/projekt && php craft db/backup > /dev/null 2>&1
30 3 * * * cd /pfad/zum/projekt && php craft gc --interactive=0 > /dev/null 2>&1
```

Unterstützt der Hoster dauerhafte Prozesse, ist `php craft queue/listen` mit einem Prozessmanager eine Alternative.

## Dateirechte

- Für den PHP-Benutzer schreibbar: `storage/`, `web/uploads/`, `web/cpresources/`, `config/project/` (nur dort, wo Admin-Änderungen erlaubt sind) und `.env` (nur während `setup/keys`).
- Sonst Verzeichnisse `755`, Dateien `644`; `.env` `600` oder `640`.
- `craft` ausführbar (`755`).

## Apache

`web/.htaccess` ist enthalten und übernimmt diese Aufgaben:

- Rewrite auf `index.php`
- Sperre versteckter Dateien
- Langes Caching für `dist/assets/`
- `nosniff` und Referrer-Policy
- Komprimierung
- `ErrorDocument` für 502/503/504 auf die statische `web/maintenance.html`

Voraussetzung ist `AllowOverride All`, oder die Regeln werden in den VirtualHost übernommen. Das `ErrorDocument` greift nur bei Fehlern, die Apache selbst erzeugt, etwa wenn PHP-FPM nicht antwortet. Den Wartungsmodus von Craft (`php craft off`) beantwortet Craft mit dem Template `_errors/503.twig`.

## Nginx

```nginx
server {
    listen 443 ssl;
    http2 on;
    server_name example.ch;
    root /var/www/projekt/web;
    index index.php;
    charset utf-8;

    # Versteckte Dateien sperren (ausser .well-known)
    location ~ /\.(?!well-known) { deny all; }

    # Gehashte Build-Dateien lange cachen
    location /dist/assets/ {
        expires 1y;
        add_header Cache-Control "public, max-age=31536000, immutable";
        try_files $uri =404;
    }

    location / {
        try_files $uri $uri/ /index.php?$query_string;
    }

    location ~ \.php$ {
        try_files $uri =404;
        fastcgi_split_path_info ^(.+\.php)(/.+)$;
        fastcgi_pass unix:/run/php/php8.4-fpm.sock;
        fastcgi_index index.php;
        include fastcgi_params;
        fastcgi_param SCRIPT_FILENAME $realpath_root$fastcgi_script_name;
        fastcgi_param DOCUMENT_ROOT $realpath_root;
        fastcgi_param HTTP_PROXY "";
    }

    # Statische Wartungsseite, wenn PHP nicht antwortet
    error_page 502 503 504 /maintenance.html;
    location = /maintenance.html { internal; }

    add_header X-Content-Type-Options "nosniff" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;

    gzip on;
    gzip_types text/css application/javascript application/json image/svg+xml;
}
```

Ohne `fastcgi_intercept_errors` bleibt die 503-Seite von Craft im Wartungsmodus erhalten.

## Checkliste Livegang

- [ ] `CRAFT_ENVIRONMENT=production`, `CRAFT_DEV_MODE=false`, `CRAFT_ALLOW_ADMIN_CHANGES=false`
- [ ] `/styleguide` liefert 404
- [ ] Quelltext enthält keine Referenz auf Port 5173, `web/dist` enthält keine `.map`-Dateien
- [ ] HTTPS mit Weiterleitung von HTTP
- [ ] `CRAFT_DISALLOW_ROBOTS=false` nur auf Produktion
- [ ] Queue-Cron und Backup-Cron aktiv
- [ ] Mailversand konfiguriert (Control Panel → Einstellungen → E-Mail), Testmail versendet
- [ ] Fehlerseiten 404 und 500 sowie Wartungsseite geprüft
