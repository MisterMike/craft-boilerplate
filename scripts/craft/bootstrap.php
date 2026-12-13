<?php
/**
 * Startet die Craft-Konsolenanwendung für Hilfsskripte, ohne einen Befehl
 * auszuführen. Aufruf der Skripte im Web-Container: ddev exec php scripts/craft/<datei>.php
 */

declare(strict_types=1);

require dirname(__DIR__, 2) . '/bootstrap.php';

/** @var craft\console\Application $app */
$app = require CRAFT_VENDOR_PATH . '/craftcms/cms/bootstrap/console.php';

return $app;
