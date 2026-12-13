// Vite-Plugin: prüft Komponentennamen beim Build und im Dev-Betrieb.
// Kollisionen brechen den Build mit beiden Pfaden ab; im Dev-Server erscheint
// die Meldung im Terminal und als Overlay im Browser.

import { isComponentFile, validateComponents } from '../lib/components.js';

/**
 * @returns {import('vite').Plugin}
 */
export default function componentGuard() {
    let root = process.cwd();

    return {
        name: 'starter:component-guard',

        configResolved(config) {
            root = config.root;
        },

        // Produktionsbuild und Start des Dev-Servers
        buildStart() {
            const errors = validateComponents(root);

            if (errors.length > 0) {
                this.error(`Ungültige Komponenten:\n${errors.join('\n')}`);
            }
        },

        // Hinzufügen und Löschen während des Dev-Betriebs
        configureServer(server) {
            const revalidate = (file) => {
                if (!isComponentFile(root, file)) {
                    return;
                }

                const errors = validateComponents(root);

                if (errors.length > 0) {
                    const message = `Ungültige Komponenten:\n${errors.join('\n')}`;

                    server.config.logger.error(message);
                    server.ws.send({ type: 'error', err: { message, stack: '' } });
                } else {
                    server.ws.send({ type: 'full-reload' });
                }
            };

            server.watcher.on('add', revalidate);
            server.watcher.on('unlink', revalidate);
        },
    };
}
