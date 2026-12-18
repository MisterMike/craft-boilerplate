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
    'useDevServer' => $isDev,
    'checkDevServer' => $isDev,
    'devServerPublic' => $isDev ? rtrim(App::env('PRIMARY_SITE_URL') ?: '', '/') . ':5173' : '',
    'devServerInternal' => $isDev ? 'http://localhost:5173' : '',
    'manifestPath' => '@webroot/dist/.vite/manifest.json',
    'serverPublic' => '@web/dist/',
    'errorEntry' => '',
    'cacheKeySuffix' => '',
    'includeReactRefreshShim' => false,
    'includeModulePreloadShim' => false,
    'criticalPath' => '',
    'criticalSuffix' => '_critical.min.css',
];
