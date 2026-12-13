// Der letzte Stand im Browser, damit die Seite beim Öffnen nicht auf GitHub warten muss.
import { liesSammlung, schreibeSammlung } from './sammlung.js?v=20261213155305';
import { liesSchauspieler, schreibeSchauspieler } from './schauspieler.js?v=20261213155305';

const SCHLUESSEL = 'filme.stand';

export function liesZwischenstand() {
  try {
    const { titel, schauspieler } = JSON.parse(localStorage.getItem(SCHLUESSEL));
    return { liste: liesSammlung(titel), schauspieler: liesSchauspieler(schauspieler) };
  } catch {
    return null; // Fehlt er oder ist er unlesbar, lädt die Seite wie beim ersten Mal.
  }
}

export function merkeZwischenstand({ liste, schauspieler }) {
  try {
    localStorage.setItem(SCHLUESSEL, JSON.stringify({
      titel: schreibeSammlung(liste), schauspieler: schreibeSchauspieler(schauspieler),
    }));
  } catch {
    // Nebensache: Ohne Platz im Browser startet die Seite nur langsamer.
  }
}

export const vergissZwischenstand = () => localStorage.removeItem(SCHLUESSEL);
