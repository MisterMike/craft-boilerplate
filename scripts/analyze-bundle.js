// Misst initiales JS und CSS der Startseite gzip-komprimiert, inklusive aller
// statisch importierten Chunks, anhand des Vite-Manifests.
// Aufruf nach dem Build: npm run analyze

import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

const DIST = 'web/dist';
const ENTRY = 'frontend/js/app.js';
const BUDGET = { js: 30 * 1024, css: 25 * 1024 };

let manifest;

try {
    manifest = JSON.parse(readFileSync(join(DIST, '.vite/manifest.json'), 'utf8'));
} catch {
    console.error('Kein Manifest gefunden. Zuerst "npm run build" ausführen.');
    process.exit(1);
}

/**
 * Sammelt rekursiv alle Dateien, die beim ersten Laden des Einstiegspunkts nötig sind.
 *
 * @param {string} key Manifest-Schlüssel
 * @param {Set<string>} seen Bereits besuchte Schlüssel
 * @returns {{js: Set<string>, css: Set<string>}}
 */
function collect(key, seen = new Set(), files = { js: new Set(), css: new Set() }) {
    if (seen.has(key)) {
        return files;
    }

    seen.add(key);
    const chunk = manifest[key];

    files.js.add(chunk.file);
    (chunk.css ?? []).forEach((file) => files.css.add(file));
    (chunk.imports ?? []).forEach((child) => collect(child, seen, files));

    return files;
}

const files = collect(ENTRY);
const kilobytes = (bytes) => `${(bytes / 1024).toFixed(1)} KB`;
let failed = false;

// Pro Dateityp roh und komprimiert messen und mit dem Budget vergleichen
for (const type of ['js', 'css']) {
    let raw = 0;
    let gzip = 0;

    for (const file of files[type]) {
        const content = readFileSync(join(DIST, file));

        raw += content.length;
        gzip += gzipSync(content, { level: 9 }).length;
    }

    const withinBudget = gzip <= BUDGET[type];

    failed ||= !withinBudget;
    console.log(
        `${type.toUpperCase().padEnd(3)} ${[...files[type]].join(', ')}\n    roh ${kilobytes(raw)}, gzip ${kilobytes(gzip)} ` +
            `(Orientierungswert ${kilobytes(BUDGET[type])}) ${withinBudget ? 'OK' : 'ÜBERSCHRITTEN'}`,
    );
}

process.exit(failed ? 1 : 0);
