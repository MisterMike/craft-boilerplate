// Globaler Theme-Store. Nutzt window.themeController aus templates/_partials/theme-init.twig,
// damit Inline-Skript und Alpine dieselbe Logik teilen.

/**
 * @returns {object} Alpine-Store mit preference, resolved und set()
 */
export default function themeStore() {
    const controller = window.themeController;

    return {
        preference: controller?.get() ?? 'system',
        resolved: controller?.resolve(controller.get()) ?? 'light',

        // Änderungen aus anderen Quellen, etwa dem Systemwechsel, übernehmen
        init() {
            document.documentElement.addEventListener('theme:change', (event) => {
                this.preference = event.detail.preference;
                this.resolved = event.detail.resolved;
            });
        },

        /**
         * @param {'light'|'dark'|'system'} preference
         */
        set(preference) {
            controller?.set(preference);
        },
    };
}
