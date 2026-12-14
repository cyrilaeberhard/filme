// Das Duell: zwei Titel mit gleicher Note nebeneinander, ein Tipp auf den besseren.
import { bild } from './bild.js?v=20261214142531';
import { element, knopf } from './element.js?v=20261214142531';
import { beginneDuelle, entscheide, naechstesDuell, setzeRaenge } from './rangfolge.js?v=20261214142531';

// Bis zum Speichern beim Schliessen liegt das Ergebnis auf dem Gerät: { [id]: { note, rang } }.
const SPEICHER = 'filme.duell';
function liesRaenge() {
  try {
    const werte = Object.entries(JSON.parse(localStorage.getItem(SPEICHER)) ?? {});
    return Object.fromEntries(werte.filter(([, w]) => Number.isInteger(w?.note) && Number.isInteger(w.rang) && w.rang > 0));
  } catch {
    return {};
  }
}
const merkeRaenge = (raenge) => localStorage.setItem(SPEICHER, JSON.stringify(raenge));

export function erstelleDuellabschluss({ liste, sichere }) {
  let unterwegs = null;
  return function schliesseAb() {
    const werte = liesRaenge();
    const text = JSON.stringify(werte);
    const betroffene = liste().filter((t) => werte[t.id]?.note === t.note);
    if (!betroffene.length || text === unterwegs) return;
    unterwegs = text;
    sichere({
      titel: { id: betroffene[0].id, name: 'Rangfolge' },
      text: `Rangfolge von ${betroffene.length} Titeln gespeichert.`,
      nachricht: `chore: Rangfolge von ${betroffene.length} Titeln klären`,
      sofort: setzeRaenge(werte),
      umkehr: setzeRaenge(Object.fromEntries(betroffene.map((t) => [t.id, { note: t.note, rang: t.rang }]))),
      erledigt: () => {
        unterwegs = null;
        if (JSON.stringify(liesRaenge()) === text) localStorage.removeItem(SPEICHER);
      },
    });
  };
}

// titel: bewertete Titel eines Typs, die besten zuerst.
export function erstelleDuell(titel) {
  const basis = liesRaenge();
  let verlauf = [beginneDuelle(setzeRaenge(basis)(titel))];
  const buehne = element('div', 'duell');
  const frage = element('h3');
  frage.setAttribute('aria-live', 'polite');
  const stand = element('p', 'info');
  const egal = knopf('klein', () => waehle(false), 'Etwa gleich gut');
  const zurueck = knopf('still klein', nimmZurueck, 'Rückgängig');

  function zeichne() {
    const duell = naechstesDuell(verlauf.at(-1));
    zurueck.hidden = verlauf.length < 2;
    egal.hidden = !duell;
    frage.textContent = duell ? 'Welcher Titel ist besser?' : 'Alles geordnet.';
    stand.textContent = duell
      ? `Beide haben Note ${duell.note}. Dort noch höchstens ${duell.noch} ${duell.noch === 1 ? 'Duell' : 'Duelle'}. Höre auf, wann du willst, gespeichert wird beim Schliessen.`
      : 'Schliesse das Fenster, dann siehst du deine neue Rangliste.';
    buehne.replaceChildren(...(duell?.paar ?? []).map((t, i) =>
      knopf('karte', () => waehle(i === 0), bild(t), element('span', 'name', t.name), element('span', 'info', t.jahr ?? ''))));
  }
  function setze(neu) {
    verlauf = neu;
    merkeRaenge({ ...basis, ...verlauf.at(-1).raenge });
    zeichne();
  }
  function waehle(neuerGewinnt) {
    setze([...verlauf, entscheide(verlauf.at(-1), neuerGewinnt)]);
  }
  function nimmZurueck() {
    setze(verlauf.slice(0, -1));
  }

  const ansicht = element('div', 'rueckblick', frage, buehne, element('div', 'knoepfe', egal, zurueck), stand);
  return function zeige(ort) {
    ort.replaceChildren(ansicht);
    zeichne();
  };
}
