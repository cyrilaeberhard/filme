// «Schon gesehen?»: welche Titel an die Reihe kommen und was mit den Antworten geschieht.
// Antworten bleiben auf diesem Gerät, bis sie gespeichert sind. «Nicht gesehen» und der Netflix-Verlauf
// verlassen es nie.
import { bewerteSchnell, merke, pruefeTitel, stelleWiederHer } from './sammlung.js?v=20261213182343';

const SPEICHER = 'filme.rueckblick';
const FELDER = ['antworten', 'ungesehen', 'verlauf'];
export const NICHT_GESEHEN = 'nein';
export const MERKEN = 'merken';

export function liesRueckblick() {
  let daten = {};
  try {
    daten = JSON.parse(localStorage.getItem(SPEICHER)) ?? {};
  } catch {
    // Unlesbar: neu anfangen.
  }
  return Object.fromEntries(FELDER.map((feld) => [feld, Array.isArray(daten[feld]) ? daten[feld] : []]));
}
export const merkeRueckblick = (aenderung) =>
  localStorage.setItem(SPEICHER, JSON.stringify({ ...liesRueckblick(), ...aenderung }));

const istGueltig = (titel) => {
  try {
    return Boolean(pruefeTitel(titel));
  } catch {
    return false;
  }
};

// Je bekannter, desto eher gesehen. Teile einer Reihe und Filme mit Lieblingsschauspielern rücken vor.
// holeSeite(n): die bekanntesten Titel, seitenweise. Geholt wird erst, wenn sie an der Reihe sind.
export function erstelleStapel({ holeSeite }) {
  let stapel = new Map();
  let seite = 0;
  let untergrenze = Infinity;

  function nimmAuf(treffer, faktor = 1, grund = '') {
    const neue = treffer.filter(({ titel }) => titel.poster && istGueltig(titel))
      .map(({ titel, stimmen }) => [titel.id, { titel, grund, gewicht: stimmen * faktor }])
      .filter(([id, neu]) => !(stapel.get(id)?.gewicht >= neu.gewicht));
    stapel = new Map([...stapel, ...neue]);
  }

  // Die nächsten zwei, damit das Poster des zweiten schon laden kann.
  async function naechste(istErledigt) {
    const offene = [...stapel.values()].filter(({ titel }) => !istErledigt(titel)).sort((a, b) => b.gewicht - a.gewicht);
    if (offene[0]?.gewicht >= untergrenze || untergrenze === 0) return offene.slice(0, 2);
    const treffer = await holeSeite(seite + 1);
    seite += 1;
    untergrenze = treffer.length ? Math.min(...treffer.map((t) => t.stimmen)) : 0;
    nimmAuf(treffer);
    return naechste(istErledigt);
  }

  return { nimmAuf, naechste };
}

// Macht aus den Antworten eine einzige Änderung. Was schon eine Note hat, bleibt.
export const ausAntworten = (antworten) => (liste) =>
  antworten.reduce((stand, { titel, antwort, gesehen }) => {
    if (stand.some((t) => t.id === titel.id && t.note !== null)) return stand;
    return antwort === MERKEN ? merke(titel)(stand) : bewerteSchnell(titel, antwort, gesehen)(stand);
  }, liste);

export const nimmZurueck = (antworten, vorher) => (liste) =>
  antworten.reduce((stand, { titel }) => stelleWiederHer(titel.id, vorher.find((t) => t.id === titel.id))(stand), liste);
