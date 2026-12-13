// Bindet alle Komponenten-Styles automatisch und in alphabetischer Reihenfolge ein.
// Eigenes Modul, weil Vite eager-Globs an den Modulanfang stellt: So bleibt die
// Layer-Reihenfolge aus app.css im Bundle an erster Stelle.

import.meta.glob('../../templates/_components/*/*/*.css', { eager: true });
