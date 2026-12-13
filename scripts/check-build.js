// Prüft den Produktionsbuild vor dem Deployment: Das Vite-Manifest muss
// existieren, die Einstiegspunkte enthalten, alle darin genannten Dateien
// müssen in web/dist liegen und Sourcemaps dürfen nicht ausgeliefert werden.
//
// Aufruf nach "npm run build":
//   node scripts/check-build.js                            Deployment (nur app.js)
//   node scripts/check-build.js frontend/js/styleguide.js  zusätzliche Einstiegspunkte

import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = process.cwd();

// Build-Verzeichnis aus vite.config.js (build.outDir)
const DIST_DIR = join(root, 'web/dist');

// Manifest, das Craft liest: entspricht 'manifestPath' in config/vite.php
// ('@webroot/dist/.vite/manifest.json'). Bei Änderungen beide anpassen.
const MANIFEST_PATH = join(DIST_DIR, '.vite/manifest.json');

// Einstiegspunkt der Website; weitere werden als Argumente übergeben
const requiredEntries = ['frontend/js/app.js', ...process.argv.slice(2)];

const errors = [];

/**
 * @param {string} directory
 * @returns {string[]} Alle Dateien unterhalb des Verzeichnisses
 */
function filesIn(directory) {
    return readdirSync(directory, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile())
        .map((entry) => join(entry.parentPath, entry.name));
}

// Build-Verzeichnis und Manifest
if (!existsSync(DIST_DIR)) {
    errors.push('web/dist fehlt. Zuerst "npm run build" ausführen.');
} else if (!existsSync(MANIFEST_PATH)) {
    errors.push(`Manifest fehlt: ${relative(root, MANIFEST_PATH)}`);
} else {
    const manifest = JSON.parse(readFileSync(MANIFEST_PATH, 'utf8'));

    // Erwartete Einstiegspunkte
    for (const entry of requiredEntries) {
        if (!manifest[entry]?.isEntry) {
            errors.push(`Einstiegspunkt fehlt im Manifest: ${entry}`);
        }
    }

    // Jede im Manifest genannte Datei muss tatsächlich gebaut worden sein
    for (const chunk of Object.values(manifest)) {
        const files = [chunk.file, ...(chunk.css ?? []), ...(chunk.assets ?? [])];

        for (const file of files.filter(Boolean)) {
            if (!existsSync(join(DIST_DIR, file))) {
                errors.push(`Datei aus dem Manifest fehlt: web/dist/${file}`);
            }
        }
    }

    // Keine Sourcemaps in Produktion
    for (const file of filesIn(DIST_DIR).filter((path) => path.endsWith('.map'))) {
        errors.push(`Sourcemap im Build: ${relative(root, file)}`);
    }
}

// Ergebnis
if (errors.length > 0) {
    console.error(errors.map((error) => `✗ ${error}`).join('\n'));
    process.exit(1);
}

console.log(`✓ Build vollständig (${relative(root, MANIFEST_PATH)}, ${requiredEntries.join(', ')})`);
