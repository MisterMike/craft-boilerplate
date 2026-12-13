// Interaktionen: Skip-Link, Navigation, Dialog mit Fokusrückgabe, Accordion, Tabs,
// Dropdown, Theme-Persistenz und Systemwechsel sowie Formulare.

import { expect, test } from '@playwright/test';

import { presetTheme } from './helpers.js';

test.describe('Navigation', () => {
    test('Skip-Link springt zum Hauptinhalt', async ({ page }) => {
        await page.goto('/styleguide/ui');
        await page.keyboard.press('Tab');

        const skipLink = page.getByRole('link', { name: 'Zum Inhalt springen' });

        await expect(skipLink).toBeFocused();
        await page.keyboard.press('Enter');
        await expect(page.locator('#main')).toBeFocused();
    });

    test('Mobiles Menü öffnet, schliesst mit Esc und gibt den Fokus zurück', async ({ page }, testInfo) => {
        test.skip(testInfo.project.name !== 'mobile', 'nur auf kleinen Bildschirmen sichtbar');

        await page.goto('/styleguide/ui');
        const toggle = page.getByRole('button', { name: 'Menü öffnen' });

        await toggle.click();
        const panel = page.locator('#mobile-navigation');

        await expect(panel).toBeVisible();
        await expect(panel.getByRole('button', { name: 'Menü schliessen' })).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(panel).toBeHidden();
        await expect(toggle).toBeFocused();
    });

    test('Mobiles Menü funktioniert ohne JavaScript', async ({ browser }, testInfo) => {
        test.skip(testInfo.project.name !== 'mobile', 'nur auf kleinen Bildschirmen sichtbar');

        const context = await browser.newContext({
            javaScriptEnabled: false,
            viewport: { width: 390, height: 844 },
            ignoreHTTPSErrors: true,
        });
        const page = await context.newPage();

        await page.goto('/styleguide/ui');
        await page.getByRole('button', { name: 'Menü öffnen' }).click();
        const panel = page.locator('#mobile-navigation');

        await expect(panel).toBeVisible();
        await panel.getByRole('button', { name: 'Menü schliessen' }).click();
        await expect(panel).toBeHidden();
        await context.close();
    });

    test('Dropdown öffnet per Klick und schliesst mit Esc', async ({ page }) => {
        await page.goto('/styleguide/navigation');
        const toggle = page.locator('[aria-controls="sg-dropdown"]');

        await toggle.click();
        await expect(toggle).toHaveAttribute('aria-expanded', 'true');
        await expect(page.locator('#sg-dropdown')).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(toggle).toHaveAttribute('aria-expanded', 'false');
        await expect(toggle).toBeFocused();
    });
});

test.describe('Komponenten', () => {
    test('Dialog hält den Fokus und gibt ihn an den Auslöser zurück', async ({ page }) => {
        await page.goto('/styleguide/ui');
        const trigger = page.getByRole('button', { name: 'Dialog öffnen' });

        await trigger.click();
        const dialog = page.getByRole('dialog', { name: 'Beispieldialog' });

        await expect(dialog).toBeVisible();
        await page.keyboard.press('Tab');
        expect(await dialog.evaluate((element) => element.contains(document.activeElement))).toBe(true);

        await page.keyboard.press('Escape');
        await expect(dialog).toBeHidden();
        await expect(trigger).toBeFocused();

        // Schliessen-Button gibt den Fokus ebenfalls zurück
        await trigger.click();
        await dialog.getByRole('button', { name: 'Dialog schliessen' }).click();
        await expect(trigger).toBeFocused();
    });

    test('Accordion öffnet exklusiv', async ({ page }) => {
        await page.goto('/styleguide/content');
        const items = page.locator('.accordion__item');

        await expect(items.nth(0)).toHaveAttribute('open', '');
        await items.nth(1).locator('summary').click();
        await expect(items.nth(1)).toHaveAttribute('open', '');
        await expect(items.nth(0)).not.toHaveAttribute('open', '');
    });

    test('Tabs reagieren auf Pfeiltasten, Pos1 und Ende', async ({ page }) => {
        await page.goto('/styleguide/content');
        const tabs = page.getByRole('tablist', { name: 'Beispiel-Tabs' }).getByRole('tab');

        await tabs.first().click();
        await page.keyboard.press('ArrowRight');
        await expect(tabs.nth(1)).toBeFocused();
        await expect(tabs.nth(1)).toHaveAttribute('aria-selected', 'true');
        await expect(page.locator('#sg-tabs-panel-2')).toBeVisible();
        await expect(page.locator('#sg-tabs-panel-1')).toBeHidden();
        await page.keyboard.press('End');
        await expect(tabs.nth(2)).toBeFocused();
        await page.keyboard.press('Home');
        await expect(tabs.nth(0)).toHaveAttribute('aria-selected', 'true');
    });

    test('Galerie wechselt mit Pfeiltasten und gibt den Fokus zurück', async ({ page }) => {
        await page.goto('/styleguide/media');
        const firstItem = page.locator('#sg-gallery, .gallery').first().locator('[data-gallery-item]').first();

        await firstItem.click();
        const status = page.locator('.gallery__status').first();

        await expect(status).toHaveText('1 / 4');
        await page.keyboard.press('ArrowRight');
        await expect(status).toHaveText('2 / 4');
        await page.keyboard.press('Escape');
        await expect(firstItem).toBeFocused();
    });

    test('Toast erscheint und lässt sich schliessen', async ({ page }) => {
        await page.goto('/styleguide/ui');
        await page.getByRole('button', { name: 'Fehler melden' }).click();
        const toast = page.locator('.toast');

        await expect(toast).toContainText('Das hat nicht geklappt.');
        await toast.getByRole('button', { name: 'Meldung schliessen' }).click();
        await expect(toast).toHaveCount(0);
    });
});

