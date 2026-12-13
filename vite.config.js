// Vite-Konfiguration: Build nach web/dist und Dev-Server für DDEV mit HTTPS und HMR.

import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

import componentGuard from './scripts/vite/component-guard.js';
import twigReload from './scripts/vite/twig-reload.js';

// Öffentliche Adresse des Dev-Servers über den DDEV-Router
const devServerOrigin = process.env.DDEV_PRIMARY_URL ? `${process.env.DDEV_PRIMARY_URL}:5173` : 'http://localhost:5173';

export default defineConfig(({ command }) => ({
    base: command === 'serve' ? '/' : '/dist/',
    publicDir: false,

    plugins: [tailwindcss(), componentGuard(), twigReload()],

    // Produktionsbuild mit Manifest und gehashten Dateinamen, ohne Sourcemaps
    build: {
        outDir: 'web/dist',
        emptyOutDir: true,
        manifest: true,
        sourcemap: false,
        rolldownOptions: {
            input: {
                app: 'frontend/js/app.js',
                styleguide: 'frontend/js/styleguide.js',
            },
        },
    },

    // Dev-Server im Web-Container, erreichbar über https://<projekt>.ddev.site:5173
    server: {
        host: '0.0.0.0',
        port: 5173,
        strictPort: true,
        origin: devServerOrigin,
        cors: {
            origin: /^https?:\/\/(?:[a-z0-9-]+\.)*ddev\.site(?::\d+)?$/,
        },
        watch: {
            ignored: ['**/vendor/**', '**/storage/**', '**/web/**', '**/test-results/**'],
        },
    },
}));
