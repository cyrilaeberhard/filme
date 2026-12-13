// Aus Bildschirmfotos erkannte Titel, die der Besitzer noch bestätigen muss. Eine eigene Datei,
// damit alte, zwischengespeicherte Versionen der Seite sie nicht löschen.
// Ein Fund hat einen Titel, oder bis zu drei, wenn die Erkennung unsicher ist.
const MAX_KANDIDATEN = 3;

const istTitel = (t) =>
  /^(movie|tv)-\d+$/.test(t?.id) && typeof t.name === 'string' && t.name.trim() !== ''
  && (t.jahr === null || /^\d{4}$/.test(t.jahr)) && (t.poster === null || /^\/[\w.-]+$/.test(t.poster));
const istFund = (fund) =>
  /^\d{4}-\d{2}-\d{2}$/.test(fund?.datum) && Array.isArray(fund.kandidaten)
  && fund.kandidaten.length >= 1 && fund.kandidaten.length <= MAX_KANDIDATEN && fund.kandidaten.every(istTitel);

function pruefe(fund) {
  if (!istFund(fund)) throw new Error('Ungültige Angaben zu einem importierten Titel.');
  return fund;
}

export function liesImportiert(text) {
  let daten;
  try {
    daten = JSON.parse(text);
  } catch {
    throw new Error('Die Datei daten/importiert.json ist kein gültiges JSON.');
  }
  if (!Array.isArray(daten?.importiert)) throw new Error('In daten/importiert.json fehlt die Liste «importiert».');
  return daten.importiert.map(pruefe);
}

export const schreibeImportiert = (liste) => `${JSON.stringify({ importiert: liste }, null, 2)}\n`;

export const kennungVon = (fund) => fund.kandidaten[0].id;

// Aus den Titeln von TMDB nur das, was die Karte zeigt. Den Rest holt erst die Merkliste.
export const alsFund = (kandidaten, datum) =>
  pruefe({ datum, kandidaten: kandidaten.map(({ id, name, jahr, poster }) => ({ id, name, jahr, poster })) });

export const nimmAuf = (funde) => (liste) =>
  [...liste, ...funde.filter((neu) => !liste.some((fund) => kennungVon(fund) === kennungVon(neu)))];

export const verwirf = (kennungen) => (liste) => liste.filter((fund) => !kennungen.includes(kennungVon(fund)));

// Als vollständiger Titel, so wie ihn Karte, Detail und Merkliste brauchen.
export const mitTiteln = (fund) => ({
  ...fund,
  kandidaten: fund.kandidaten.map((t) => ({ ...t, note: null, gesehen: null, kommentar: '', hinzugefuegt: fund.datum })),
});

// Was schon gemerkt oder bewertet ist, braucht keine Bestätigung mehr.
export const nochOffen = (funde, sammlung) =>
  funde.filter((fund) => !fund.kandidaten.some((t) => sammlung.some((eigener) => eigener.id === t.id)));
