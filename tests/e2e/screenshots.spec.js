// Screenshots in drei Viewports und beiden Themes zur visuellen Durchsicht.
// Ablage: test-results/screenshots oder SCREENSHOT_DIR. Kein pixelgenauer Vergleich.

import { test } from '@playwright/test';

import { presetTheme } from './helpers.js';

const OUTPUT_DIR = process.env.SCREENSHOT_DIR ?? 'test-results/screenshots';

const VIEWPORTS = [
    { name: 'mobile', width: 390, height: 844 },
    { name: 'tablet', width: 768, height: 1024 },
    { name: 'desktop', width: 1440, height: 1000 },
];
const TARGETS = [
    { name: 'home', path: '/' },
    { name: 'styleguide-ui', path: '/styleguide/ui' },
    { name: 'styleguide-content', path: '/styleguide/content' },
    { name: 'styleguide-forms', path: '/styleguide/forms' },
    { name: 'styleguide-foundations', path: '/styleguide/foundations' },
    { name: 'styleguide-navigation', path: '/styleguide/navigation' },
    { name: 'styleguide-media', path: '/styleguide/media' },
    { name: 'matrix', path: '/starter-test' },
];

test.describe('Screenshots', () => {
    // Viewports werden pro Test gesetzt; daher nur einmal im Projekt "desktop" ausführen
    // eslint-disable-next-line no-empty-pattern -- Playwright verlangt Destrukturierung
    test.beforeEach(({}, testInfo) => {
        test.skip(testInfo.project.name !== 'desktop', 'einmal pro Lauf');
    });

    for (const theme of ['light', 'dark']) {
        for (const viewport of VIEWPORTS) {
            test(`${theme} ${viewport.name}`, async ({ page }) => {
                await presetTheme(page, theme);
                await page.setViewportSize({ width: viewport.width, height: viewport.height });

                for (const target of TARGETS) {
                    await page.goto(target.path);
                    await page.waitForLoadState('networkidle');

                    // Lazy-Bilder für Ganzseitenaufnahmen sofort laden
                    await page.evaluate(async () => {
                        const images = [...document.images];

                        images.forEach((image) => image.setAttribute('loading', 'eager'));
                        await Promise.all(images.map((image) => image.decode().catch(() => {})));
                    });
                    await page.screenshot({
                        path: `${OUTPUT_DIR}/${target.name}-${viewport.name}-${theme}.png`,
                        fullPage: true,
                    });
                }
            });
        }
    }
});
