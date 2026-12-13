// Alpine-Initialisierung: Stores und Komponenten registrieren, danach einmalig starten.

import Alpine from 'alpinejs';

import notificationsStore from './stores/notifications.js';
import themeStore from './stores/theme.js';
import { collectComponents } from './utils/component-registry.js';

// Alle Komponenten-Module mit Factory als Default-Export, ohne manuelle Importliste
const componentModules = import.meta.glob('../../templates/_components/*/*/*.js', {
    eager: true,
    import: 'default',
});

/**
 * Registriert Stores und Komponenten und startet Alpine genau einmal.
 */
export function startAlpine() {
    if (window.Alpine) {
        return;
    }

    // Globaler Zustand
    Alpine.store('theme', themeStore());
    Alpine.store('notifications', notificationsStore());

    // Lokaler Zustand pro Komponente
    for (const [name, factory] of collectComponents(componentModules)) {
        Alpine.data(name, factory);
    }

    window.Alpine = Alpine;
    Alpine.start();
}
