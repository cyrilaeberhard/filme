// Der Tab «Importiert» und die Übergabe des Textes vom Kurzbefehl.
import { element, knopf } from './element.js?v=20261213182828';
import { kennungVon } from './importiert.js?v=20261213182828';
import { TEXT_MAX } from './textimport.js?v=20261213182828';

const SPEICHER = 'filme.import';
const ADRESSE = '#import=';

// Der Kurzbefehl öffnet «…/filme/#import=Text». Was nach # steht, schickt der Browser an keinen Server.
// Der Text bleibt im Browser, bis er verarbeitet ist. So geht bei einem Fehler nichts verloren.
export function nimmTextEntgegen() {
  if (!location.hash.startsWith(ADRESSE)) return;
  const roh = location.hash.slice(ADRESSE.length);
  history.replaceState(history.state, '', location.pathname + location.search);
  try {
    const text = [localStorage.getItem(SPEICHER), decodeURIComponent(roh)].filter(Boolean).join('\n---\n');
    localStorage.setItem(SPEICHER, text.slice(0, TEXT_MAX));
  } catch {
    // Unlesbarer Text oder kein Platz: Dann gibt es nichts zu importieren.
  }
}
export const wartenderText = () => localStorage.getItem(SPEICHER) ?? '';
// Kam inzwischen neuer Text dazu, bleibt er stehen.
export function vergissText(verarbeitet) {
  const rest = wartenderText().slice(verarbeitet.length).replace(/^\n---\n/, '');
  if (rest) localStorage.setItem(SPEICHER, rest);
  else localStorage.removeItem(SPEICHER);
}

const beschrifte = (titel) => [titel.name, titel.jahr].filter(Boolean).join(', ');

// Was von Hand umgestellt wurde. Bleibt erhalten, wenn die Seite neu zeichnet.
const gewaehlt = new Map();

// Liefert die Kennung des gewählten Titels, null für «keiner» und undefined, solange nichts entschieden ist.
// Ein sicherer Treffer ist von Anfang an angehakt.
const wahlVon = (fund) => (gewaehlt.has(kennungVon(fund))
  ? gewaehlt.get(kennungVon(fund))
  : fund.kandidaten.length === 1 ? kennungVon(fund) : undefined);

// Teilt die Funde so auf, wie sie angehakt sind.
export function teileAuf(funde, wahl) {
  const titel = funde.flatMap((fund) => fund.kandidaten.filter((t) => t.id === wahl(fund)));
  return { titel, verworfene: funde.filter((fund) => wahl(fund) === null) };
}

// funde: mit vollständigen Titeln. uebernimm(titel) setzt auf die Merkliste, verwirf(funde) entfernt den Rest.
export function zeichneImportiert({ raster, funde, karte, uebernimm, verwirf }) {
  const sichere = funde.filter((fund) => fund.kandidaten.length === 1);
  const unsichere = funde.filter((fund) => fund.kandidaten.length > 1);
  const schalter = [];
  const fertig = knopf('haupt', () => {
    const { titel, verworfene } = teileAuf(funde, wahlVon);
    gewaehlt.clear();
    if (verworfene.length) verwirf(verworfene);
    if (titel.length) uebernimm(titel);
  }, '');

  const zeigeWahl = () => {
    schalter.forEach(({ knoten, fund, wert }) => knoten.setAttribute('aria-pressed', String(wahlVon(fund) === wert)));
    const { titel, verworfene } = teileAuf(funde, wahlVon);
    fertig.textContent = titel.length
      ? `${titel.length} auf die Merkliste${verworfene.length ? `, ${verworfene.length} weg` : ''}`
      : `${verworfene.length} verwerfen`;
    fertig.hidden = !titel.length && !verworfene.length;
  };
  const schalte = (fund, wert) => () => {
    const aus = fund.kandidaten.length === 1 ? null : undefined;
    gewaehlt.set(kennungVon(fund), wahlVon(fund) === wert ? aus : wert);
    zeigeWahl();
  };
  const merkeSchalter = (knoten, fund, wert) => {
    schalter.push({ knoten, fund, wert });
    return knoten;
  };

  const sichereKarte = (fund) => {
    const [titel] = fund.kandidaten;
    const zeile = karte(titel, schalte(fund, titel.id));
    merkeSchalter(zeile.querySelector('.karte'), fund, titel.id).classList.add('haken');
    return zeile;
  };
  const unsichereZeile = (fund) => element('li', 'abschnitt unsicher', ...[
    ...fund.kandidaten.map((titel) => [titel.id, beschrifte(titel)]), [null, 'Keiner davon'],
  ].map(([wert, text]) => merkeSchalter(knopf('klein', schalte(fund, wert), text), fund, wert)));

  raster.replaceChildren(
    element('li', 'abschnitt', ...(sichere.length ? [element('p', 'info', 'Tippe an, was du nicht willst.')] : []), fertig),
    ...sichere.map(sichereKarte),
    ...(unsichere.length ? [element('li', 'abschnitt', element('h2', '', 'Welcher ist gemeint?'))] : []),
    ...unsichere.map(unsichereZeile));
  zeigeWahl();
}
