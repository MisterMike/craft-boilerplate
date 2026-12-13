// ESLint-Konfiguration (Flat Config) für Browser- und Node-Skripte.

import js from '@eslint/js';
import globals from 'globals';

export default [
    {
        ignores: ['vendor/**', 'node_modules/**', 'web/**', 'storage/**', 'test-results/**', 'playwright-report/**'],
    },

    js.configs.recommended,

    // Frontend-Code und Alpine-Komponenten laufen im Browser
    {
        files: ['frontend/**/*.js', 'templates/**/*.js'],
        languageOptions: {
            ecmaVersion: 'latest',
            sourceType: 'module',
            globals: globals.browser,
        },
    },

    // Build-, Test- und Hilfsskripte laufen in Node
    {
        files: ['*.js', 'scripts/**/*.js', 'tests/**/*.js'],
        languageOptions: {
            ecmaVersion: 'latest',
            sourceType: 'module',
            globals: { ...globals.node, ...globals.browser },
        },
    },

    // Gemeinsame Regeln
    {
        rules: {
            eqeqeq: ['error', 'always'],
            'no-unused-vars': ['error', { caughtErrors: 'none' }],
            'prefer-const': 'error',
            curly: ['error', 'all'],
        },
    },
];
