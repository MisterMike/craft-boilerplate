// Integrationstest mit echten Craft-Daten: Matrix-Blöcke, CTA-Instanzen und Bildtransforms.
// Voraussetzung: ddev exec php scripts/craft/test-content.php seed

import { expect, test } from '@playwright/test';

import { collectConsoleErrors, expectNoAxeViolations } from './helpers.js';

const TEST_PAGE = '/starter-test';

test.describe('Matrix mit Craft-Daten', () => {
    test.beforeEach(async ({ page }) => {
        const response = await page.goto(TEST_PAGE);

        test.skip(response.status() === 404, 'Testseite fehlt: test-content.php seed ausführen');
    });

    test('alle neun Blocktypen werden gerendert', async ({ page }) => {
        const handles = await page
            .locator('[data-block]')
            .evaluateAll((elements) => elements.map((element) => element.dataset.block));

        expect([...new Set(handles)].sort()).toEqual(
            [
                'callToAction',
                'colorbox',
                'downloads',
                'image',
                'imageGallery',
                'imageSlider',
                'infobox',
                'text',
                'textImage',
            ].sort(),
        );
    });

    test('CTA-Instanzen geben getrennte Werte aus', async ({ page }) => {
        const ctas = page.locator('[data-block="callToAction"]');

        await expect(ctas).toHaveCount(2);
        await expect(ctas.nth(0).getByRole('heading')).toHaveText('Erster CTA-Titel');
        await expect(ctas.nth(0).getByRole('link')).toContainText('Erster Button');
        await expect(ctas.nth(1).getByRole('heading')).toHaveText('Zweiter CTA-Titel');
        await expect(ctas.nth(1).getByRole('link')).toContainText('Zweiter Button');
        await expect(ctas.nth(1).getByRole('link')).toHaveAttribute('href', 'https://example.com/zweiter');
    });

    test('Optionen wirken auf das Frontend', async ({ page }) => {
        await expect(page.locator('[data-block="image"]')).toHaveAttribute('data-accent', 'subtle');
        await expect(page.locator('[data-block="textImage"]')).toHaveAttribute('data-accent', 'brand');
        await expect(page.locator('[data-block="imageSlider"]')).toHaveAttribute('data-accent', 'strong');
        await expect(page.locator('[data-block="text"]')).not.toHaveAttribute('data-accent');
        await expect(page.locator('[data-block="textImage"] .split')).toHaveClass(/split--reverse/);
        await expect(page.locator('[data-block="image"] .figure')).toHaveClass(/figure--narrow/);
        await expect(page.locator('[data-block="infobox"] .alert')).toHaveClass(/alert--warning/);
        await expect(page.locator('[data-block="colorbox"] .colorbox')).toHaveClass(/colorbox--primary/);
        await expect(page.locator('[data-block="colorbox"] .colorbox__icon svg')).toHaveCount(1);
    });

    test('Aufeinanderfolgende Blöcke mit gleichem Akzent teilen den Abstand', async ({ page }) => {
        const ctas = page.locator('[data-block="callToAction"]');

        // Beide CTAs liegen auf "subtle": nur der zweite verzichtet auf den oberen Abstand
        await expect(ctas.nth(0)).not.toHaveClass(/section--joined/);
        await expect(ctas.nth(1)).toHaveClass(/section--joined/);
        await expect(ctas.nth(1)).toHaveCSS('padding-top', '0px');

        // Wechsel des Hintergrunds behält den vollen Abstand
        await expect(page.locator('[data-block="textImage"]')).not.toHaveClass(/section--joined/);
    });

    test('Bildtransforms liefern Bilder in srcset und moderne Formate', async ({ page, request }) => {
        const image = page.locator('.hero img');

        await expect(image).toHaveAttribute('fetchpriority', 'high');
        await expect(image).toHaveAttribute('alt', 'Testbild wide');

        const srcset = await image.getAttribute('srcset');
        const width = Number(await image.getAttribute('width'));
        const largest = Math.max(...srcset.split(',').map((candidate) => parseInt(candidate.trim().split(' ')[1], 10)));

        // Kein Hochskalieren: grösste Breite entspricht der tatsächlichen Breite
        expect(largest).toBe(width);

        const firstUrl = srcset.split(',')[0].trim().split(' ')[0];
        const response = await request.get(firstUrl);

        expect(response.status()).toBe(200);
        expect(response.headers()['content-type']).toMatch(/^image\//);

        // Bilder ausserhalb des ersten Sichtbereichs werden lazy geladen
        await expect(page.locator('[data-block="image"] img')).toHaveAttribute('loading', 'lazy');
    });

    test('Testseite ohne Konsolenfehler und axe-Verstösse', async ({ page }) => {
        const errors = collectConsoleErrors(page);

        await page.reload();
        await page.waitForLoadState('networkidle');
        await expectNoAxeViolations(page);
        expect(errors).toEqual([]);
    });
});
