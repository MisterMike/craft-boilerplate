// Styleguide: liest die Design Tokens zur Laufzeit aus den Stylesheets (:root) und
// zeigt sie mit aufgelöstem Wert an. So bleibt die Übersicht ohne zweite, manuell
// gepflegte Liste aktuell, auch nach Änderungen in theme.css.

const STATUS_COLORS = ['--success', '--warning', '--danger', '--info'];

// Zuordnung der Tokens zu Darstellungsgruppen; die Reihenfolge entscheidet
const GROUPS = [
    { id: 'semantic', kind: 'color', match: (name) => name.startsWith('--color-') },
    { id: 'status', kind: 'color', match: (name) => STATUS_COLORS.includes(name) },
    { id: 'neutral', kind: 'color', match: (name) => /^--(white|black|grey)/.test(name) },
    { id: 'brand', kind: 'color', match: () => true },
    { id: 'fonts', kind: 'font', match: (name) => /^--font-(?!weight)/.test(name) },
    { id: 'headings', kind: 'heading', match: (name) => /^--text-h[1-6]$/.test(name) },
    { id: 'text', kind: 'text', match: (name) => /^--text-/.test(name) },
    { id: 'layout', kind: 'length', match: (name) => /^--(wrapper|content)-/.test(name) },
    { id: 'sections', kind: 'length', match: (name) => name.startsWith('--section-') },
    { id: 'gaps', kind: 'length', match: (name) => name.startsWith('--gap-') },
    { id: 'radii', kind: 'radius', match: (name) => name.startsWith('--radius-') },
    { id: 'shadows', kind: 'shadow', match: (name) => name.startsWith('--shadow-') },
];

/**
 * Sammelt die Namen aller Custom Properties, die auf :root definiert sind,
 * einschliesslich der Tailwind-Ausgabe im Layer theme. Im Dev-Modus verschachtelt
 * Tailwind @supports-Fallbacks in :root; die Deklarationen danach stehen dann in
 * selektorlosen Blöcken (CSSNestedDeclarations), die ebenfalls zu :root gehören.
 *
 * @returns {string[]}
 */
function rootCustomProperties() {
    const names = new Set();

    const collect = (style) => {
        [...style].filter((property) => property.startsWith('--')).forEach((property) => names.add(property));
    };

    const visit = (rules, insideRoot = false) => {
        for (const rule of rules) {
            const isRoot = Boolean(rule.selectorText) && /(^|,)\s*:root\s*(,|$)/.test(rule.selectorText);
            const isNestedDeclarations = insideRoot && !rule.selectorText && rule.style && !rule.cssRules;

            if (isRoot || isNestedDeclarations) {
                collect(rule.style);
            }

            // Verschachtelte Regeln in :root (nicht in @supports-Fallbacks) zählen mit
            if (rule.cssRules) {
                const isSupports = rule instanceof CSSSupportsRule;
                visit(rule.cssRules, isRoot || (insideRoot && !isSupports));
            }
        }
    };

    for (const sheet of document.styleSheets) {
        try {
            visit(sheet.cssRules);
        } catch {
            // Fremde Stylesheets ohne CORS-Freigabe sind nicht lesbar
        }
    }

    return [...names];
}

/**
 * Löst einen Token über ein unsichtbares Element auf, damit light-dark(),
 * clamp() und color-mix() im aktuellen Theme und Viewport berechnet werden.
 *
 * @param {HTMLElement} probe
 * @param {string} property CSS-Eigenschaft, z. B. backgroundColor
 * @param {string} name Token-Name
 * @returns {string}
 */
function resolve(probe, property, name) {
    probe.style[property] = `var(${name})`;
    const value = getComputedStyle(probe)[property];

    probe.style[property] = '';

    return value;
}

/**
 * Prüft, ob der Wert eines Tokens eine Farbe ist.
 *
 * @param {string} name
 * @returns {boolean}
 */
function isColor(name) {
    const raw = getComputedStyle(document.documentElement).getPropertyValue(name).trim();

    return raw !== '' && CSS.supports('color', raw);
}

