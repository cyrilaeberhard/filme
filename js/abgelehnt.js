// Titel, die der Besitzer nicht mehr vorgeschlagen haben will. Sie liegen in einer eigenen Datei,
// weil eine alte, noch zwischengespeicherte Version der Seite sie in titel.json löschen würde.

const istGueltig = (titel) =>
  /^(movie|tv)-\d+$/.test(titel?.id) && typeof titel.name === 'string' && titel.name.trim() !== '';

function pruefe(titel) {
  if (!istGueltig(titel)) throw new Error('Ungültige Angaben zu einem abgelehnten Titel.');
  return titel;
}

export function liesAbgelehnt(text) {
  let daten;
  try {
    daten = JSON.parse(text);
  } catch {
    throw new Error('Die Datei daten/abgelehnt.json ist kein gültiges JSON.');
  }
  if (!Array.isArray(daten?.abgelehnt)) throw new Error('In daten/abgelehnt.json fehlt die Liste «abgelehnt».');
  return daten.abgelehnt.map(pruefe);
}

export const schreibeAbgelehnt = (liste) => `${JSON.stringify({ abgelehnt: liste }, null, 2)}\n`;

export const lehneAb = ({ id, name }) => {
  const neu = pruefe({ id, name });
  return (liste) => (liste.some((t) => t.id === id) ? liste : [...liste, neu]);
};

export const lasseWiederZu = (id) => (liste) => liste.filter((t) => t.id !== id);
