// Playwright-Konfiguration für Browser-Tests gegen die laufende DDEV-Umgebung.
// Basis-URL über BASE_URL, sonst aus PRIMARY_SITE_URL in .env.

import { readFileSync } from 'node:fs';

import { defineConfig, devices } from '@playwright/test';

/**
 * Liest PRIMARY_SITE_URL aus .env, falls BASE_URL nicht gesetzt ist.
 *
 * @returns {string}
 */
function baseUrl() {
    if (process.env.BASE_URL) {
        return process.env.BASE_URL;
    }

    try {
        const match = readFileSync('.env', 'utf8').match(/^PRIMARY_SITE_URL=(.+)$/m);

        return match[1].replace(/^"|"$/g, '');
    } catch {
        return 'https://craft-starter.ddev.site';
    }
}

export default defineConfig({
    testDir: 'tests/e2e',
    outputDir: 'test-results/artifacts',
    fullyParallel: true,
    forbidOnly: Boolean(process.env.CI),
    retries: process.env.CI ? 1 : 0,
    reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]],

    use: {
        baseURL: baseUrl(),
        ignoreHTTPSErrors: true,
        trace: 'retain-on-failure',
        locale: 'de-CH',
    },

    projects: [
        { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 1000 } } },
        {
            name: 'mobile',
            use: { ...devices['Desktop Chrome'], viewport: { width: 390, height: 844 }, hasTouch: true },
        },
    ],
});
