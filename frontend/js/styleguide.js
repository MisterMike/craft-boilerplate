// Styleguide (nur Entwicklung): Design Tokens, Kopieren von Codebeispielen und Beispielbilder.
// Separater Einstiegspunkt, damit Demo-Code das Website-Bundle nicht vergrössert.

import '../css/styleguide.css';

import { renderTokens } from './styleguide/tokens.js';

// Beispielbilder in das Manifest aufnehmen, damit craft.vite.asset() sie findet
import.meta.glob('../images/samples/*.jpg', { eager: true, query: '?url', import: 'default' });

// Token-Übersicht aus den tatsächlichen CSS-Variablen aufbauen
renderTokens();

// Codebeispiele (data-copy-target) und Token-Referenzen (data-copy-text) per Klick kopieren
document.addEventListener('click', async (event) => {
    const button = event.target.closest('[data-copy-target], [data-copy-text]');

    if (!button) {
        return;
    }

    const text = button.dataset.copyText ?? document.getElementById(button.dataset.copyTarget).textContent.trim();

    try {
        await navigator.clipboard.writeText(text);
        window.Alpine?.store('notifications').notify(button.dataset.copySuccess, { type: 'success', timeout: 2500 });
    } catch {
        window.Alpine?.store('notifications').notify(button.dataset.copyError, { type: 'danger' });
    }
});
