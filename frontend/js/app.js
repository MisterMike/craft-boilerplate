// Einstiegspunkt der Website: globale Styles, Komponenten-Styles und Alpine.
// Reihenfolge ist wichtig: app.css legt die Cascade Layers fest.

import '../css/app.css';
import './component-styles.js';

import { startAlpine } from './alpine.js';

startAlpine();
