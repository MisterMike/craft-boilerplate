// Vite-Plugin: lädt die Seite neu, sobald sich Twig-Templates oder Übersetzungen ändern.

/**
 * @returns {import('vite').Plugin}
 */
export default function twigReload() {
    return {
        name: 'starter:twig-reload',

        configureServer(server) {
            const pattern = /\/(templates\/.+\.twig|translations\/.+\.php)$/;

            server.watcher.add(['templates/**/*.twig', 'translations/**/*.php']);
            server.watcher.on('change', (file) => {
                if (pattern.test(file)) {
                    server.ws.send({ type: 'full-reload', path: '*' });
                }
            });
        },
    };
}
