// Leitet Alpine-Namen aus Komponentenpfaden ab und erkennt Namenskollisionen.

/**
 * Wandelt kebab-case in camelCase um (mobile-navigation → mobileNavigation).
 *
 * @param {string} name
 * @returns {string}
 */
export function toCamelCase(name) {
    return name.replace(/-([a-z0-9])/g, (_, char) => char.toUpperCase());
}

/**
 * Erstellt aus import.meta.glob-Ergebnissen eine Map von Alpine-Namen zu Factories.
 * Bricht bei doppelten Namen mit beiden Pfaden ab.
 *
 * @param {Record<string, Function>} modules Pfad → Default-Export
 * @returns {Map<string, Function>}
 */
export function collectComponents(modules) {
    const components = new Map();
    const sources = new Map();

    for (const [path, factory] of Object.entries(modules).sort(([a], [b]) => a.localeCompare(b))) {
        const fileName = path.split('/').pop().replace(/\.js$/, '');
        const name = toCamelCase(fileName);

        if (typeof factory !== 'function') {
            throw new TypeError(`${path} muss eine Factory als Default-Export liefern.`);
        }

        if (components.has(name)) {
            throw new Error(`Alpine-Komponente "${name}" doppelt: ${sources.get(name)} und ${path}`);
        }

        components.set(name, factory);
        sources.set(name, path);
    }

    return components;
}
