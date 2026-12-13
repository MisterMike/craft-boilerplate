// Gemeinsame Hilfen für die Browser-Tests: Konsolenfehler, axe-Prüfung und Überlauf.

import AxeBuilder from '@axe-core/playwright';
import { expect } from '@playwright/test';

// Seiten, die in jedem Lauf geprüft werden
export const PAGES = [
    '/',
    '/styleguide/foundations',
    '/styleguide/layout',
    '/styleguide/ui',
    '/styleguide/content',
    '/styleguide/navigation',
    '/styleguide/media',
    '/styleguide/forms',
    '/styleguide/matrix',
];

/**
 * Sammelt Konsolenfehler und Seitenfehler der eigenen Domain.
 * Meldungen eingebetteter Drittanbieter (z. B. YouTube) werden ignoriert.
 *
 * @param {import('@playwright/test').Page} page
 * @returns {string[]} Wird während des Tests befüllt
 */
export function collectConsoleErrors(page) {
    const errors = [];
    const ownOrigin = () => new URL(page.url() || 'about:blank').origin;

    page.on('console', (message) => {
        const source = message.location().url ?? '';

        if (message.type() === 'error' && (!source || source.startsWith(ownOrigin()))) {
            errors.push(message.text());
        }
    });
    page.on('pageerror', (error) => errors.push(error.message));

    return errors;
}

/**
 * Prüft die Seite mit axe auf WCAG 2.2 A/AA; eingebettete Drittanbieter-Frames ausgenommen.
 *
 * @param {import('@playwright/test').Page} page
 */
export async function expectNoAxeViolations(page) {
    const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .exclude('.video iframe')
        .analyze();

    const summary = results.violations.map(
        (violation) => `${violation.id}: ${violation.nodes.map((node) => node.target.join(' ')).join(', ')}`,
    );

    expect(summary, summary.join('\n')).toEqual([]);
}

/**
 * Prüft, dass die Seite nicht horizontal überläuft.
 *
 * @param {import('@playwright/test').Page} page
 */
export async function expectNoHorizontalOverflow(page) {
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

    expect(overflow, 'horizontaler Überlauf in Pixeln').toBeLessThanOrEqual(0);
}

/**
 * Setzt die Theme-Präferenz vor dem Laden der Seite.
 *
 * @param {import('@playwright/test').Page} page
 * @param {'light'|'dark'|'system'} preference
 */
export async function presetTheme(page, preference) {
    await page.addInitScript((value) => {
        if (value === 'system') {
            window.localStorage.removeItem('theme-preference');
        } else {
            window.localStorage.setItem('theme-preference', value);
        }
    }, preference);
}
