<?php
/**
 * Allgemeine Craft-Konfiguration.
 *
 * Umgebungsabhängige Werte stammen aus der .env-Datei.
 *
 * @see \craft\config\GeneralConfig
 * @link https://craftcms.com/docs/5.x/reference/config/general.html
 */

use craft\config\GeneralConfig;
use craft\helpers\App;

$isDev = App::env('CRAFT_ENVIRONMENT') === 'dev';

return GeneralConfig::create()
    // Umgebung und Entwicklung
    ->devMode(App::parseBooleanEnv('$CRAFT_DEV_MODE') ?? false)
    ->allowAdminChanges(App::parseBooleanEnv('$CRAFT_ALLOW_ADMIN_CHANGES') ?? false)
    ->disallowRobots(App::parseBooleanEnv('$CRAFT_DISALLOW_ROBOTS') ?? false)
    ->timezone(App::env('CRAFT_TIMEZONE') ?: 'Europe/Zurich')

    // Updates nur lokal über Composer, nie im Control Panel der Server
    ->allowUpdates($isDev)

    // URLs und Routing
    ->omitScriptNameInUrls()
    ->preloadSingles()
    ->defaultWeekStartDay(1)
    ->errorTemplatePrefix('_errors/')

    // Sicherheit
    ->preventUserEnumeration()
    ->loginPath(false)
    ->enableTwigSandbox()
    ->sendPoweredByHeader(false)

    // Bilder: nicht hochskalieren, Transforms bei Bedarf erzeugen
    ->upscaleImages(false)
    ->generateTransformsBeforePageLoad(false)
    ->optimizeImageFilesize()

    // Uploads und Pfade
    ->maxUploadFileSize('32M')
    ->aliases([
        '@web' => App::env('PRIMARY_SITE_URL'),
        '@webroot' => dirname(__DIR__) . '/web',
    ])
;
