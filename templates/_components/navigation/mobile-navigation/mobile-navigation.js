// Mobile Navigation: Offcanvas im nativen Dialog. Schliesst beim Wechsel auf
// die Desktop-Navigation und gibt den Fokus an den Menü-Button zurück.

const DESKTOP_QUERY = '(min-width: 64rem)';

/**
 * @returns {object} Alpine-Komponente
 */
export default function mobileNavigation() {
    return {
        mediaQuery: null,
        onMediaChange: null,

        // Beim Vergrössern auf Desktop-Breite automatisch schliessen
        init() {
            this.mediaQuery = window.matchMedia(DESKTOP_QUERY);
            this.onMediaChange = (event) => {
                if (event.matches) {
                    this.close();
                }
            };
            this.mediaQuery.addEventListener('change', this.onMediaChange);
        },

        destroy() {
            this.mediaQuery?.removeEventListener('change', this.onMediaChange);
            this.close();
        },

        // Der native command-Aufruf folgt nach dem Klick; doppeltes Öffnen vermeiden
        open() {
            if (!this.$refs.dialog.open) {
                this.$refs.dialog.showModal();
            }

            document.documentElement.classList.add('has-open-dialog');
        },

        close() {
            if (this.$refs.dialog?.open) {
                this.$refs.dialog.close();
            }
        },

        closeOnBackdrop(event) {
            if (event.target === this.$refs.dialog) {
                this.close();
            }
        },

        onClose() {
            document.documentElement.classList.remove('has-open-dialog');
            this.$refs.toggle.focus();
        },
    };
}
