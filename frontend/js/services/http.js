// Schlanker Fetch-Service: JSON, Query-Parameter, Abbruch, Timeout und Fehlerobjekte.

const DEFAULT_TIMEOUT = 10000;

/**
 * Fehler einer HTTP-Anfrage mit Status und gelesenem Antwortinhalt.
 */
export class HttpError extends Error {
    /**
     * @param {string} message
     * @param {{status?: number, data?: unknown, cause?: unknown}} [details]
     */
    constructor(message, { status = 0, data = null, cause } = {}) {
        super(message, { cause });
        this.name = 'HttpError';
        this.status = status;
        this.data = data;
    }
}

/**
 * Hängt Query-Parameter an eine URL; leere Werte werden ausgelassen.
 *
 * @param {string} url
 * @param {Record<string, unknown>} [query]
 * @returns {string}
 */
export function buildUrl(url, query = {}) {
    const target = new URL(url, window.location.origin);

    for (const [key, value] of Object.entries(query)) {
        if (value !== undefined && value !== null && value !== '') {
            target.searchParams.set(key, String(value));
        }
    }

    return target.origin === window.location.origin ? `${target.pathname}${target.search}` : target.href;
}

async function readBody(response) {
    const type = response.headers.get('content-type') ?? '';

    if (response.status === 204) {
        return null;
    }

    return type.includes('application/json') ? response.json() : response.text();
}

/**
 * Führt eine Anfrage aus und liefert den gelesenen Inhalt.
 *
 * @param {string} url
 * @param {object} [options]
 * @param {string} [options.method='GET']
 * @param {Record<string, unknown>} [options.query] Query-Parameter
 * @param {unknown} [options.body] Objekt wird als JSON gesendet, FormData unverändert
 * @param {Record<string, string>} [options.headers]
 * @param {AbortSignal} [options.signal] Externer Abbruch
 * @param {number} [options.timeout=10000] Millisekunden, 0 deaktiviert
 * @param {(headers: Headers) => Promise<void>} [options.prepare] Adapter, etwa für CSRF
 * @returns {Promise<unknown>}
 */
export async function request(url, options = {}) {
    const { method = 'GET', query, body, headers = {}, signal, timeout = DEFAULT_TIMEOUT, prepare } = options;
    const requestHeaders = new Headers({ Accept: 'application/json', ...headers });
    const signals = [signal, timeout > 0 ? AbortSignal.timeout(timeout) : null].filter(Boolean);
    let payload = body;

    // Objekte als JSON senden, FormData und Strings unverändert
    if (body !== undefined && !(body instanceof FormData) && typeof body !== 'string') {
        payload = JSON.stringify(body);
        requestHeaders.set('Content-Type', 'application/json');
    }

    await prepare?.(requestHeaders);

    let response;

    try {
        response = await fetch(buildUrl(url, query), {
            method,
            headers: requestHeaders,
            body: payload,
            credentials: 'same-origin',
            signal: signals.length > 0 ? AbortSignal.any(signals) : undefined,
        });
    } catch (error) {
        const reason = error.name === 'TimeoutError' ? 'Zeitüberschreitung' : 'Netzwerkfehler';

        if (error.name === 'AbortError') {
            throw error;
        }

        throw new HttpError(reason, { cause: error });
    }

    const data = await readBody(response).catch(() => null);

    if (!response.ok) {
        throw new HttpError(data?.message ?? response.statusText, { status: response.status, data });
    }

    return data;
}

// Kurzformen für häufige Methoden
export const http = {
    get: (url, options) => request(url, { ...options, method: 'GET' }),
    post: (url, body, options) => request(url, { ...options, method: 'POST', body }),
    put: (url, body, options) => request(url, { ...options, method: 'PUT', body }),
    delete: (url, options) => request(url, { ...options, method: 'DELETE' }),
};
