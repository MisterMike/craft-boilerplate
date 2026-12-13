// Prüft die Verwendung der Design Tokens: jede var()-Referenz muss definiert sein,
// und es entstehen keine numerischen Farbskalen (siehe AGENTS.md).
// Aufruf: npm run check

import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = process.cwd();
const SOURCES = ['frontend', 'templates'];
const EXTENSIONS = ['.css', '.twig', '.js'];

// Von Tailwind bereitgestellte Variablen, die im eigenen Code verwendet werden dürfen
const TAILWIND_VARIABLES = new Set(['--spacing']);

// Numerische Skalen wie --neutral-100 oder --primary-950 sind nicht erwünscht
const COLOR_SCALE = /(--[a-z]+-(?:50|[1-9]00|950|0))\s*:/g;
const DEFINITION = /(--[a-z][a-z0-9-]*)\s*:/g;
// Referenzen mit Fallback wie var(--stack-space, …) sind bewusste Überschreib-Hooks
const REFERENCE = /var\(\s*(--[a-z][a-z0-9-]*)\s*(,)?/g;

/**
 * Listet alle Quelldateien mit den geprüften Endungen.
 *
 * @param {string} directory
 * @returns {string[]}
 */
function sourceFiles(directory) {
    return readdirSync(directory).flatMap((entry) => {
        const path = join(directory, entry);

        if (statSync(path).isDirectory()) {
            return sourceFiles(path);
        }

        return EXTENSIONS.some((extension) => path.endsWith(extension)) ? [path] : [];
    });
}

const files = SOURCES.flatMap((source) => sourceFiles(join(root, source)));
const defined = new Set(TAILWIND_VARIABLES);
const references = [];
const errors = [];

// Definitionen und Referenzen sammeln
for (const file of files) {
    const content = readFileSync(file, 'utf8');
    const name = relative(root, file);

    for (const [, variable] of content.matchAll(DEFINITION)) {
        defined.add(variable);
    }

    for (const [, variable] of content.matchAll(COLOR_SCALE)) {
        errors.push(`${name}: numerische Farbskala ${variable} – stattdessen wenige benannte Farben in theme.css`);
    }

    for (const match of content.matchAll(REFERENCE)) {
        const line = content.slice(0, match.index).split('\n').length;

        references.push({ variable: match[1], hasFallback: Boolean(match[2]), location: `${name}:${line}` });
    }
}

// Tailwind-interne Variablen (--tw-*) werden von Tailwind selbst gesetzt
for (const { variable, hasFallback, location } of references) {
    if (!hasFallback && !variable.startsWith('--tw-') && !defined.has(variable)) {
        errors.push(`${location}: ${variable} ist nirgends definiert`);
    }
}

if (errors.length > 0) {
    console.error(`Token-Prüfung fehlgeschlagen:\n${errors.map((error) => `  - ${error}`).join('\n')}`);
    process.exit(1);
}

console.log(`Token-Prüfung bestanden (${references.length} Referenzen, ${defined.size} Definitionen).`);
