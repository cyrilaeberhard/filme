// Reine Logik der Sammlung: prüfen, ändern, sortieren. Keine Funktion verändert ihre Eingaben.

import { hatGenre } from './genres.js?v=20261214125755';
import { STUFEN } from './reihenfolge.js?v=20261214125755';
import { glaette } from './schnelleingabe.js?v=20261214125755';

const DATUM = /^\d{4}-\d{2}-\d{2}$/;
export const KOMMENTAR_MAX = 1000;

const istNote = (n) => Number.isInteger(n) && n >= 1 && n <= 10;

// Freiwillige Einordnung eines bewerteten Titels, je von 1 (gar nicht) bis 5 (sehr). Sie verändert die Note nicht.
export const SKALEN = { brutal: 'Brutal', romance: 'Romance', comedy: 'Comedy' };
export const SKALA_MAX = 5;
const sindSkalenGueltig = (skalen) =>
  skalen === undefined ||
  (skalen !== null && typeof skalen === 'object' && Object.entries(skalen).every(([name, wert]) =>
    Object.hasOwn(SKALEN, name) && Number.isInteger(wert) && wert >= 1 && wert <= SKALA_MAX));

// Freiwillige Felder: Ältere Titel haben weder Trailer noch Staffelnoten.
const sindStaffelnGueltig = (t) =>
  t.staffeln === undefined ||
  (t.id.startsWith('tv-') && Array.isArray(t.staffeln) &&
    t.staffeln.every((s) => Number.isInteger(s?.nummer) && s.nummer >= 1 && istNote(s.note)) &&
    new Set(t.staffeln.map((s) => s.nummer)).size === t.staffeln.length);
const istTrailerGueltig = (trailer) =>
  trailer === undefined || trailer === null || /^[\w-]{11}$/.test(trailer);

// Länge in Minuten und Genre-Nummern von TMDB, für Filter und Empfehlungen.
const istLaengeGueltig = (laenge) => laenge === undefined || (Number.isInteger(laenge) && laenge > 0);
const sindGenresGueltig = (genres) =>
  genres === undefined || (Array.isArray(genres) && genres.every(Number.isInteger));

// Platz auf der Merkliste, siehe reihenfolge.js. Rang unter Titeln mit gleicher Note, siehe rangfolge.js.
const istEinordnungGueltig = (t) =>
  (t.rang === undefined || (Number.isInteger(t.rang) && t.rang > 0)) &&
  (t.stufe === undefined || Object.hasOwn(STUFEN, t.stufe)) && (t.vorrang === undefined || Number.isInteger(t.vorrang));

const istGueltig = (t) =>
  t !== null &&
  typeof t === 'object' &&
  /^(movie|tv)-\d+$/.test(t.id) &&
  typeof t.name === 'string' && t.name.trim() !== '' &&
  (t.jahr === null || /^\d{4}$/.test(t.jahr)) &&
  (t.poster === null || /^\/[\w.-]+$/.test(t.poster)) &&
  (t.note === null || istNote(t.note)) &&
  // Bei lange zurückliegenden Titeln weiss man das Datum oft nicht mehr.
  (t.gesehen === null || (t.note !== null && DATUM.test(t.gesehen))) &&
  typeof t.kommentar === 'string' && t.kommentar.length <= KOMMENTAR_MAX &&
  DATUM.test(t.hinzugefuegt) &&
  istTrailerGueltig(t.trailer) &&
  istLaengeGueltig(t.laenge) &&
  sindGenresGueltig(t.genres) &&
  sindSkalenGueltig(t.skalen) &&
  istEinordnungGueltig(t) &&
  sindStaffelnGueltig(t);

export function pruefeTitel(titel) {
  if (!istGueltig(titel)) throw new Error(`Ungültige Angaben für «${titel?.name ?? 'unbekannt'}».`);
  return titel;
}

export function liesSammlung(text) {
  let daten;
  try {
    daten = JSON.parse(text);
  } catch {
    throw new Error('Die Datei daten/titel.json ist kein gültiges JSON.');
  }
  if (!Array.isArray(daten?.titel)) throw new Error('In daten/titel.json fehlt die Liste «titel».');
  return daten.titel.map(pruefeTitel);
}

export const schreibeSammlung = (liste) => `${JSON.stringify({ titel: liste }, null, 2)}\n`;

export const istSerie = (titel) => titel.id.startsWith('tv-');

const ersetze = (liste, titel) =>
  liste.some((t) => t.id === titel.id)
    ? liste.map((t) => (t.id === titel.id ? { ...t, ...titel } : t))
    : [...liste, titel];

