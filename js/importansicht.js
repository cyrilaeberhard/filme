// Der Tab «Importiert» und die Übergabe des Textes vom Kurzbefehl.
import { element, knopf } from './element.js?v=20261213173823';
import { TEXT_MAX } from './textimport.js?v=20261213173823';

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

function runderKnopf(klasse, zeichen, text, beiKlick) {
  const neu = knopf(klasse, beiKlick, zeichen);
  neu.title = text;
  neu.setAttribute('aria-label', text);
  return neu;
}

// funde: mit vollständigen Titeln. uebernimm([titel]) setzt auf die Merkliste, verwirf(fund) entfernt den Fund.
export function zeichneImportiert({ raster, funde, karte, uebernimm, verwirf }) {
  const sichere = funde.filter((fund) => fund.kandidaten.length === 1);
  const unsichere = funde.filter((fund) => fund.kandidaten.length > 1);

  const sichereKarte = (fund) => {
    const [titel] = fund.kandidaten;
    const knoten = karte(titel);
    knoten.append(element('div', 'entscheid',
      runderKnopf('', '✕', `${titel.name} verwerfen`, () => verwirf(fund)),
      runderKnopf('haupt', '✓', `${titel.name} auf die Merkliste`, () => uebernimm([titel]))));
    return knoten;
  };
  const unsichereZeile = (fund) => element('li', 'abschnitt unsicher',
    ...fund.kandidaten.map((titel) => knopf('klein', () => uebernimm([titel]), beschrifte(titel))),
    knopf('still', () => verwirf(fund), 'Keiner davon'));

  raster.replaceChildren(
    ...(sichere.length > 1 ? [element('li', 'abschnitt',
      knopf('haupt', () => uebernimm(sichere.map((fund) => fund.kandidaten[0])), `Alle ${sichere.length} übernehmen`))] : []),
    ...sichere.map(sichereKarte),
    ...(unsichere.length ? [element('li', 'abschnitt', element('h2', '', 'Welcher ist gemeint?'))] : []),
    ...unsichere.map(unsichereZeile));
}
