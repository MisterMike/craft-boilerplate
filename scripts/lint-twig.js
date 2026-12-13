// Formatprüfung für Twig-Templates. Es gibt keinen Formatter, der Craft-Tags
// zuverlässig unterstützt; geprüft werden deshalb die Projektregeln:
// Einrückung in Viererschritten, keine Tabs, kein Leerraum am Zeilenende,
// abschliessender Zeilenumbruch, Kommentar zum Zweck am Dateianfang und
// "only" bei Includes von Komponenten.
// Die Twig-Syntax selbst prüft scripts/craft/lint-twig.php mit Craft.

import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = process.cwd();
const errors = [];

/**
 * @param {string} directory
 * @returns {string[]}
 */
function twigFiles(directory) {
    return readdirSync(directory).flatMap((entry) => {
        const path = join(directory, entry);

        if (statSync(path).isDirectory()) {
            return twigFiles(path);
        }

        return path.endsWith('.twig') ? [path] : [];
    });
}

for (const file of twigFiles(join(root, 'templates'))) {
    const name = relative(root, file);
    const source = readFileSync(file, 'utf8');
    const lines = source.split('\n');

    if (!source.trimStart().startsWith('{#')) {
        errors.push(`${name}: Kommentar zum Zweck am Dateianfang fehlt`);
    }

    if (!source.endsWith('\n')) {
        errors.push(`${name}: Zeilenumbruch am Dateiende fehlt`);
    }

    // Kommentar- und verbatim-Blöcke sind von der Einrückungsprüfung ausgenommen
    let inComment = false;

    lines.forEach((line, index) => {
        const position = `${name}:${index + 1}`;

        if (/\t/.test(line)) {
            errors.push(`${position}: Tabulator statt Leerzeichen`);
        }

        if (/\s+$/.test(line)) {
            errors.push(`${position}: Leerraum am Zeilenende`);
        }

        const indent = line.match(/^ */)[0].length;

        if (!inComment && line.trim() !== '' && indent % 4 !== 0) {
            errors.push(`${position}: Einrückung ist kein Vielfaches von 4`);
        }

        if (line.includes('{#') && !line.includes('#}')) {
            inComment = true;
        } else if (line.includes('#}')) {
            inComment = false;
        }

        // Komponenten-Includes müssen ihren Kontext explizit übergeben
        if (/\{%-?\s*include\s+'_components\//.test(line)) {
            const statement = lines.slice(index, index + 30).join('\n');
            const end = statement.indexOf('%}');

            if (!/\bonly\s*-?$/.test(statement.slice(0, end).trim())) {
                errors.push(`${position}: Komponenten-Include ohne "only"`);
            }
        }
    });
}

if (errors.length > 0) {
    console.error(`Twig-Prüfung fehlgeschlagen:\n- ${errors.join('\n- ')}`);
    process.exit(1);
}

console.log('Twig-Prüfung bestanden.');
