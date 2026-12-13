<?php
/**
 * Prüft die Syntax aller Site-Templates mit der Twig-Umgebung von Craft,
 * einschliesslich Craft-spezifischer Tags und Filter.
 * Aufruf: ddev exec php scripts/craft/lint-twig.php
 */

declare(strict_types=1);

use craft\web\View;

$app = require __DIR__ . '/bootstrap.php';

$view = $app->getView();
$view->setTemplateMode(View::TEMPLATE_MODE_SITE);
$twig = $view->getTwig();
$base = $app->getPath()->getSiteTemplatesPath();
$errors = 0;
$count = 0;

$files = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($base));

foreach ($files as $file) {
    if ($file->getExtension() !== 'twig') {
        continue;
    }

    $name = substr($file->getPathname(), strlen($base) + 1);
    $count++;

    try {
        $twig->parse($twig->tokenize(new Twig\Source(file_get_contents($file->getPathname()), $name)));
    } catch (Twig\Error\Error $error) {
        $errors++;
        fwrite(STDERR, sprintf("%s:%d %s\n", $name, $error->getTemplateLine(), $error->getRawMessage()));
    }
}

echo $errors === 0 ? "$count Templates ohne Syntaxfehler.\n" : "$errors von $count Templates fehlerhaft.\n";
exit($errors === 0 ? 0 : 1);
