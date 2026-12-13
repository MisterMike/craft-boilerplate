// Komponenten-Generator. Erzeugt Twig, CSS und optional ein Alpine-Modul.
// Aufruf: npm run component -- content/event-card --alpine
//         npm run component            (interaktiver Modus)

import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { createInterface } from 'node:readline/promises';

import { COMPONENT_GROUPS, COMPONENT_ROOT, toCamelCase, validateComponents } from './lib/components.js';

const NAME_PATTERN = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/;

/**
 * Liest Gruppe, Name und Alpine-Option aus den Argumenten oder interaktiv.
 *
 * @returns {Promise<{group: string, name: string, alpine: boolean}>}
 */
async function readOptions() {
    const args = process.argv.slice(2);
    const target = args.find((arg) => !arg.startsWith('--'));

    if (target) {
        const [group, name, ...rest] = target.split('/');

        return { group, name: rest.length ? '' : name, alpine: args.includes('--alpine') };
    }

    const prompt = createInterface({ input: process.stdin, output: process.stdout });

    try {
        const group = (await prompt.question(`Gruppe (${COMPONENT_GROUPS.join(', ')}): `)).trim();
        const name = (await prompt.question('Name in kebab-case, z. B. event-card: ')).trim();
        const alpine = /^(j|ja|y|yes)$/i.test((await prompt.question('Alpine-Modul erzeugen? (j/N): ')).trim());

        return { group, name, alpine };
    } finally {
        prompt.close();
    }
}

/**
 * @param {string} name kebab-case
 * @returns {string} Lesbarer Titel
 */
function toTitle(name) {
    return name
        .split('-')
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(' ');
}

// Vorlagen nach den Projektregeln: deutsche Kommentare, vier Leerzeichen, only
function twigTemplate(group, name, alpine) {
    const alpineAttribute = alpine ? ` x-data="${toCamelCase(name)}"` : '';
    const alpineContent = alpine
        ? `
    <button type="button" class="${name}__toggle" x-on:click="toggle()" x-bind:aria-expanded="isOpen.toString()">
        {{ title }}
    </button>
    <div class="${name}__content" x-show="isOpen" x-cloak>
        {{ text ?? null }}
    </div>`
        : `
    <h3 class="${name}__title">{{ title }}</h3>

    {% if text ?? null %}
        <p class="${name}__text">{{ text }}</p>
    {% endif %}`;

    return `{#
 # ${toTitle(name)} – TODO: Zweck der Komponente in einem Satz beschreiben.
 #
 # Aufruf:
 #   {% include '_components/${group}/${name}/${name}.twig' with { title: '…' } only %}
 #
 # @param string      title Titel
 # @param string|null text  Optionaler Text
 #}

<div class="${name}"${alpineAttribute}>${alpineContent}
</div>
`;
}

function cssTemplate(name) {
    return `/* ${toTitle(name)}: TODO Gestaltung kurz beschreiben.
   Nur semantische Tokens aus theme.css (z. B. --color-surface, --gap-medium, --radius-card);
   neue Tokens nur bei konkretem Bedarf und dann zentral in theme.css. */

@layer components {
    .${name} {
        display: grid;
        gap: var(--gap-small);
    }
}
`;
}

function jsTemplate(name) {
    const factory = toCamelCase(name);

    return `// ${toTitle(name)}: TODO Verhalten kurz beschreiben.

/**
 * @returns {object} Alpine-Komponente "${factory}"
 */
export default function ${factory}() {
    return {
        isOpen: false,

        toggle() {
            this.isOpen = !this.isOpen;
        },

        // Hier globale Listener entfernen und laufende Requests abbrechen
        destroy() {},
    };
}
`;
}

const { group, name, alpine } = await readOptions();

// Eingaben und Kollisionen vor dem Schreiben prüfen
const problems = [];

if (!COMPONENT_GROUPS.includes(group)) {
    problems.push(`Unbekannte Gruppe "${group}". Erlaubt: ${COMPONENT_GROUPS.join(', ')}`);
}

if (!NAME_PATTERN.test(name ?? '')) {
    problems.push(`Ungültiger Name "${name ?? ''}". Erwartet kebab-case, z. B. event-card`);
}

const directory = join(COMPONENT_ROOT, group, name ?? '');

if (problems.length === 0) {
    if (existsSync(directory)) {
        problems.push(`${directory} existiert bereits; es wird nichts überschrieben.`);
    }

    for (const otherGroup of COMPONENT_GROUPS.filter((entry) => entry !== group)) {
        if (existsSync(join(COMPONENT_ROOT, otherGroup, name))) {
            problems.push(`Namenskollision mit ${join(COMPONENT_ROOT, otherGroup, name)}`);
        }
    }
}

if (problems.length > 0) {
    console.error(problems.join('\n'));
    process.exit(1);
}

const files = {
    [`${name}.twig`]: twigTemplate(group, name, alpine),
    [`${name}.css`]: cssTemplate(name),
    ...(alpine ? { [`${name}.js`]: jsTemplate(name) } : {}),
};

mkdirSync(directory, { recursive: true });

for (const [fileName, content] of Object.entries(files)) {
    writeFileSync(join(directory, fileName), content, { flag: 'wx' });
    console.log(`erstellt ${join(directory, fileName)}`);
}

const errors = validateComponents(process.cwd());

if (errors.length > 0) {
    console.error(`Achtung:\n${errors.join('\n')}`);
    process.exit(1);
}

console.log('\nNächste Schritte: Beispiel im Styleguide ergänzen, dann npm run check und npm run build.');
