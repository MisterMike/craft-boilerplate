// Prüft Komponentenstruktur, Namenskollisionen, Layer und Factory-Exporte.
// Aufruf: npm run check (läuft vor Lint und Formatprüfung)

import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

import { COMPONENT_ROOT, validateComponents } from './lib/components.js';

const root = process.cwd();
const errors = validateComponents(root);

/**
 * Listet alle Dateien mit einer Endung unterhalb des Komponentenordners.
 *
 * @param {string} directory
 * @param {string} extension
 * @returns {string[]}
 */
function filesWithExtension(directory, extension) {
    return readdirSync(directory).flatMap((entry) => {
        const path = join(directory, entry);

        if (statSync(path).isDirectory()) {
            return filesWithExtension(path, extension);
        }

        return path.endsWith(extension) ? [path] : [];
    });
}

// Komponenten-CSS muss vollständig im Layer components liegen
for (const file of filesWithExtension(join(root, COMPONENT_ROOT), '.css')) {
    const css = readFileSync(file, 'utf8')
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .trim();

    if (!css.startsWith('@layer components')) {
        errors.push(`${file}: Regeln gehören in @layer components { … }`);
    }
}

// Alpine-Module brauchen eine Factory als Default-Export und dürfen nicht leer sein
for (const file of filesWithExtension(join(root, COMPONENT_ROOT), '.js')) {
    const source = readFileSync(file, 'utf8');

    if (!/export default function\s+\w+\s*\(/.test(source)) {
        errors.push(`${file}: erwartet "export default function <name>()"`);
    }
}

if (errors.length > 0) {
    console.error(`Komponentenprüfung fehlgeschlagen:\n- ${errors.join('\n- ')}`);
    process.exit(1);
}

console.log('Komponentenprüfung bestanden.');
