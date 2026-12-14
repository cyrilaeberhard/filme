// Quiz: Welchen von zwei Titeln habe ich besser bewertet? Für Besucher und zum Testen der eigenen Erinnerung.
import { bild } from './bild.js?v=20261214125755';
import { element, knopf } from './element.js?v=20261214125755';

const SPEICHER = 'filme.quiz';
const ABSTAND_START = 4;
const RUNDEN_PRO_STUFE = 3;

const liesRekorde = () => {
  try {
    return JSON.parse(localStorage.getItem(SPEICHER)) ?? {};
  } catch {
    return {};
  }
};
const rekordVon = (typ) => (Number.isInteger(liesRekorde()[typ]) ? liesRekorde()[typ] : 0);
function merkeRekord(typ, serie) {
  try {
    localStorage.setItem(SPEICHER, JSON.stringify({ ...liesRekorde(), [typ]: serie }));
  } catch {
    // Ohne Platz im Browser gilt der Rekord nur für diese Runde.
  }
}

// Am Anfang liegen die Noten weit auseinander, mit jeder Stufe näher. zuletzt: Nummern des vorherigen Paars.
// Liefert zwei Titel mit verschiedenen Noten, oder null, wenn es keine gibt.
export function waehlePaar(titel, serie, zuletzt = [], zufall = Math.random) {
  const ziehe = (auswahl) => auswahl[Math.floor(zufall() * auswahl.length)];
  const paare = (kandidaten, abstand) => kandidaten
    .map((a) => [a, kandidaten.filter((b) => Math.abs(a.note - b.note) >= abstand)])
    .filter(([, gegner]) => gegner.length);
  const gewuenscht = Math.max(1, ABSTAND_START - Math.floor(serie / RUNDEN_PRO_STUFE));
  const frische = titel.filter((t) => !zuletzt.includes(t.id));
  const moegliche = [[frische, gewuenscht], [frische, 1], [titel, 1]]
    .map(([kandidaten, abstand]) => paare(kandidaten, abstand))
    .find((auswahl) => auswahl.length);
  if (!moegliche) return null;
  const [erster, gegner] = ziehe(moegliche);
  return [erster, ziehe(gegner)];
}

// titel: bewertete Titel eines Typs.
export function erstelleQuiz(titel, typ) {
  let serie = 0;
  let rekord = rekordVon(typ);
  let paar = null;
  const frage = element('h3');
  frage.setAttribute('aria-live', 'polite');
  const buehne = element('div', 'duell quiz');
  const stand = element('p', 'info');
  const weiter = knopf('haupt', () => zeigePaar(), '');

  const zeichneStand = () => { stand.textContent = `Richtig in Folge: ${serie}. Rekord auf diesem Gerät: ${rekord}.`; };

  function zeigePaar() {
    paar = waehlePaar(titel, serie, paar?.map((t) => t.id));
    weiter.hidden = true;
    frage.textContent = paar ? 'Was habe ich besser bewertet?' : 'Für das Quiz braucht es mehr verschiedene Noten.';
    buehne.replaceChildren(...(paar ?? []).map((t) =>
      knopf('karte', () => loese(t), bild(t), element('span', 'name', t.name), element('span', 'info', t.jahr ?? ''))));
    zeichneStand();
  }

  function loese(gewaehlt) {
    const richtig = gewaehlt.note === Math.max(...paar.map((t) => t.note));
    [...buehne.children].forEach((karte, i) => {
      karte.disabled = true;
      karte.classList.add(paar[i].note === Math.max(...paar.map((t) => t.note)) ? 'besser' : 'schlechter');
      karte.querySelector('.bild').append(element('span', 'note', String(paar[i].note)));
    });
    const geschafft = serie;
    serie = richtig ? serie + 1 : 0;
    const neuerRekord = serie > rekord;
    if (neuerRekord) {
      rekord = serie;
      merkeRekord(typ, rekord);
    }
    frage.textContent = richtig ? `Richtig!${neuerRekord && serie > 1 ? ' Neuer Rekord.' : ''}` : `Leider nein. Du hattest ${geschafft} in Folge.`;
    weiter.textContent = richtig ? 'Weiter' : 'Nochmals';
    weiter.hidden = false;
    weiter.focus({ preventScroll: true });
    zeichneStand();
  }

  const ansicht = element('div', 'rueckblick', frage, buehne, element('div', 'knoepfe', weiter), stand);
  return function zeige(ort) {
    ort.replaceChildren(ansicht);
    if (!paar) zeigePaar();
  };
}
