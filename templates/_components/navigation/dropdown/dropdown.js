// Dropdown: Disclosure-Menü mit Esc, Klick ausserhalb und Fokusverlust.

/**
 * @returns {object} Alpine-Komponente
 */
export default function dropdown() {
    return {
        isOpen: false,

        toggle() {
            this.isOpen = !this.isOpen;
        },

        /**
         * @param {boolean} [returnFocus=false] Fokus auf den Button zurücksetzen
         */
        close(returnFocus = false) {
            if (!this.isOpen) {
                return;
            }

            this.isOpen = false;

            if (returnFocus) {
                this.$refs.toggle.focus();
            }
        },

        // Schliessen, wenn der Fokus das Dropdown verlässt
        onFocusout(event) {
            if (!this.$el.contains(event.relatedTarget)) {
                this.close();
            }
        },
    };
}
