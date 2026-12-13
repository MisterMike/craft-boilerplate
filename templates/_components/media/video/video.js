// Video: lädt die Einbettung erst nach ausdrücklichem Klick.

/**
 * @returns {object} Alpine-Komponente
 */
export default function video() {
    return {
        loaded: false,

        load() {
            this.loaded = true;
        },
    };
}
