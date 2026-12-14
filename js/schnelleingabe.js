// Versteht Eingaben wie «breaking ban 8» und findet den gemeinten Titel trotz Tippfehlern.

// Ab dieser Ähnlichkeit (1 = gleich) wird ohne Nachfrage bewertet.
const SICHER = 0.8;
const AUSWAHL_MAX = 3;
const BEGRIFF_MIN = 3;
// Bekannte Titel bekommen einen kleinen Vorsprung, damit kein unbekannter mit fast gleichem Namen gewinnt.
const VORSPRUNG_MAX = 0.15;
const STIMMEN_VIELE = 10000;
const STIMMEN_BEKANNT = 500;

// Die Note steht am Schluss: «Titel 8», «Titel, 8» oder «Titel 8/10».
export function liesEingabe(text) {
  const [, name, note] = text.trim().match(/^(.*\S)[\s,:]+(10|[1-9])(?:\s*\/\s*10)?$/) ?? [];
  return name ? { name: name.replace(/[\s,:]+$/, ''), note: Number(note) } : null;
}

// Ohne Akzente, Satzzeichen und Grossschreibung, damit «mission impossible» auch «Mission: Impossible» findet.
export const glaette = (text) =>
  text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/ß/g, 'ss')
    .replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

const vereinfache = (text) =>
  glaette(text)
    .replace(/^(the|an?|der|die|das|eine?) (?=.)/, '');

// Wie viele Buchstaben muss man ändern, einfügen, löschen oder mit dem Nachbarn vertauschen?
function abstand(a, b) {
  const start = Array.from({ length: b.length + 1 }, (_, j) => j);
  const naechste = ([vorletzte, letzte], zeichen, i) => {
    const zeile = letzte.reduce((neu, oben, j) => {
      if (j === 0) return [i + 1];
      const vertauscht = i > 0 && j > 1 && zeichen === b[j - 2] && a[i - 1] === b[j - 1];
      const kosten = [oben + 1, neu[j - 1] + 1, letzte[j - 1] + Number(zeichen !== b[j - 1])];
      return [...neu, Math.min(...kosten, vertauscht ? vorletzte[j - 2] + 1 : Infinity)];
    }, []);
    return [letzte, zeile];
  };
  return a.split('').reduce(naechste, [[], start])[1].at(-1);
}

const zahlenIn = (text) => (text.match(/\d+/g) ?? []).join(' ');

// Andere Zahlen heissen anderer Teil: «Toy Story 5» ist kein Tippfehler von «Toy Story 4».
function aehnlichkeit(gesucht, name) {
  const [a, b] = [vereinfache(gesucht), vereinfache(name)];
  if (!a || !b || zahlenIn(a) !== zahlenIn(b)) return 0;
  return 1 - abstand(a, b) / Math.max(a.length, b.length);
}

// Auch «Dune 1984» soll gehen, darum zählt jeder Name zusätzlich mit Jahr.
export const naehe = (gesucht, { titel, namen }) =>
  Math.max(...namen.flatMap((name) => [name, `${name} ${titel.jahr ?? ''}`]).map((name) => aehnlichkeit(gesucht, name)));

export const vorsprung = ({ stimmen }) =>
  VORSPRUNG_MAX * Math.min(1, Math.log10(1 + stimmen) / Math.log10(STIMMEN_VIELE));

const ohneDoppelte = (kandidaten) => [...new Map(kandidaten.map((k) => [k.titel.id, k])).values()];

// kandidaten: [{ titel, namen, stimmen }]. Liefert den sicheren Treffer oder null.
export function waehleSicheren(gesucht, kandidaten) {
  const [bester] = kandidaten
    .map((kandidat) => ({ kandidat, wert: naehe(gesucht, kandidat) }))
    .filter(({ wert }) => wert >= SICHER)
    .sort((a, b) => b.wert + vorsprung(b.kandidat) - a.wert - vorsprung(a.kandidat));
  return bester?.kandidat.titel ?? null;
}

// TMDB verzeiht keine Tippfehler, findet aber Wortanfänge. Gekürzte Begriffe schneiden den Fehler meistens weg.
export function kuerzereBegriffe(name) {
  const worte = name.split(/\s+/);
  const anfaenge = [name.length - 1, name.length - 3, Math.ceil(name.length / 2)].map((laenge) => name.slice(0, Math.max(0, laenge)).trim());
  const begriffe = [...anfaenge, worte.slice(0, -1).join(' '), worte.slice(1).join(' ')];
  return [...new Set(begriffe)].filter((b) => b.length >= BEGRIFF_MIN && b !== name);
}

// suche(begriff) liefert Kandidaten von TMDB. Ergebnis: { titel } oder, wenn unklar, { auswahl }.
export async function findeTitel(name, liste, suche) {
  // Was schon in der Sammlung steht, ist am wahrscheinlichsten gemeint.
  const eigene = liste.map((titel) => ({ titel, namen: [titel.name], stimmen: STIMMEN_VIELE }));
  const genau = eigene.find((kandidat) => naehe(name, kandidat) === 1);
  if (genau) return { titel: genau.titel };

  const direkt = await suche(name);
  // Nur ein bekannter Titel mit genau diesem Namen gilt sofort. Sonst könnte der richtige noch fehlen:
  // «interstelar» gibt es wirklich, gemeint ist aber «Interstellar».
  const sofort = waehleSicheren(name, direkt.filter((k) => k.stimmen >= STIMMEN_BEKANNT && naehe(name, k) === 1));
  if (sofort) return { titel: sofort };

  const antworten = await Promise.allSettled(kuerzereBegriffe(name).map(suche));
  const weitere = ohneDoppelte([...direkt, ...antworten.flatMap((a) => a.value ?? []), ...eigene]);
  const titel = waehleSicheren(name, weitere);
  if (titel) return { titel };

  // TMDB kennt auch andere Namen, z. B. «Money Heist» für «Haus des Geldes». Darum gilt zuerst seine Reihenfolge.
  const moegliche = direkt.length
    ? direkt
    : weitere.filter((k) => naehe(name, k) >= 0.5).sort((a, b) => naehe(name, b) - naehe(name, a));
  return { auswahl: moegliche.slice(0, AUSWAHL_MAX).map((k) => k.titel) };
}
