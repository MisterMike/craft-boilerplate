// Galerie: Grossansicht im nativen Dialog mit Pfeiltasten und Fokusrückgabe.

/**
 * @returns {object} Alpine-Komponente
 */
export default function gallery() {
    return {
        current: 0,
        total: 0,
        trigger: null,

        init() {
            this.total = this.$el.querySelectorAll('[data-gallery-item]').length;
        },

        /**
         * @param {number} index
         */
        open(index) {
            this.trigger = document.activeElement;
            this.current = index;
            this.$refs.dialog.showModal();
        },

        close() {
            this.$refs.dialog.close();
        },

        next() {
            this.current = (this.current + 1) % this.total;
        },

        previous() {
            this.current = (this.current - 1 + this.total) % this.total;
        },

        // Pfeiltasten nur bei geöffneter Grossansicht auswerten
        onKeydown(event) {
            if (!this.$refs.dialog.open) {
                return;
            }

            if (event.key === 'ArrowRight') {
                this.next();
            } else if (event.key === 'ArrowLeft') {
                this.previous();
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
