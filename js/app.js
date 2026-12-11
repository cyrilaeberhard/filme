import { bewerte, entferne, istSerie, merke, waehleAus } from './sammlung.js';
import { ladeAlsBesitzer, ladeAlsBesucher, speichere } from './github.js';
import { posterUrl, sucheTitel } from './tmdb.js';

const $ = (auswahl) => document.querySelector(auswahl);
const SPEICHER = { github: 'filme.github', tmdb: 'filme.tmdb' };
const liesSchluessel = () => ({
  github: localStorage.getItem(SPEICHER.github),
  tmdb: localStorage.getItem(SPEICHER.tmdb),
});
// sv-SE schreibt das lokale Datum als JJJJ-MM-TT.
const heute = () => new Date().toLocaleDateString('sv-SE');
const alsDatum = (iso) => iso.split('-').map(Number).reverse().join('.');

let zustand = { liste: [], ansicht: 'gesehen', sortierung: 'note', filter: '', offen: null, geladen: false };
const setze = (aenderung) => {
  zustand = { ...zustand, ...aenderung };
  zeichne();
};

// --- Darstellung ---

function element(name, klasse, ...kinder) {
  const knoten = document.createElement(name);
  if (klasse) knoten.className = klasse;
  knoten.append(...kinder);
  return knoten;
}

function bild(titel, breite) {
  const ersatz = () => element('span', 'ohne', titel.name);
  if (!titel.poster) return element('span', 'bild', ersatz());
  const img = element('img');
  img.alt = '';
  img.loading = 'lazy';
  img.addEventListener('error', () => img.replaceWith(ersatz()), { once: true });
  img.src = posterUrl(titel.poster, breite);
  return element('span', 'bild', img);
}

const infoText = (titel) => [istSerie(titel) ? 'Serie' : 'Film', titel.jahr].filter(Boolean).join(', ');

function karte(titel) {
  const poster = bild(titel);
  const knopf = element('button', 'karte', poster, element('span', 'name', titel.name), element('span', 'info', infoText(titel)));
  if (titel.note !== null) {
    const note = element('span', 'note', String(titel.note));
    note.setAttribute('aria-label', `Note ${titel.note} von 10`);
    note.setAttribute('role', 'img');
    poster.append(note);
  }
  if (titel.kommentar) knopf.append(element('span', 'auszug', titel.kommentar));
  knopf.type = 'button';
  knopf.addEventListener('click', () => oeffneDetail(titel));
  return element('li', '', knopf);
}

function leerText() {
  if (zustand.filter.trim()) return 'Kein Titel passt zu deiner Suche.';
  return zustand.ansicht === 'gesehen' ? 'Noch nichts bewertet.' : 'Die Merkliste ist leer.';
}

function zeichne() {
  const { liste, ansicht, sortierung, filter, geladen } = zustand;
  const merkliste = ansicht === 'merkliste';
  // Auf der Merkliste gibt es keine Noten, dort gilt stattdessen das Datum.
  const wirksam = merkliste && sortierung === 'note' ? 'datum' : sortierung;
  const sichtbar = waehleAus(liste, { ansicht, sortierung: wirksam, filter });

  $('#neu').hidden = !liesSchluessel().github;
  $('#sortierung').value = wirksam;
  $('#sortierung option[value="note"]').disabled = merkliste;
  for (const knopf of document.querySelectorAll('[data-ansicht]')) {
    const gesehen = knopf.dataset.ansicht === 'gesehen';
    knopf.setAttribute('aria-pressed', String(knopf.dataset.ansicht === ansicht));
    knopf.querySelector('span').textContent = geladen ? liste.filter((t) => (t.note !== null) === gesehen).length : '';
  }
  $('#raster').replaceChildren(...sichtbar.map(karte));
  if (geladen) $('#meldung').textContent = sichtbar.length ? '' : leerText();
}

// --- Laden ---

async function lade() {
  const { github } = liesSchluessel();
  try {
    setze({ liste: await (github ? ladeAlsBesitzer(github) : ladeAlsBesucher()), geladen: true });
  } catch (fehler) {
    setze({ geladen: false });
    $('#meldung').textContent = fehler.message;
  }
}

// --- Titel ansehen und bewerten ---

const formular = $('#bewertung');

function oeffneDetail(gewaehlt) {
  const vorhanden = zustand.liste.find((t) => t.id === gewaehlt.id);
  const titel = vorhanden ?? gewaehlt;
  const besitzer = Boolean(liesSchluessel().github);
  const gesehen = titel.gesehen && `gesehen am ${alsDatum(titel.gesehen)}`;
  const note = titel.note !== null && `Note ${titel.note}`;

  zustand = { ...zustand, offen: titel };
  $('#detail-name').textContent = titel.name;
  $('#detail-info').textContent = [infoText(titel), note, gesehen].filter(Boolean).join(', ');
  $('#detail-kommentar').textContent = besitzer ? '' : titel.kommentar;
  formular.hidden = !besitzer;
  formular.reset();
  formular.querySelector('.fehler').textContent = '';
  formular.elements.note.value = titel.note ?? '';
  formular.elements.gesehen.max = heute();
  formular.elements.gesehen.value = titel.gesehen ?? heute();
  formular.elements.kommentar.value = titel.kommentar;
  $('#merken').hidden = Boolean(vorhanden);
  $('#loeschen').hidden = !vorhanden;
  $('#detail').showModal();
}