test.describe('Theme', () => {
    test('Auswahl bleibt nach dem Neuladen erhalten', async ({ page }, testInfo) => {
        test.skip(testInfo.project.name !== 'desktop', 'Umschalter im Kopf nur auf Desktop sichtbar');

        // Frischer Kontext ohne gespeicherte Präferenz; kein Init-Skript, das beim Neuladen zurücksetzt
        await page.emulateMedia({ colorScheme: 'light' });
        await page.goto('/styleguide/foundations');
        await page.locator('.site-header .theme-switcher').first().getByTitle('Dunkel').click();
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');

        await page.reload();
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
        await expect(page.locator('html')).toHaveAttribute('data-theme-preference', 'dark');
    });

    test('Systemmodus folgt dem Betriebssystem', async ({ page }) => {
        await presetTheme(page, 'system');
        await page.emulateMedia({ colorScheme: 'light' });
        await page.goto('/');
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

        await page.emulateMedia({ colorScheme: 'dark' });
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    });

    test('Ohne Storage-Zugriff funktioniert die Umschaltung im Speicher', async ({ page }) => {
        await page.addInitScript(() => {
            Object.defineProperty(window, 'localStorage', {
                get() {
                    throw new DOMException('blocked', 'SecurityError');
                },
            });
        });
        const errors = [];

        page.on('pageerror', (error) => errors.push(error.message));
        await page.goto('/');
        await page.evaluate(() => window.themeController.set('dark'));
        await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
        expect(errors).toEqual([]);
    });

    test('Ohne JavaScript gilt die Systemeinstellung', async ({ browser }) => {
        const context = await browser.newContext({
            javaScriptEnabled: false,
            colorScheme: 'dark',
            ignoreHTTPSErrors: true,
        });
        const page = await context.newPage();

        await page.goto('/');
        const background = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
        const scheme = await page.evaluate(() => getComputedStyle(document.documentElement).colorScheme);

        expect(scheme).toContain('dark');
        expect(background).not.toBe('rgb(255, 255, 255)');
        await context.close();
    });
});

test.describe('Formulare', () => {
    test('Label, Hilfe- und Fehlertext sind verknüpft', async ({ page }) => {
        await page.goto('/styleguide/forms');
        const email = page.getByRole('textbox', { name: 'E-Mail' });

        await expect(email).toHaveAttribute('aria-invalid', 'true');
        await expect(email).toHaveAccessibleDescription(/Rückfragen.*gültige E-Mail-Adresse/);
        await page.locator('label', { hasText: 'Newsletter abonnieren' }).click();
        await expect(page.getByLabel('Newsletter abonnieren')).toBeChecked();
        await expect(page.getByRole('switch', { name: 'Benachrichtigungen' })).toBeChecked();
        await expect(page.getByLabel('Kundennummer')).toBeDisabled();

        // IDs sind eindeutig
        const duplicateIds = await page.evaluate(() => {
            const ids = [...document.querySelectorAll('[id]')].map((element) => element.id);

            return ids.filter((id, index) => ids.indexOf(id) !== index);
        });

        expect(duplicateIds).toEqual([]);
    });
});