export const bewerte = (titel, { note, gesehen, kommentar, staffeln = [], skalen = {} }) => {
  const neu = pruefeTitel({
    ...titel,
    note,
    gesehen,
    kommentar: kommentar.trim(),
    stufe: undefined,
    vorrang: undefined,
    staffeln: staffeln.length ? staffeln : undefined,
    skalen: Object.keys(skalen).length ? skalen : undefined,
  });
  // Der Rang gilt nur unter Titeln mit derselben Note.
  return (liste) => {
    const vorhanden = liste.find((t) => t.id === neu.id);
    return ersetze(liste, { ...neu, rang: vorhanden?.note === note ? vorhanden.rang : undefined });
  };
};

// Nur die Note, mit einem Tipp. Kommentar, Skalen und Staffelnoten des neusten Stands bleiben.
export const bewerteSchnell = (titel, note, gesehen) => (liste) => {
  const vorhanden = liste.find((t) => t.id === titel.id);
  const { kommentar = '', staffeln, skalen } = vorhanden ?? {};
  return bewerte({ ...titel, ...vorhanden }, { note, gesehen, kommentar, staffeln, skalen })(liste);
};

// Macht eine Änderung rückgängig. Ohne vorher war der Titel noch nicht in der Sammlung.
export const stelleWiederHer = (id, vorher) => (liste) => {
  if (!vorher) return entferne(id)(liste);
  return liste.some((t) => t.id === id) ? liste.map((t) => (t.id === id ? vorher : t)) : [...liste, vorher];
};

// Ist der Titel schon da (z. B. auf einem anderen Gerät bewertet), bleibt er unverändert.
export const merke = (titel) => {
  const neu = pruefeTitel({ ...titel, note: null, gesehen: null, kommentar: '' });
  return (liste) => (liste.some((t) => t.id === neu.id) ? liste : [...liste, neu]);
};

// angaben: { [id]: { trailer, laenge, genres } }. Füllt nur Lücken, Vorhandenes bleibt.
export const ergaenze = (angaben) => (liste) =>
  liste.map((t) => {
    const neue = Object.entries(angaben[t.id] ?? {}).filter(([feld, wert]) => t[feld] === undefined && wert !== undefined);
    return neue.length ? pruefeTitel({ ...t, ...Object.fromEntries(neue) }) : t;
  });

export const entferne = (id) => (liste) => liste.filter((t) => t.id !== id);

const nachName = (a, b) => a.name.localeCompare(b.name, 'de');
const nachDatum = (a, b) =>
  (b.gesehen ?? b.hinzugefuegt).localeCompare(a.gesehen ?? a.hinzugefuegt) || nachName(a, b);
export const nachNote = (a, b) => b.note - a.note || (b.rang ?? 0) - (a.rang ?? 0) || nachDatum(a, b);
// Titel ohne Angabe kommen zuletzt.
const nachSkala = (name) => (a, b) => (b.skalen?.[name] ?? 0) - (a.skalen?.[name] ?? 0) || nachNote(a, b);
const SORTIERUNGEN = {
  note: nachNote, datum: nachDatum, name: nachName,
  ...Object.fromEntries(Object.keys(SKALEN).map((name) => [name, nachSkala(name)])),
};
// Gemerktes hat weder Note noch Skalen.
export const brauchtBewertung = (sortierung) => sortierung === 'note' || Object.hasOwn(SKALEN, sortierung);

// Zufällige Reihenfolge, in der Titel mit mehr Gewicht eher vorne stehen: Doppeltes Gewicht heisst doppelte Chance.
// Der zuletzt gezeigte Titel kommt ans Ende, damit er nicht zweimal nacheinander erscheint.
export const mische = (liste, { zuletzt, gewicht = () => 1, zufall = Math.random } = {}) =>
  liste
    .map((titel) => ({ titel, rang: titel.id === zuletzt ? Infinity : -Math.log(1 - zufall()) / gewicht(titel) }))
    .sort((a, b) => a.rang - b.rang)
    .map(({ titel }) => titel);

const LAENGEN = {
  90: (minuten) => minuten <= 90,
  120: (minuten) => minuten <= 120,
  lang: (minuten) => minuten > 120,
};

// «spider man» und «spiderman» finden beide «Spider-Man».
const suchformen = (text) => [glaette(text), glaette(text.replace(/[-'’·]/g, ''))];
const passtZurSuche = (filter) => {
  const gesucht = suchformen(filter);
  return ({ name }) => suchformen(name).some((form, i) => form.includes(gesucht[i]));
};

export function waehleAus(liste, { typ, ansicht, sortierung, filter, laenge = '', genre = '', note = '' }) {
  return liste
    .filter((t) => istSerie(t) === (typ === 'serie'))
    .filter((t) => (ansicht === 'gesehen') === (t.note !== null))
    .filter(passtZurSuche(filter))
    .filter((t) => !laenge || (t.laenge !== undefined && LAENGEN[laenge](t.laenge)))
    .filter((t) => hatGenre(t, genre))
    .filter((t) => !note || t.note === note)
    .sort(SORTIERUNGEN[sortierung]);
}
