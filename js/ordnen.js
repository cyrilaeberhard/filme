// Geht die Merkliste Poster für Poster durch. Es wird nichts gelöscht, nur eingeordnet.
import { bild } from './bild.js?v=20261214142531';
import { element, knopf } from './element.js?v=20261214142531';
import { alsDauer } from './infos.js?v=20261214142531';
import { STUFEN, einordnungVon, ordneEin } from './reihenfolge.js?v=20261214142531';
import { GENRES } from './genres.js?v=20261214142531';

// Bis zum Speichern beim Schliessen liegen die Antworten auf dem Gerät: [{ id, stufe }].
const SPEICHER = 'filme.ordnen';
function liesAntworten() {
  try {
    const antworten = JSON.parse(localStorage.getItem(SPEICHER));
    return Array.isArray(antworten) ? antworten.filter((a) => typeof a?.id === 'string' && Object.hasOwn(STUFEN, a.stufe)) : [];
  } catch {
    return [];
  }
}
const merkeAntworten = (antworten) => localStorage.setItem(SPEICHER, JSON.stringify(antworten));

export function erstelleOrdnungsabschluss({ liste, sichere }) {
  const unterwegs = new Set();
  return function schliesseAb() {
    const antworten = liesAntworten().filter((a) => !unterwegs.has(a.id));
    const betroffene = liste().filter((t) => t.note === null && antworten.some((a) => a.id === t.id));
    if (!betroffene.length) return;
    const ids = new Set(antworten.map((a) => a.id));
    ids.forEach((id) => unterwegs.add(id));
    const name = betroffene.length === 1 ? betroffene[0].name : `${betroffene.length} Titel`;
    sichere({
      titel: { id: betroffene[0].id, name },
      text: `${betroffene.length === 1 ? `«${name}»` : name} eingeordnet.`,
      nachricht: `chore: ${name} auf der Merkliste einordnen`,
      sofort: ordneEin(Object.fromEntries(antworten.map(({ id, stufe }) => [id, { stufe }]))),
      umkehr: ordneEin(Object.fromEntries(betroffene.map((t) => [t.id, einordnungVon(t)]))),
      erledigt: () => {
        ids.forEach((id) => unterwegs.delete(id));
        merkeAntworten(liesAntworten().filter((a) => !ids.has(a.id)));
      },
    });
  };
}

// titel: die noch nicht eingeordneten, in der Reihenfolge, in der sie kommen.
// passung(titel): geschätzte Note oder null. holeBeschreibung(titel): Text von TMDB.
export function erstelleOrdnen({ titel, passung, holeBeschreibung }) {
  let aktuell = null;
  const poster = element('div', 'poster');
  const name = element('h3');
  name.setAttribute('aria-live', 'polite');
  const angaben = element('p', 'info');
  const beschreibung = element('p', 'beschreibung');
  const stand = element('p', 'info');
  const wahlen = element('div', 'stufen drei',
    ...Object.entries(STUFEN).map(([stufe, text]) => knopf('', () => antworte(stufe), text)));
  const zurueck = knopf('still klein', nimmZurueck, 'Rückgängig');

  async function zeigeBeschreibung(gezeigter) {
    beschreibung.textContent = '';
    // Nebensache: Ohne Antwort fehlt nur der Text.
    const text = await holeBeschreibung(gezeigter).catch(() => '');
    if (aktuell === gezeigter) beschreibung.textContent = text ?? '';
  }

  function zeigeNaechsten() {
    const antworten = liesAntworten();
    const offene = titel.filter((t) => !antworten.some((a) => a.id === t.id));
    [aktuell = null] = offene;
    zurueck.hidden = !antworten.length;
    wahlen.hidden = !aktuell;
    stand.textContent = aktuell
      ? `Noch ${offene.length}. Gelöscht wird nichts, gespeichert wird beim Schliessen.`
      : 'Schliesse das Fenster, dann siehst du, was als Nächstes dran ist.';
    if (!aktuell) {
      name.textContent = 'Alles eingeordnet.';
      [poster, angaben, beschreibung].forEach((feld) => feld.replaceChildren());
      return;
    }
    const note = passung(aktuell);
    poster.replaceChildren(bild(aktuell));
    name.textContent = [aktuell.name, aktuell.jahr && `(${aktuell.jahr})`].filter(Boolean).join(' ');
    angaben.textContent = [
      note !== null && `passt ${Math.round(note)}/10`,
      alsDauer(aktuell.laenge),
      ...(aktuell.genres ?? []).slice(0, 2).map((g) => GENRES[g]),
    ].filter(Boolean).join(', ');
    zeigeBeschreibung(aktuell);
  }

  function antworte(stufe) {
    if (!aktuell) return;
    merkeAntworten([...liesAntworten(), { id: aktuell.id, stufe }]);
    zeigeNaechsten();
  }
  function nimmZurueck() {
    merkeAntworten(liesAntworten().slice(0, -1));
    zeigeNaechsten();
  }

  const ansicht = element('div', 'rueckblick', poster, name, angaben, beschreibung, wahlen, zurueck, stand);
  return function zeige(ort) {
    ort.replaceChildren(ansicht);
    zeigeNaechsten();
  };
}
