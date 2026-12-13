<?php
/**
 * Eigene URL-Regeln der Site.
 *
 * Der Styleguide wird nur in der Entwicklungsumgebung registriert. In allen
 * anderen Umgebungen liefert /styleguide deshalb eine 404-Seite.
 *
 * @link https://craftcms.com/docs/5.x/system/routing.html
 */

use craft\helpers\App;

$routes = [];

if (App::env('CRAFT_ENVIRONMENT') === 'dev') {
    $routes['styleguide'] = ['template' => '_styleguide/index'];
    $routes['styleguide/<section:[a-z-]+>'] = ['template' => '_styleguide/index'];
}

return $routes;
