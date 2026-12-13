<?php
/**
 * Router für den eingebauten PHP-Server im CI-Installationstest.
 * Liefert vorhandene Dateien aus web/ direkt aus, alles andere geht an Craft.
 * Nicht für den Produktivbetrieb gedacht.
 */

declare(strict_types=1);

$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);

if ($path !== '/' && is_file(__DIR__ . '/../../web' . $path)) {
    return false;
}

require __DIR__ . '/../../web/index.php';