async function sichere(aenderung, nachricht) {
  const fehlerfeld = formular.querySelector('.fehler');
  const knoepfe = [...formular.querySelectorAll('button')];
  fehlerfeld.textContent = '';
  knoepfe.forEach((k) => { k.disabled = true; });
  try {
    const liste = await speichere(liesSchluessel().github, aenderung, nachricht);
    $('#detail').close();
    $('#suche').close();
    setze({ liste, geladen: true });
  } catch (fehler) {
    fehlerfeld.textContent = `Nicht gespeichert. ${fehler.message}`;
  } finally {
    knoepfe.forEach((k) => { k.disabled = false; });
  }
}

formular.addEventListener('submit', (ereignis) => {
  ereignis.preventDefault();
  const titel = zustand.offen;
  const note = Number(formular.elements.note.value);
  sichere(
    bewerte(titel, { note, gesehen: formular.elements.gesehen.value, kommentar: formular.elements.kommentar.value }),
    `chore: ${titel.name} mit ${note} bewerten`,
  );
});
$('#merken').addEventListener('click', () => {
  sichere(merke(zustand.offen), `chore: ${zustand.offen.name} merken`);
});
$('#loeschen').addEventListener('click', () => {
  const { id, name } = zustand.offen;
  if (confirm(`«${name}» aus der Sammlung löschen?`)) sichere(entferne(id), `chore: ${name} löschen`);
});

// --- Suche bei TMDB ---

let laufendeSuche = new AbortController();

function trefferKnopf(titel) {
  const vorhanden = zustand.liste.find((t) => t.id === titel.id);
  const stand = vorhanden && (vorhanden.note === null ? 'auf der Merkliste' : `Note ${vorhanden.note}`);
  const text = element('span', '', element('span', 'name', titel.name), element('span', 'info', [infoText(titel), stand].filter(Boolean).join(', ')));
  const knopf = element('button', '', bild(titel, 92), text);
  knopf.type = 'button';
  knopf.addEventListener('click', () => oeffneDetail(titel));
  return element('li', '', knopf);
}

async function suche() {
  laufendeSuche.abort();
  laufendeSuche = new AbortController();
  const { signal } = laufendeSuche;
  const begriff = $('#suchbegriff').value.trim();
  const zeige = (text, treffer = []) => {
    $('#suchmeldung').textContent = text;
    $('#treffer').replaceChildren(...treffer.map(trefferKnopf));
  };
  if (begriff.length < 2) return zeige('');
  try {
    await new Promise((fertig) => setTimeout(fertig, 300));
    if (signal.aborted) return;
    const treffer = await sucheTitel(liesSchluessel().tmdb, begriff, heute(), signal);
    zeige(treffer.length ? '' : 'Nichts gefunden.', treffer);
  } catch (fehler) {
    if (signal.aborted) return;
    zeige(fehler instanceof TypeError ? 'TMDB ist nicht erreichbar. Bist du online?' : fehler.message);
  }
}

$('#suchbegriff').addEventListener('input', suche);
$('#neu').addEventListener('click', () => {
  $('#suchbegriff').value = '';
  suche();
  $('#suche').showModal();
});

// --- Einrichten ---

const schluesselFormular = $('#schluessel');

$('#einrichten-oeffnen').addEventListener('click', () => {
  const { github, tmdb } = liesSchluessel();
  schluesselFormular.elements.github.value = github ?? '';
  schluesselFormular.elements.tmdb.value = tmdb ?? '';
  schluesselFormular.querySelector('.fehler').textContent = '';
  $('#abmelden').hidden = !github;
  $('#einrichten').showModal();
});
schluesselFormular.addEventListener('submit', async (ereignis) => {
  ereignis.preventDefault();
  const github = schluesselFormular.elements.github.value.trim();
  const tmdb = schluesselFormular.elements.tmdb.value.trim();
  try {
    const [liste] = await Promise.all([ladeAlsBesitzer(github), sucheTitel(tmdb, 'Dune', heute())]);
    localStorage.setItem(SPEICHER.github, github);
    localStorage.setItem(SPEICHER.tmdb, tmdb);
    $('#einrichten').close();
    setze({ liste, geladen: true });
  } catch (fehler) {
    schluesselFormular.querySelector('.fehler').textContent = fehler.message;
  }
});
$('#abmelden').addEventListener('click', () => {
  Object.values(SPEICHER).forEach((name) => localStorage.removeItem(name));
  $('#einrichten').close();
  lade();
});

// --- Bedienung ---

$('#noten').append(...Array.from({ length: 10 }, (_, i) => {
  const feld = element('input');
  Object.assign(feld, { type: 'radio', name: 'note', value: String(i + 1), required: true });
  return element('label', '', feld, String(i + 1));
}));
$('#filter').addEventListener('input', (e) => setze({ filter: e.target.value }));
$('#sortierung').addEventListener('change', (e) => setze({ sortierung: e.target.value }));
document.querySelectorAll('[data-ansicht]').forEach((k) =>
  k.addEventListener('click', () => setze({ ansicht: k.dataset.ansicht })));
document.querySelectorAll('[data-schliessen]').forEach((k) =>
  k.addEventListener('click', () => k.closest('dialog').close()));

zeichne();
lade();
