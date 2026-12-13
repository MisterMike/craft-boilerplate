<?php
/**
 * Testinhalte für Integrationstests mit echten Craft-Daten.
 *
 * Aufruf im Web-Container:
 *   php scripts/craft/test-content.php seed       Testseite mit allen Matrix-Blöcken anlegen
 *   php scripts/craft/test-content.php check-cta  CTA-Instanzen nach erneutem Laden prüfen
 *   php scripts/craft/test-content.php remove     Testseite und Test-Assets entfernen
 *
 * Nur für Entwicklungs- und Testumgebungen. Bestehende Inhalte werden nicht verändert;
 * alle Testdaten tragen das Präfix "starter-test".
 */

declare(strict_types=1);

use craft\elements\Asset;
use craft\elements\Entry;
use craft\elements\User;
use craft\helpers\FileHelper;

$app = require __DIR__ . '/bootstrap.php';

const TEST_SLUG = 'starter-test';
const CTA_VALUES = [
    ['headline' => 'Erster CTA-Titel', 'buttonText' => 'Erster Button'],
    ['headline' => 'Zweiter CTA-Titel', 'buttonText' => 'Zweiter Button'],
];

if ($app->getConfig()->env !== 'dev' && getenv('STARTER_ALLOW_TEST_CONTENT') !== '1') {
    fwrite(STDERR, "Abbruch: nur in der Entwicklungsumgebung erlaubt.\n");
    exit(1);
}

/**
 * Lädt eine Datei als Asset hoch oder liefert das vorhandene Test-Asset.
 */
function testAsset(string $volumeHandle, string $source, string $filename, ?string $alt = null): Asset
{
    $app = Craft::$app;
    $volume = $app->getVolumes()->getVolumeByHandle($volumeHandle);
    $existing = Asset::find()->volumeId($volume->id)->filename($filename)->one();

    if ($existing) {
        return $existing;
    }

    $temp = $app->getPath()->getTempPath() . '/' . $filename;
    copy($source, $temp);

    $asset = new Asset();
    $asset->tempFilePath = $temp;
    $asset->filename = $filename;
    $asset->newFolderId = $app->getAssets()->getRootFolderByVolumeId($volume->id)->id;
    $asset->volumeId = $volume->id;
    $asset->alt = $alt;
    $asset->avoidFilenameConflicts = true;
    $asset->setScenario(Asset::SCENARIO_CREATE);

    if (!$app->getElements()->saveElement($asset)) {
        throw new RuntimeException('Asset nicht gespeichert: ' . json_encode($asset->getErrors()));
    }

    return $asset;
}

function findTestPage(): ?Entry
{
    return Entry::find()->section('pages')->slug(TEST_SLUG)->status(null)->one();
}

/**
 * Legt die Testseite mit allen neun Blocktypen an.
 */
