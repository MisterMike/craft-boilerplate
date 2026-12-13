// Seitenprüfungen: Status, Konsole, Barrierefreiheit (axe) und horizontaler Überlauf
// in beiden Themes.

import { expect, test } from '@playwright/test';

import {
    PAGES,
    collectConsoleErrors,
    expectNoAxeViolations,
    expectNoHorizontalOverflow,
    presetTheme,
} from './helpers.js';

for (const theme of ['light', 'dark']) {
    test.describe(`Theme ${theme}`, () => {
        test.beforeEach(async ({ page }) => {
            await presetTheme(page, theme);
        });

        for (const path of PAGES) {
            test(`${path} ohne Fehler, Verstösse und Überlauf`, async ({ page }) => {
                const errors = collectConsoleErrors(page);
                const response = await page.goto(path);

                expect(response.status()).toBe(200);
                await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
                await page.waitForLoadState('networkidle');

                await expectNoHorizontalOverflow(page);
                await expectNoAxeViolations(page);
                expect(errors).toEqual([]);
            });
        }
    });
}

test('Unbekannte Seite liefert 404', async ({ page }) => {
    const response = await page.goto('/diese-seite-gibt-es-nicht');

    expect(response.status()).toBe(404);
});
