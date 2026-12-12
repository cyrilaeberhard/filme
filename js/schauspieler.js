// Lieblingsschauspieler liegen in einer eigenen Datei: Eine alte, noch zwischengespeicherte
// Version der Seite schreibt titel.json neu und würde sie dort löschen.

const istGueltig = (person) =>
  Number.isInteger(person?.id) && person.id > 0 && typeof person.name === 'string' && person.name.trim() !== '';

function pruefePerson(person) {
  if (!istGueltig(person)) throw new Error('Ungültige Angaben zu einem Schauspieler.');
  return person;
}

export function liesSchauspieler(text) {
  let daten;
  try {
    daten = JSON.parse(text);
  } catch {
    throw new Error('Die Datei daten/schauspieler.json ist kein gültiges JSON.');
  }
  if (!Array.isArray(daten?.schauspieler)) throw new Error('In daten/schauspieler.json fehlt die Liste «schauspieler».');
  return daten.schauspieler.map(pruefePerson);
}

export const schreibeSchauspieler = (liste) => `${JSON.stringify({ schauspieler: liste }, null, 2)}\n`;

export const markiere = ({ id, name }) => {
  const neu = pruefePerson({ id, name });
  return (liste) => (liste.some((p) => p.id === id) ? liste : [...liste, neu]);
};

export const entmarkiere = (id) => (liste) => liste.filter((p) => p.id !== id);
