// Tooltip: Anzeige erfolgt per CSS; das Skript ergänzt das Schliessen mit Esc.

/**
 * @returns {object} Alpine-Komponente
 */
export default function tooltip() {
    return {
        dismissed: false,

        // Esc blendet aus, bis Maus oder Fokus den Tooltip verlassen
        dismiss() {
            this.dismissed = true;
        },

        reset() {
            this.dismissed = false;
        },
    };
}
