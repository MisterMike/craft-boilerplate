// Dialog: öffnet den nativen <dialog> modal und gibt den Fokus beim Schliessen zurück.

/**
 * @returns {object} Alpine-Komponente
 */
export default function dialog() {
    return {
        trigger: null,

        // Öffnen und Auslöser für die Fokusrückgabe merken
        open() {
            this.trigger = document.activeElement;
            this.$refs.dialog.showModal();
        },

        close() {
            this.$refs.dialog.close();
        },

        // Klick auf den Hintergrund schliesst den Dialog
        closeOnBackdrop(event) {
            if (event.target === this.$refs.dialog) {
                this.close();
            }
        },

        restoreFocus() {
            this.trigger?.focus?.();
            this.trigger = null;
        },

        destroy() {
            if (this.$refs.dialog?.open) {
                this.$refs.dialog.close();
            }
        },
    };
}
