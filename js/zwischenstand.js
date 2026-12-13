// Der letzte Stand im Browser, damit die Seite beim Öffnen nicht auf GitHub warten muss.
import { liesSammlung, schreibeSammlung } from './sammlung.js?v=20261213181218';
import { liesAbgelehnt, schreibeAbgelehnt } from './abgelehnt.js?v=20261213181218';
import { liesImportiert, schreibeImportiert } from './importiert.js?v=20261213181218';
import { liesSchauspieler, schreibeSchauspieler } from './schauspieler.js?v=20261213181218';

const SCHLUESSEL = 'filme.stand';

export function liesZwischenstand() {
  try {
    const { titel, schauspieler, abgelehnt, importiert } = JSON.parse(localStorage.getItem(SCHLUESSEL));
    return {
      liste: liesSammlung(titel),
      schauspieler: liesSchauspieler(schauspieler),
      abgelehnt: liesAbgelehnt(abgelehnt),
      importiert: liesImportiert(importiert),
    };
  } catch {
    return null; // Fehlt er oder ist er unlesbar, lädt die Seite wie beim ersten Mal.
  }
}

export function merkeZwischenstand({ liste, schauspieler, abgelehnt, importiert }) {
  try {
    localStorage.setItem(SCHLUESSEL, JSON.stringify({
      titel: schreibeSammlung(liste),
      schauspieler: schreibeSchauspieler(schauspieler),
      abgelehnt: schreibeAbgelehnt(abgelehnt),
      importiert: schreibeImportiert(importiert),
    }));
  } catch {
    // Nebensache: Ohne Platz im Browser startet die Seite nur langsamer.
  }
}

export const vergissZwischenstand = () => localStorage.removeItem(SCHLUESSEL);
