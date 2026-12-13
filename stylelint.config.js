// Stylelint-Konfiguration: Standardregeln, ergänzt um Tailwind-4-Direktiven
// und die Projektvorgaben (Farben nur in OKLCH, flaches BEM).

export default {
    extends: ['stylelint-config-standard'],
    ignoreFiles: ['web/**', 'vendor/**', 'node_modules/**'],
    rules: {
        // Tailwind-4-Direktiven zulassen
        'at-rule-no-unknown': [
            true,
            { ignoreAtRules: ['theme', 'source', 'utility', 'custom-variant', 'variant', 'reference', 'slot'] },
        ],
        'import-notation': 'string',

        // Farben nur über OKLCH, keine Hex-Werte oder benannten Farben
        'color-no-hex': true,
        'color-named': 'never',
        'function-disallowed-list': ['rgb', 'rgba', 'hsl', 'hsla', 'hwb', 'lab', 'lch'],

        // Flaches BEM: block, block__element, block--modifier
        'selector-class-pattern': [
            '^[a-z][a-z0-9]*(-[a-z0-9]+)*(__[a-z0-9]+(-[a-z0-9]+)*)?(--[a-z0-9]+(-[a-z0-9]+)*)?$|^(is|has)-[a-z0-9-]+$|^sg-[a-z0-9_-]+$',
            { message: 'Klassen in flachem BEM schreiben (block__element--modifier)' },
        ],
        'selector-max-id': 0,
        'no-descending-specificity': null,
        'custom-property-pattern': null,
        'keyframes-name-pattern': null,
        'declaration-empty-line-before': null,

        // Gruppen von @import und @source dürfen durch Leerzeilen getrennt sein
        'at-rule-empty-line-before': [
            'always',
            { except: ['first-nested'], ignore: ['after-comment', 'blockless-after-same-name-blockless'] },
        ],
    },
};
