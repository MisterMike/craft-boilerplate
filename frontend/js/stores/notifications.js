// Globaler Store für Toast-Benachrichtigungen mit automatischem Ausblenden.

const DEFAULT_TIMEOUT = 6000;

/**
 * @returns {object} Alpine-Store mit items, notify() und dismiss()
 */
export default function notificationsStore() {
    const timers = new Map();
    let nextId = 1;

    return {
        items: [],

        /**
         * Zeigt eine Benachrichtigung an.
         *
         * @param {string} message
         * @param {{type?: 'info'|'success'|'warning'|'danger', timeout?: number}} [options]
         * @returns {number} ID der Benachrichtigung
         */
        notify(message, { type = 'info', timeout = DEFAULT_TIMEOUT } = {}) {
            const id = nextId++;

            this.items.push({ id, message, type });

            if (timeout > 0) {
                timers.set(
                    id,
                    window.setTimeout(() => this.dismiss(id), timeout),
                );
            }

            return id;
        },

        /**
         * @param {number} id
         */
        dismiss(id) {
            window.clearTimeout(timers.get(id));
            timers.delete(id);
            this.items = this.items.filter((item) => item.id !== id);
        },
    };
}
