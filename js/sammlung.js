// Reine Logik der Sammlung: prüfen, ändern, sortieren. Keine Funktion verändert ihre Eingaben.

const DATUM = /^\d{4}-\d{2}-\d{2}$/;
export const KOMMENTAR_MAX = 1000;

const istGueltig = (t) =>
  t !== null &&
  typeof t === 'object' &&
  /^(movie|tv)-\d+$/.test(t.id) &&
  typeof t.name === 'string' && t.name.trim() !== '' &&
  (t.jahr === null || /^\d{4}$/.test(t.jahr)) &&
  (t.poster === null || /^\/[\w.-]+$/.test(t.poster)) &&
  (t.note === null || (Number.isInteger(t.note) && t.note >= 1 && t.note <= 10)) &&
  (t.note === null ? t.gesehen === null : DATUM.test(t.gesehen)) &&
  typeof t.kommentar === 'string' && t.kommentar.length <= KOMMENTAR_MAX &&
  DATUM.test(t.hinzugefuegt);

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
    ? liste.map((t) => (t.id === titel.id ? titel : t))
    : [...liste, titel];

export const bewerte = (titel, { note, gesehen, kommentar }) => {
  const neu = pruefeTitel({ ...titel, note, gesehen, kommentar: kommentar.trim() });
  return (liste) => ersetze(liste, neu);
};

// Ist der Titel schon da (z. B. auf einem anderen Gerät bewertet), bleibt er unverändert.
export const merke = (titel) => {
  const neu = pruefeTitel({ ...titel, note: null, gesehen: null, kommentar: '' });
  return (liste) => (liste.some((t) => t.id === neu.id) ? liste : [...liste, neu]);
};

export const entferne = (id) => (liste) => liste.filter((t) => t.id !== id);

const nachName = (a, b) => a.name.localeCompare(b.name, 'de');
const nachDatum = (a, b) =>
  (b.gesehen ?? b.hinzugefuegt).localeCompare(a.gesehen ?? a.hinzugefuegt) || nachName(a, b);
const nachNote = (a, b) => b.note - a.note || nachDatum(a, b);
const SORTIERUNGEN = { note: nachNote, datum: nachDatum, name: nachName };

export function waehleAus(liste, { ansicht, sortierung, filter }) {
  const gesucht = filter.trim().toLocaleLowerCase('de');
  return liste
    .filter((t) => (ansicht === 'gesehen') === (t.note !== null))
    .filter((t) => t.name.toLocaleLowerCase('de').includes(gesucht))
    .sort(SORTIERUNGEN[sortierung]);
}
