// Slider: blättert per Scroll-Snap und hält die Positionsanzeige aktuell.

/**
 * @returns {object} Alpine-Komponente
 */
export default function slider() {
    return {
        current: 0,
        total: 0,

        init() {
            this.total = this.slides().length;
        },

        slides() {
            return [...this.$refs.track.children];
        },

        /**
         * Scrollt zum Bild mit dem angegebenen Index.
         *
         * @param {number} index
         */
        go(index) {
            const slide = this.slides()[Math.max(0, Math.min(index, this.total - 1))];
            const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

            this.$refs.track.scrollTo({
                left: slide.offsetLeft - this.$refs.track.offsetLeft,
                behavior: reduceMotion ? 'auto' : 'smooth',
            });
        },

        // Aktuelles Bild aus der Scrollposition ableiten
        updateCurrent() {
            const track = this.$refs.track;
            const slideWidth = track.firstElementChild?.offsetWidth || 1;

            this.current = Math.round(track.scrollLeft / slideWidth);
        },
    };
}