function seed(): void
{
    if ($page = findTestPage()) {
        echo "Testseite existiert bereits: {$page->getUrl()}\n";
        return;
    }

    $samples = CRAFT_BASE_PATH . '/frontend/images/samples';
    $images = [];

    foreach (['landscape', 'portrait', 'wide', 'square'] as $name) {
        $images[$name] = testAsset('images', "$samples/$name.jpg", TEST_SLUG . "-$name.jpg", "Testbild $name");
    }

    $documentPath = Craft::$app->getPath()->getTempPath() . '/' . TEST_SLUG . '-merkblatt.txt';
    FileHelper::writeToFile($documentPath, "Testdokument für Integrationstests.\n");
    $document = testAsset('documents', $documentPath, TEST_SLUG . '-merkblatt.txt');

    $blocks = [
        ['type' => 'image', 'fields' => [
            'imageAsset' => [$images['landscape']->id],
            'imageCaption' => 'Testlegende',
            'akzent' => 'subtle',
            'imageTransformSettings' => 'crop',
            'isNarrow' => true,
        ]],
        ['type' => 'text', 'fields' => [
            'headline' => 'Testtext',
            'richText' => '<p>Absatz mit <a href="https://example.com">Link</a>.</p><ul><li>Punkt</li></ul>',
            'akzent' => 'neutral',
        ]],
        ['type' => 'textImage', 'fields' => [
            'image' => [$images['portrait']->id],
            'richText' => '<h3>Text und Bild</h3><p>Inhalt.</p>',
            'reverse' => true,
            'akzent' => 'brand',
        ]],
        ['type' => 'callToAction', 'fields' => CTA_VALUES[0] + [
            'text' => "Erste Zeile\nZweite Zeile",
            'assetSingle' => [$images['square']->id],
            'buttonLink' => ['type' => 'url', 'value' => 'https://example.com/erster'],
            'akzent' => 'subtle',
        ]],
        ['type' => 'callToAction', 'fields' => CTA_VALUES[1] + [
            'buttonLink' => ['type' => 'url', 'value' => 'https://example.com/zweiter'],
            'akzent' => 'subtle',
        ]],
        ['type' => 'infobox', 'fields' => [
            'boxTitle' => 'Testhinweis',
            'boxText' => '<p>Inhalt der Infobox.</p>',
            'boxTyp' => 'warning',
            'akzent' => 'brand',
        ]],
        ['type' => 'imageGallery', 'fields' => [
            'galleryImages' => array_map(fn(Asset $asset) => $asset->id, array_values($images)),
        ]],
        ['type' => 'imageSlider', 'fields' => [
            'sliderImages' => [$images['wide']->id, $images['landscape']->id, $images['square']->id],
            'akzent' => 'strong',
        ]],
        ['type' => 'colorbox', 'fields' => [
            'boxText' => '<p>Inhalt der Farbbox.</p>',
            'boxIcon' => 'star',
            'colorboxColor' => 'primary',
        ]],
        ['type' => 'downloads', 'fields' => [
            'downloadItems' => [$document->id],
        ]],
    ];

    $entries = [];
    foreach ($blocks as $index => $block) {
        $entries['new' . ($index + 1)] = $block + ['enabled' => true];
    }

    $page = new Entry();
    $page->sectionId = Craft::$app->getEntries()->getSectionByHandle('pages')->id;
    $page->typeId = Craft::$app->getEntries()->getEntryTypeByHandle('page')->id;
    $page->authorIds = [User::find()->admin()->one()?->id];
    $page->title = 'Starter Testseite';
    $page->slug = TEST_SLUG;
    $page->setFieldValues([
        'summary' => 'Integrationstest aller Matrix-Blöcke mit echten Craft-Daten.',
        'heroImage' => [$images['wide']->id],
        'contentMatrix' => ['sortOrder' => array_keys($entries), 'entries' => $entries],
    ]);

    if (!Craft::$app->getElements()->saveElement($page)) {
        throw new RuntimeException('Testseite nicht gespeichert: ' . json_encode($page->getErrors()));
    }

    echo "Testseite angelegt: {$page->getUrl()}\n";
}

/**
 * Lädt die Testseite neu aus der Datenbank und prüft die CTA-Instanzen:
 * gleiche globale Felder (fieldUid), getrennte Layout-Instanzen und Werte.
 */
function checkCta(): void
{
    Craft::$app->getElements()->invalidateAllCaches();
    $page = findTestPage() ?? throw new RuntimeException('Testseite fehlt, zuerst "seed" ausführen.');
    $ctas = $page->getFieldValue('contentMatrix')->type('callToAction')->status(null)->all();

    $layout = $ctas[0]->getFieldLayout();
    $headline = $layout->getFieldByHandle('headline');
    $buttonText = $layout->getFieldByHandle('buttonText');

    $result = [
        'sharedFieldUid' => $headline->uid === $buttonText->uid,
        'fieldUid' => $headline->uid,
        'separateInstances' => $headline->layoutElement->uid !== $buttonText->layoutElement->uid,
        'values' => array_map(fn(Entry $cta) => [
            'headline' => $cta->getFieldValue('headline'),
            'buttonText' => $cta->getFieldValue('buttonText'),
        ], $ctas),
    ];
    $result['valuesMatch'] = $result['values'] === CTA_VALUES;
    $result['ok'] = $result['sharedFieldUid'] && $result['separateInstances'] && $result['valuesMatch'];

    echo json_encode($result, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE) . "\n";
    exit($result['ok'] ? 0 : 1);
}

/**
 * Entfernt Testseite und Test-Assets (Assets mit Präfix starter-test).
 */
function remove(): void
{
    if ($page = findTestPage()) {
        Craft::$app->getElements()->deleteElement($page, true);
    }

    foreach (Asset::find()->filename(TEST_SLUG . '-*')->all() as $asset) {
        Craft::$app->getElements()->deleteElement($asset, true);
    }

    echo "Testdaten entfernt.\n";
}

match ($argv[1] ?? '') {
    'seed' => seed(),
    'check-cta' => checkCta(),
    'remove' => remove(),
    default => fwrite(STDERR, "Verwendung: php scripts/craft/test-content.php seed|check-cta|remove\n"),
};
