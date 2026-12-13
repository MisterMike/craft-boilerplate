// Tabs: Auswahl und Tastaturbedienung nach dem ARIA-Tabs-Muster.

/**
 * @returns {object} Alpine-Komponente
 */
export default function tabs() {
    return {
        active: 0,

        init() {
            this.$el.classList.add('is-enhanced');
        },

        // $root statt $el: in Event-Handlern verweist $el auf das auslösende Element
        tabElements() {
            return [...this.$root.querySelectorAll('[role="tab"]')];
        },

        /**
         * @param {number} index
         * @param {boolean} [focus=false] Fokus auf den Tab setzen
         */
        select(index, focus = false) {
            const tabElements = this.tabElements();

            this.active = (index + tabElements.length) % tabElements.length;

            if (focus) {
                tabElements[this.active].focus();
            }
        },

        // Pfeiltasten wechseln den Tab, Pos1 und Ende springen an die Ränder
        onKeydown(event) {
            const keys = {
                ArrowRight: this.active + 1,
                ArrowLeft: this.active - 1,
                Home: 0,
                End: this.tabElements().length - 1,
            };

            if (event.key in keys) {
                event.preventDefault();
                this.select(keys[event.key], true);
            }
        },
    };
}