/**
 * Erzeugt ein Element mit Klasse und optionalem Text.
 *
 * @param {string} tag
 * @param {string} className
 * @param {string} [text]
 * @returns {HTMLElement}
 */
function element(tag, className, text) {
    const node = document.createElement(tag);

    node.className = className;

    if (text !== undefined) {
        node.textContent = text;
    }

    return node;
}

/**
 * Baut den Eintrag für einen Token: Vorschau, Name, Wert und Kopier-Button.
 *
 * @param {string} name
 * @param {string} kind
 * @param {HTMLElement} container Liste mit Übersetzungen in data-Attributen
 * @returns {HTMLElement}
 */
function tokenItem(name, kind, container) {
    const item = element('li', `sg-token sg-token--${kind}`);
    const preview = element(
        kind === 'heading' || kind === 'text' || kind === 'font' ? 'p' : 'span',
        'sg-token__preview',
    );
    const label = element('code', 'sg-token__name', name);
    const value = element('span', 'sg-token__value');
    const copy = element('button', 'sg-token__copy', `var(${name})`);

    // Vorschau je nach Art des Tokens
    const previewStyles = {
        color: { background: `var(${name})` },
        font: { fontFamily: `var(${name})` },
        heading: { fontSize: `var(${name})` },
        text: { fontSize: `var(${name})` },
        length: { inlineSize: `var(${name})` },
        radius: { borderRadius: `var(${name})` },
        shadow: { boxShadow: `var(${name})` },
    };

    Object.assign(preview.style, previewStyles[kind]);

    if (kind === 'heading') {
        preview.textContent = `Überschrift ${name.slice(-2).toUpperCase()}`;
    } else if (kind === 'text' || kind === 'font') {
        preview.textContent = 'Franz jagt im komplett verwahrlosten Taxi quer durch Bern.';
    }

    copy.type = 'button';
    copy.dataset.copyText = `var(${name})`;
    copy.dataset.copySuccess = container.dataset.copySuccess;
    copy.dataset.copyError = container.dataset.copyError;
    copy.setAttribute('aria-label', `${container.dataset.copyLabel}: var(${name})`);

    value.dataset.tokenValue = name;
    item.dataset.kind = kind;
    item.append(preview, label, value, copy);

    return item;
}

/**
 * Aktualisiert die angezeigten Werte, z. B. nach Theme-Wechsel oder Grössenänderung.
 *
 * @param {HTMLElement} probe
 */
function updateValues(probe) {
    const properties = {
        color: 'backgroundColor',
        font: 'fontFamily',
        heading: 'fontSize',
        text: 'fontSize',
        length: 'inlineSize',
        radius: 'borderTopLeftRadius',
        shadow: 'boxShadow',
    };

    document.querySelectorAll('[data-token-value]').forEach((node) => {
        const kind = node.closest('[data-kind]').dataset.kind;

        node.textContent = resolve(probe, properties[kind], node.dataset.tokenValue);
    });
}

/**
 * Füllt alle Listen mit data-token-list und hält die Werte aktuell.
 */
export function renderTokens() {
    const lists = new Map(
        [...document.querySelectorAll('[data-token-list]')].map((list) => [list.dataset.tokenList, list]),
    );

    if (lists.size === 0) {
        return;
    }

    // Tokens den Gruppen zuordnen
    for (const name of rootCustomProperties()) {
        const group = GROUPS.find(({ kind, match }) => match(name) && (kind === 'color') === isColor(name));
        const list = group && lists.get(group.id);

        if (list) {
            list.append(tokenItem(name, group.kind, list));
        }
    }

    // Unsichtbares Element zum Auflösen; erbt Theme und Schriftgrösse der Seite
    const probe = element('span', 'sg-token-probe');

    probe.setAttribute('aria-hidden', 'true');
    document.body.append(probe);
    updateValues(probe);

    // Theme-Wechsel (data-theme, Systemeinstellung) und Viewport-Änderungen
    const refresh = () => requestAnimationFrame(() => updateValues(probe));

    new MutationObserver(refresh).observe(document.documentElement, { attributeFilter: ['data-theme'] });
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', refresh);
    window.addEventListener('resize', refresh, { passive: true });
}
