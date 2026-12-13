// Formatierung mit Intl in der Sprache des Dokuments (z. B. de-CH).

const locale = () => document.documentElement.lang || 'de-CH';

/**
 * @param {Date|string|number} value
 * @param {Intl.DateTimeFormatOptions} [options]
 * @returns {string}
 */
export function formatDate(value, options = { dateStyle: 'medium' }) {
    return new Intl.DateTimeFormat(locale(), options).format(new Date(value));
}

/**
 * @param {number} value
 * @param {Intl.NumberFormatOptions} [options]
 * @returns {string}
 */
export function formatNumber(value, options = {}) {
    return new Intl.NumberFormat(locale(), options).format(value);
}
