// Optionaler CSRF-Adapter für Craft. Das Token wird zur Laufzeit geholt,
// damit gecachtes HTML (etwa mit Blitz) keine sitzungsabhängigen Daten enthält.

import { http } from './http.js';

let tokenPromise = null;

/**
 * Lädt Name und Wert des CSRF-Tokens einmal pro Seitenaufruf.
 *
 * @returns {Promise<{name: string, value: string}>}
 */
export function getCsrfToken() {
    tokenPromise ??= http
        .get('/actions/users/session-info')
        .then((info) => ({ name: info.csrfTokenName, value: info.csrfTokenValue }))
        .catch((error) => {
            tokenPromise = null;
            throw error;
        });

    return tokenPromise;
}

/**
 * Adapter für request({ prepare }): setzt den Header X-CSRF-Token.
 *
 * @param {Headers} headers
 */
export async function withCsrf(headers) {
    const token = await getCsrfToken();

    headers.set('X-CSRF-Token', token.value);
}
