// Kontrast der semantischen Farbpaare nach WCAG 2.2 AA in beiden Themes und auf allen
// Akzentflächen (data-accent). Prüft die Tokens direkt, unabhängig davon, welche
// Komponenten auf einer Seite stehen.
// Schlägt ein Paar nach einer Anpassung des Corporate Designs fehl, in theme.css den
// Text auf der Markenfarbe (--on-*) oder die betroffene semantische Farbe anpassen.

import { expect, test } from '@playwright/test';

import { presetTheme } from './helpers.js';

// [Vordergrund, Hintergrund, Mindestkontrast]; Tönungen wie in den Komponenten
const PAIRS = [
    ['--color-ink', '--color-background', 4.5],
    ['--color-ink', '--color-surface', 4.5],
    ['--color-heading', '--color-background', 4.5],
    ['--color-muted', '--color-background', 4.5],
    ['--color-muted', '--color-surface', 4.5],
    ['--color-link', '--color-background', 4.5],
    ['--color-link', '--color-surface', 4.5],
    ['--color-link', '--color-surface-strong', 4.5],
    ['--color-ink', '--color-surface-strong', 4.5],
    ['--color-on-primary', '--color-primary', 4.5],
    ['--color-on-secondary', '--color-secondary', 4.5],
    ['--color-on-accent', '--color-accent', 4.5],
    ['--color-focus', '--color-background', 3],
    ['--color-focus', '--color-surface', 3],
    ['--color-control', '--color-background', 3],
    ['--color-control', '--color-surface', 3],
    ['--color-border-strong', '--color-background', 3],
    ['--color-border-strong', '--color-surface', 3],
    ...['success', 'warning', 'danger', 'info'].flatMap((status) => [
        [`--color-${status}`, '--color-background', 4.5],
        [`--color-${status}`, { base: '--color-surface', tint: `--color-${status}`, amount: 0.15 }, 4.5],
        ['--color-ink', { base: '--color-surface', tint: `--color-${status}`, amount: 0.15 }, 4.5],
    ]),
];

// Akzentflächen aus theme.css; null steht für die Seite ohne Akzent
const ACCENTS = [null, 'subtle', 'strong', 'brand'];

/**
 * Misst alle Paare im Browser: Farben werden über ein Canvas in sRGB aufgelöst,
 * Tönungen mit Transparenz über den Grund gelegt.
 *
 * @param {import('@playwright/test').Page} page
 * @param {string|null} accent Wert für data-accent oder null
 * @returns {Promise<Array<{ pair: string, ratio: number, minimum: number }>>}
 */
function measure(page, accent) {
    return page.evaluate(
        ({ pairs, accent }) => {
            const scope = document.createElement('div');
            const probe = document.createElement('span');
            const canvas = document.createElement('canvas');
            const context = canvas.getContext('2d', { willReadFrequently: true });

            if (accent) {
                scope.dataset.accent = accent;
            }

            scope.append(probe);
            document.body.append(scope);
            canvas.width = 1;
            canvas.height = 1;

            const resolve = (token) => {
                probe.style.color = `var(${token})`;

                return getComputedStyle(probe).color;
            };

            const pixel = (layers) => {
                context.clearRect(0, 0, 1, 1);
                layers.forEach(({ color, alpha = 1 }) => {
                    context.globalAlpha = alpha;
                    context.fillStyle = color;
                    context.fillRect(0, 0, 1, 1);
                });
                context.globalAlpha = 1;

                return [...context.getImageData(0, 0, 1, 1).data].slice(0, 3);
            };

            const luminance = (rgb) => {
                const [r, g, b] = rgb.map((channel) => {
                    const value = channel / 255;

                    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
                });

                return 0.2126 * r + 0.7152 * g + 0.0722 * b;
            };

            return pairs.map(([foreground, background, minimum]) => {
                const backgroundLayers =
                    typeof background === 'string'
                        ? [{ color: resolve(background) }]
                        : [
                              { color: resolve(background.base) },
                              { color: resolve(background.tint), alpha: background.amount },
                          ];
                const backgroundRgb = pixel(backgroundLayers);
                const foregroundRgb = pixel([...backgroundLayers, { color: resolve(foreground) }]);
                const [light, dark] = [luminance(foregroundRgb), luminance(backgroundRgb)].sort((a, b) => b - a);
                const label =
                    typeof background === 'string' ? background : `${background.tint} 15 % auf ${background.base}`;

                return {
                    pair: `${accent ? `[${accent}] ` : ''}${foreground} auf ${label}`,
                    ratio: (light + 0.05) / (dark + 0.05),
                    minimum,
                };
            });
        },
        { pairs: PAIRS, accent },
    );
}

for (const theme of ['light', 'dark']) {
    test(`Kontraste der Farb-Tokens (${theme})`, async ({ page }, testInfo) => {
        test.skip(testInfo.project.name !== 'desktop', 'unabhängig vom Viewport');

        await presetTheme(page, theme);
        await page.goto('/');

        const results = [];

        for (const accent of ACCENTS) {
            results.push(...(await measure(page, accent)));
        }

        const failures = results
            .filter(({ ratio, minimum }) => ratio < minimum)
            .map(({ pair, ratio, minimum }) => `${pair}: ${ratio.toFixed(2)} < ${minimum}`);

        await testInfo.attach('kontraste.json', {
            body: JSON.stringify(results, null, 2),
            contentType: 'application/json',
        });
        expect(failures, failures.join('\n')).toEqual([]);
    });
}
