<?php
/**
 * Konfiguration des Vite-Plugins.
 *
 * Lokal wird der Dev-Server nur verwendet, wenn er läuft. Sonst greift das
 * Build-Manifest in web/dist. In Staging und Produktion gibt es nie eine
 * Verbindung zum Dev-Server.
 *
 * @link https://nystudio107.com/docs/vite/
 */

use craft\helpers\App;

$isDev = App::env('CRAFT_ENVIRONMENT') === 'dev';

return [
    'useDevServer' => $isDev && (bool) App::env('VITE_DEV_SERVER_PUBLIC'),
    'checkDevServer' => $isDev,
    'devServerPublic' => App::env('VITE_DEV_SERVER_PUBLIC') ?: '',
    'devServerInternal' => App::env('VITE_DEV_SERVER_INTERNAL') ?: '',
    'manifestPath' => '@webroot/dist/.vite/manifest.json',
    'serverPublic' => '@web/dist/',
    'errorEntry' => '',
    'cacheKeySuffix' => '',
    'includeReactRefreshShim' => false,
    'includeModulePreloadShim' => false,
    'criticalPath' => '',
    'criticalSuffix' => '_critical.min.css',
];
