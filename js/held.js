// Das grosse Startbild über der Liste: ein Titel, gross in Szene gesetzt.
import { bild } from './bild.js?v=20261214142531';
import { element, knopf, schoenerUmbruch } from './element.js?v=20261214142531';
import { GENRES } from './genres.js?v=20261214142531';
import { alsDauer } from './infos.js?v=20261214142531';
import { posterUrl } from './tmdb.js?v=20261214142531';
import { standbild } from './trailer.js?v=20261214142531';

const TAG = 86_400_000;

// Jeden Tag ein anderer Titel, aber den ganzen Tag derselbe.
export const desTages = (titel, datum) => titel[Math.floor(Date.parse(datum) / TAG) % titel.length];

// zeile: kurzer Text über dem Namen. holeHintergrund(): Pfad des Szenenbilds bei TMDB oder null.
export function zeichneHeld(ort, { titel, zeile, oeffne, holeHintergrund }) {
  ort.hidden = !titel;
  if (!titel) {
    delete ort.dataset.stand;
    return;
  }
  // Die Seite zeichnet oft neu. Das Bild soll dabei nicht flackern.
  const stand = JSON.stringify([titel.id, titel.note, titel.laenge, zeile]);
  if (ort.dataset.stand === stand) return;
  ort.dataset.stand = stand;

  const flaeche = element('div', 'heldbild');
  const ersatz = () => (titel.trailer ? standbild(titel.trailer) : bild(titel, 500));
  const zeige = (knoten) => { if (ort.dataset.stand === stand) flaeche.replaceChildren(knoten); };
  holeHintergrund().then((pfad) => {
    if (!pfad) return zeige(ersatz());
    const szene = element('img');
    szene.alt = '';
    szene.addEventListener('error', () => zeige(ersatz()), { once: true });
    szene.src = posterUrl(pfad, 1280);
    zeige(szene);
  }, () => zeige(ersatz()));

  const angaben = [titel.jahr, alsDauer(titel.laenge), ...(titel.genres ?? []).slice(0, 2).map((g) => GENRES[g])].filter(Boolean);
  const note = element('span', 'heldnote', String(titel.note ?? ''));
  note.setAttribute('role', 'img');
  note.setAttribute('aria-label', `Note ${titel.note} von 10`);
  ort.replaceChildren(flaeche, element('div', 'heldtext',
    element('p', 'heldzeile', zeile),
    element('h2', '', schoenerUmbruch(titel.name)),
    element('p', 'info', angaben.join(' · ')),
    knopf('haupt', oeffne, 'Ansehen')),
  ...(titel.note === null ? [] : [note]));
}
