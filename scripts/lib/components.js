// Gemeinsame Hilfsfunktionen für Komponenten-Erkennung, Prüfung und Generator.
// Wird von Vite, dem Check-Skript und dem Generator verwendet.

import { readdirSync, statSync } from 'node:fs';
import { basename, dirname, join, relative, sep } from 'node:path';

export const COMPONENT_ROOT = 'templates/_components';
export const COMPONENT_GROUPS = ['ui', 'content', 'navigation', 'media', 'forms'];

/**
 * Wandelt einen kebab-case-Namen in camelCase um (mobile-navigation → mobileNavigation).
 *
 * @param {string} name
 * @returns {string}
 */
export function toCamelCase(name) {
    return name.replace(/-([a-z0-9])/g, (_, char) => char.toUpperCase());
}

/**
 * Listet rekursiv alle Dateien unterhalb eines Ordners.
 *
 * @param {string} directory
 * @returns {string[]}
 */
function listFiles(directory) {
    let entries;

    try {
        entries = readdirSync(directory);
    } catch {
        return [];
    }

    return entries.flatMap((entry) => {
        const path = join(directory, entry);

        return statSync(path).isDirectory() ? listFiles(path) : [path];
    });
}

/**
 * Prüft Ordnerstruktur, Dateinamen und Alpine-Namen aller Komponenten.
 * Liefert eine Liste verständlicher Fehlermeldungen; leer bedeutet gültig.
 *
 * @param {string} rootDirectory Projektwurzel
 * @returns {string[]}
 */
export function validateComponents(rootDirectory) {
    const errors = [];
    const alpineNames = new Map();
    const blockNames = new Map();
    const componentDirectory = join(rootDirectory, COMPONENT_ROOT);

    for (const file of listFiles(componentDirectory).sort()) {
        const relativePath = relative(rootDirectory, file).split(sep).join('/');
        const parts = relative(componentDirectory, file).split(sep);
        const extension = file.split('.').pop();

        if (!['twig', 'css', 'js'].includes(extension)) {
            continue;
        }

        // Struktur: <gruppe>/<name>/<name>.<ext>
        if (parts.length !== 3) {
            errors.push(`${relativePath}: erwartet ${COMPONENT_ROOT}/<gruppe>/<name>/<name>.${extension}`);
            continue;
        }

        const [group, folder, fileName] = parts;
        const name = basename(fileName, `.${extension}`);

        if (!COMPONENT_GROUPS.includes(group)) {
            errors.push(`${relativePath}: unbekannte Gruppe "${group}" (${COMPONENT_GROUPS.join(', ')})`);
        }

        if (name !== folder || !/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(name)) {
            errors.push(`${relativePath}: Dateiname muss dem Ordner entsprechen und kebab-case sein`);
        }

        // Namenskollisionen über Gruppen hinweg abbrechen, mit beiden Pfaden
        const registry = extension === 'js' ? alpineNames : extension === 'css' ? blockNames : null;
        const key = extension === 'js' ? toCamelCase(name) : name;

        if (registry?.has(key)) {
            errors.push(`Namenskollision "${key}": ${registry.get(key)} und ${relativePath}`);
        } else {
            registry?.set(key, relativePath);
        }
    }

    return errors;
}

/**
 * Prüft, ob eine Datei zu den Komponenten gehört.
 *
 * @param {string} rootDirectory
 * @param {string} file
 * @returns {boolean}
 */
export function isComponentFile(rootDirectory, file) {
    return dirname(relative(rootDirectory, file)).split(sep).join('/').startsWith(COMPONENT_ROOT);
}
