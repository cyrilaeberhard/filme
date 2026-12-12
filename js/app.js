import { bewerte, entferne, ergaenzeTrailer, istSerie, merke, waehleAus } from './sammlung.js?v=20261212002446';
import { ladeAlsBesitzer, ladeAlsBesucher, speichere, speichereSchauspieler } from './github.js?v=20261212002446';
import { bild } from './bild.js?v=20261212002446';
import { element } from './element.js?v=20261212002446';
import { beendeReihen, zeichneReihen } from './reihentab.js?v=20261212002446';
import { findeUniversum, reiheAusTmdb } from './reihen.js?v=20261212002446';
import { erstelleReihenansicht } from './reihenansicht.js?v=20261212002446';
import { bereiteInfosAuf } from './infos.js?v=20261212002446';
import { entmarkiere, markiere } from './schauspieler.js?v=20261212002446';
import { filmAusInfos, holeEmpfehlungen, holeInfos, holeReihe, holeRollen, holeStaffelnummern, holeTrailer, sucheReihen, sucheTitel } from './tmdb.js?v=20261212002446';
import { erstellePlayer } from './trailer.js?v=20261212002446';
import { berechneVorschlaege, quelleAusPerson, quelleAusTitel, waehleQuellen } from './vorschlaege.js?v=20261212002446';

const $ = (auswahl) => document.querySelector(auswahl);
const SPEICHER = { github: 'filme.github', tmdb: 'filme.tmdb' };
const liesSchluessel = () => ({
  github: localStorage.getItem(SPEICHER.github),
  tmdb: localStorage.getItem(SPEICHER.tmdb),
});
// sv-SE schreibt das lokale Datum als JJJJ-MM-TT.
const heute = () => new Date().toLocaleDateString('sv-SE');
const alsDatum = (iso) => iso.split('-').map(Number).reverse().join('.');

let zustand = { liste: [], schauspieler: [], typ: 'film', ansicht: 'gesehen', sortierung: 'note', filter: '', offen: null, geladen: false, vorschlaege: null };
const setze = (aenderung) => {
  zustand = { ...zustand, ...aenderung };
  zeichne();
  if (['ansicht', 'typ', 'liste', 'schauspieler'].some((feld) => feld in aenderung)) aktualisiereVorschlaege();
};

// --- Darstellung ---

const typVon = (titel) => (istSerie(titel) ? 'serie' : 'film');
const infoText = (titel) => [istSerie(titel) ? 'Serie' : 'Film', titel.jahr].filter(Boolean).join(', ');

function karte(titel, grund) {
  const poster = bild(titel);
  const knopf = element('button', 'karte', poster, element('span', 'name', titel.name), element('span', 'info', titel.jahr ?? ''));
  if (titel.note !== null) {
    const note = element('span', 'note', String(titel.note));
    note.setAttribute('aria-label', `Note ${titel.note} von 10`);
    note.setAttribute('role', 'img');
    poster.append(note);
  }
  const auszug = grund ?? titel.kommentar;
  if (auszug) knopf.append(element('span', 'auszug', auszug));
  knopf.type = 'button';
  knopf.addEventListener('click', () => oeffneDetail(titel, grund));
  return element('li', '', knopf);
}

function leerText() {
  const art = zustand.typ === 'film' ? 'Filme' : 'Serien';
  if (zustand.ansicht === 'vorschlaege') {
    const { vorschlaege, typ } = zustand;
    if (vorschlaege?.typ !== typ) return 'Vorschläge werden gesucht …';
    if (vorschlaege.fehler) return vorschlaege.fehler;
    if (!vorschlaege.eintraege.length) return `Noch keine Vorschläge. Bewerte ein paar ${art} mit 6 oder mehr, oder markiere Schauspieler.`;
  }
  if (zustand.filter.trim()) return `Keine ${art} passen zu deiner Suche.`;
  return zustand.ansicht === 'gesehen' ? `Noch keine ${art} bewertet.` : `Keine ${art} auf der Merkliste.`;
}

const istMarkiert = (person) => zustand.schauspieler.some((p) => p.id === person.id);

function personKnopf(person) {
  const knopf = element('button', 'person');
  const zeige = () => {
    const markiert = istMarkiert(person);
    knopf.textContent = `${markiert ? '★' : '☆'} ${person.name}`;
    knopf.title = markiert ? 'Nicht mehr markieren' : 'Als Lieblingsschauspieler markieren';
    knopf.setAttribute('aria-pressed', String(markiert));
    knopf.setAttribute('aria-label', person.name);
  };
  knopf.type = 'button';
  knopf.addEventListener('click', async () => {
    knopf.disabled = true;
    await schalteSchauspieler(person);
    knopf.disabled = false;
    zeige();
  });
  zeige();
  return knopf;
}

async function schalteSchauspieler(person) {
  const fehlerfeld = $('#detail').open ? $('#detail-fehler') : $('#meldung');
  const weg = istMarkiert(person);
  fehlerfeld.textContent = '';
  try {
    const schauspieler = await speichereSchauspieler(
      liesSchluessel().github,
      weg ? entmarkiere(person.id) : markiere(person),
      `chore: ${person.name} ${weg ? 'nicht mehr markieren' : 'markieren'}`,
    );
    setze({ schauspieler });
  } catch (fehler) {
    fehlerfeld.textContent = `Nicht gespeichert. ${fehler.message}`;
  }
}

function sichtbareKarten(sortierung) {
  const { liste, typ, ansicht, filter, vorschlaege } = zustand;
  if (ansicht !== 'vorschlaege') return waehleAus(liste, { typ, ansicht, sortierung, filter }).map((t) => karte(t));
  if (vorschlaege?.typ !== typ) return [];
  const gesucht = filter.trim().toLocaleLowerCase('de');
  // Eben Gemerktes verschwindet sofort, auch wenn die neue Berechnung noch läuft.
  return vorschlaege.eintraege
    .filter(({ titel }) => !liste.some((t) => t.id === titel.id))
    .filter(({ titel }) => titel.name.toLocaleLowerCase('de').includes(gesucht))
    .map(({ titel, grund }) => karte(titel, grund));
}

function zeichneReihenTab() {
  zeichneReihen({
    raster: $('#raster'),
    melde: (text) => { $('#meldung').textContent = text; },
    daten: { infosZu, reiheZu, sucheReihen: (begriff) => sucheReihen(liesSchluessel().tmdb, begriff) },
    liste: zustand.liste,
    filter: zustand.filter,
    heute: heute(),
    oeffne: oeffneReihe,
  });
}

function zeichne() {
  const { liste, typ, ansicht, sortierung, geladen } = zustand;
  const vomTyp = liste.filter((t) => typVon(t) === typ);
  const merkliste = ansicht === 'merkliste';
  // Auf der Merkliste gibt es keine Noten, dort gilt stattdessen das Datum.
  const wirksam = merkliste && sortierung === 'note' ? 'datum' : sortierung;

  $('#neu').hidden = !liesSchluessel().github;
  $('[data-ansicht=vorschlaege]').hidden = !liesSchluessel().github;
  $('[data-ansicht=reihen]').hidden = !liesSchluessel().github || typ !== 'film';
  $('#sortierung').hidden = ansicht === 'vorschlaege' || ansicht === 'reihen';
  $('#filter').placeholder = ansicht === 'reihen' ? 'Alle Filmreihen durchsuchen' : 'Sammlung durchsuchen';
  $('#sortierung').value = wirksam;
  $('#sortierung option[value="note"]').disabled = merkliste;
  for (const knopf of document.querySelectorAll('[data-typ]')) {
    knopf.setAttribute('aria-pressed', String(knopf.dataset.typ === typ));
  }
  for (const knopf of document.querySelectorAll('[data-ansicht]')) {
    knopf.setAttribute('aria-pressed', String(knopf.dataset.ansicht === ansicht));
    const anzahl = knopf.querySelector('span');
    const gesehen = knopf.dataset.ansicht === 'gesehen';
    if (anzahl) anzahl.textContent = geladen ? vomTyp.filter((t) => (t.note !== null) === gesehen).length : '';
  }
  $('#lieblinge').replaceChildren(...(ansicht === 'vorschlaege' ? zustand.schauspieler.map(personKnopf) : []));
  beendeReihen();
  if (ansicht === 'reihen' && geladen) return zeichneReihenTab();
  const karten = sichtbareKarten(wirksam);
  $('#raster').replaceChildren(...karten);
  if (geladen) $('#meldung').textContent = karten.length ? '' : leerText();
}

// --- Laden ---

async function lade() {
  const { github } = liesSchluessel();
  try {
    setze({ ...await (github ? ladeAlsBesitzer(github) : ladeAlsBesucher()), geladen: true });
    if (github) ladeFehlendeTrailer();
  } catch (fehler) {
    setze({ geladen: false });
    $('#meldung').textContent = fehler.message;
  }
}

// Besucher haben keinen TMDB-Key. Darum steht die Trailer-Kennung in der Sammlung,
// und der Besitzer trägt sie für ältere Titel beim Laden nach.
async function ladeFehlendeTrailer() {
  const { github, tmdb } = liesSchluessel();
  const ids = zustand.liste.filter((t) => t.trailer === undefined).map((t) => t.id);
  const ergebnisse = await Promise.allSettled(ids.map(async (id) => [id, await holeTrailer(tmdb, id)]));
  const gefunden = ergebnisse.filter((e) => e.status === 'fulfilled').map((e) => e.value);
  if (!gefunden.length) return;
  try {
    const liste = await speichere(github, ergaenzeTrailer(Object.fromEntries(gefunden)), 'chore: Trailer ergänzen');
    setze({ liste });
  } catch {
    // Nebensache: Der nächste Seitenaufruf versucht es wieder.
  }
}

// --- Vorschläge ---

// Diese Daten ändern sich kaum, darum fragt jeder Besuch der Seite sie nur einmal pro Titel oder Person ab.
function einmalProId(hole) {
  const abfragen = new Map();
  return (id) => {
    if (!abfragen.has(id)) {
      const abfrage = hole(id);
      abfragen.set(id, abfrage);
      abfrage.catch(() => abfragen.delete(id));
    }
    return abfragen.get(id);
  };
}
const empfehlungenZu = einmalProId((id) => holeEmpfehlungen(liesSchluessel().tmdb, id, heute()));
const rollenVon = {
  film: einmalProId((id) => holeRollen(liesSchluessel().tmdb, id, 'film', heute())),
  serie: einmalProId((id) => holeRollen(liesSchluessel().tmdb, id, 'serie', heute())),
};
const reiheZu = einmalProId(async (id) => reiheAusTmdb(await holeReihe(liesSchluessel().tmdb, id)));
const infosZu = einmalProId((id) => holeInfos(liesSchluessel().tmdb, id));

async function aktualisiereVorschlaege() {
  const { ansicht, typ, liste, schauspieler, geladen } = zustand;
  if (ansicht !== 'vorschlaege' || !geladen) return;
  const ergebnisse = await Promise.allSettled([
    ...waehleQuellen(liste, typ).map(async (titel) => quelleAusTitel(titel, await empfehlungenZu(titel.id))),
    ...schauspieler.map(async (person) => quelleAusPerson(person, await rollenVon[typ](person.id))),
  ]);
  const veraltet = zustand.liste !== liste || zustand.schauspieler !== schauspieler || zustand.typ !== typ;
  if (veraltet) return;
  const gefunden = ergebnisse.filter((e) => e.status === 'fulfilled').map((e) => e.value);
  const alleGescheitert = ergebnisse.length > 0 && gefunden.length === 0;
  setze({
    vorschlaege: {
      typ,
      eintraege: berechneVorschlaege(liste, gefunden),
      fehler: alleGescheitert ? `Die Vorschläge lassen sich nicht laden. ${ergebnisse[0].reason.message}` : '',
    },
  });
}

// --- Titel ansehen und bewerten ---

const formular = $('#bewertung');

function zeichneTrailer(titel) {
  const link = element('a');
  link.target = '_blank';
  link.rel = 'noopener';
  if (!titel.trailer) {
    const begriff = [titel.name, titel.jahr, 'official trailer'].filter(Boolean).join(' ');
    link.href = `https://www.youtube.com/results?${new URLSearchParams({ search_query: begriff })}`;
    link.append('Auf YouTube suchen');
    $('#trailer').replaceChildren(element('p', '', 'Kein englischer Trailer gefunden. ', link));
    return;
  }
  link.href = `https://www.youtube.com/watch?v=${titel.trailer}`;
  link.append('Auf YouTube öffnen');
  $('#trailer').replaceChildren(erstellePlayer(titel.trailer, titel.name), element('p', '', link));
}

// Fehlt der Trailer in der Sammlung, sucht der Besitzer ihn direkt bei TMDB.
async function zeigeTrailer(titel) {
  if (titel.trailer || !liesSchluessel().tmdb) return zeichneTrailer(titel);
  $('#trailer').replaceChildren(element('p', '', 'Trailer wird gesucht …'));
  const ergaenzt = await mitTrailer(titel);
  const nochOffen = zustand.offen === titel && $('#detail').open && !$('#ansehen').hidden;
  if (nochOffen) zeichneTrailer(ergaenzt);
}

// Besucher haben keinen TMDB-Key und sehen darum keine Infos.
async function zeigeInfos(titel) {
  const zeichneInfos = (angaben, besetzung, beschreibung) => {
    $('#detail-infos').replaceChildren(
      ...angaben.flatMap(([name, wert]) => [element('dt', '', name), element('dd', '', wert)]),
      ...(besetzung.length ? [element('dt', '', 'Besetzung'), element('dd', 'personen', ...besetzung.map(personKnopf))] : []));
    $('#detail-beschreibung').textContent = beschreibung;
  };
  zeichneInfos([], [], '');
  $('#detail-reihe').replaceChildren();
  if (!liesSchluessel().tmdb) return;
  let infos;
  try {
    const roh = await infosZu(titel.id);
    infos = bereiteInfosAuf(roh, istSerie(titel));
    if (!istSerie(titel)) zeigeReihe(titel, roh.belongs_to_collection);
  } catch {
    infos = { angaben: [], besetzung: [], beschreibung: 'Die Infos lassen sich nicht laden.' };
  }
  if (zustand.offen === titel) zeichneInfos(infos.angaben, infos.besetzung, infos.beschreibung);
}

async function zeigeReihe(titel, sammlung) {
  const reihe = findeUniversum(titel.id) ?? (sammlung && await reiheZu(sammlung.id).catch(() => null));
  if (zustand.offen !== titel || !reihe || reihe.erscheinung.length < 2) return;
  zeigeReihenansicht(reihe, titel.id);
}

function zeigeReihenansicht(reihe, aktuell) {
  $('#detail-reihe').replaceChildren(erstelleReihenansicht({
    reihe,
    liste: zustand.liste,
    aktuell,
    heute: heute(),
    oeffne: (film) => oeffneAusReihe(film, reihe),
  }));
}

// Eine Reihe ohne bestimmten Film öffnen, aus dem Tab «Reihen».
async function oeffneReihe(eintrag) {
  zustand = { ...zustand, offen: eintrag };
  $('#detail-name').textContent = eintrag.name;
  $('#detail-info').textContent = 'Reihe wird geladen …';
  ['#trailer', '#detail-infos', '#detail-beschreibung', '#detail-reihe', '#detail-staffeln', '#detail-kommentar', '#detail-fehler']
    .forEach((feld) => $(feld).replaceChildren());
  $('#ansehen').hidden = false;
  formular.hidden = true;
  $('#bearbeiten').hidden = true;
  $('#vorschlag-merken').hidden = true;
  $('#detail').showModal();
  try {
    const reihe = await eintrag.lade();
    if (zustand.offen !== eintrag) return;
    $('#detail-info').textContent = 'Tippe einen Film an, um den Trailer zu sehen.';
    zeigeReihenansicht(reihe, null);
  } catch (fehler) {
    if (zustand.offen !== eintrag) return;
    $('#detail-info').textContent = '';
    $('#detail-fehler').textContent = `Die Reihe lässt sich nicht laden. ${fehler.message}`;
  }
}

async function oeffneAusReihe(film, reihe) {
  const vorher = zustand.offen;
  try {
    const titel = zustand.liste.find((t) => t.id === film.id) ?? filmAusInfos(await infosZu(film.id), heute());
    if (zustand.offen === vorher && $('#detail').open) oeffneDetail(titel, `Teil der Reihe «${reihe.name}»`);
  } catch (fehler) {
    $('#detail-fehler').textContent = `«${film.name}» lässt sich nicht öffnen. ${fehler.message}`;
  }
}

function staffelFeld(nummer, note) {
  const wahl = element('select', '', new Option('keine Note', ''), ...Array.from({ length: 10 }, (_, i) => new Option(i + 1)));
  wahl.dataset.staffel = nummer;
  wahl.value = note ?? '';
  return element('label', '', `Staffel ${nummer}`, wahl);
}

const liesStaffeln = () =>
  [...document.querySelectorAll('[data-staffel]')]
    .filter((wahl) => wahl.value)
    .map((wahl) => ({ nummer: Number(wahl.dataset.staffel), note: Number(wahl.value) }));

function zeichneStaffeln(nummern, noten) {
  const alle = [...new Set([...nummern, ...noten.map((s) => s.nummer)])].sort((a, b) => a - b);
  $('#staffelliste').replaceChildren(
    ...alle.map((nummer) => staffelFeld(nummer, noten.find((s) => s.nummer === nummer)?.note)));
}

async function bereiteStaffelnVor(titel) {
  const noten = titel.staffeln ?? [];
  $('#staffelnoten').hidden = !istSerie(titel);
  $('#staffelnoten').open = noten.length > 0;
  zeichneStaffeln([], noten);
  $('#staffelmeldung').textContent = '';
  if (!istSerie(titel)) return;
  $('#staffelmeldung').textContent = 'Staffeln werden geladen …';
  let nummern = [];
  let meldung = '';
  try {
    nummern = await holeStaffelnummern(liesSchluessel().tmdb, titel.id);
    if (!nummern.length) meldung = 'TMDB kennt noch keine Staffeln.';
  } catch {
    meldung = 'Die Staffeln lassen sich nicht laden.';
  }
  if (zustand.offen !== titel) return;
  // Was inzwischen gewählt wurde, bleibt stehen.
  zeichneStaffeln(nummern, liesStaffeln());
  $('#staffelmeldung').textContent = meldung;
}

function bearbeite(titel) {
  $('#trailer').replaceChildren();
  $('#ansehen').hidden = true;
  formular.hidden = false;
  bereiteStaffelnVor(titel);
}

// Mit Grund ist es ein Vorschlag: zuerst der Trailer, dann merken oder bewerten.
function oeffneDetail(gewaehlt, grund) {
  const vorhanden = zustand.liste.find((t) => t.id === gewaehlt.id);
  const titel = vorhanden ?? gewaehlt;
  const besitzer = Boolean(liesSchluessel().github);
  const gesehen = titel.gesehen && `gesehen am ${alsDatum(titel.gesehen)}`;
  const note = titel.note !== null && `Note ${titel.note}`;

  zustand = { ...zustand, offen: titel };
  $('#detail-name').textContent = titel.name;
  $('#detail-info').textContent = [infoText(titel), note, gesehen].filter(Boolean).join(', ');
  $('#detail-kommentar').textContent = (!vorhanden && grund) || (titel.kommentar && `Kommentar: ${titel.kommentar}`);
  $('#vorschlag-merken').hidden = !grund || Boolean(vorhanden);
  $('#detail-staffeln').replaceChildren(
    ...(titel.staffeln ?? []).map((s) => element('li', '', `Staffel ${s.nummer}`, element('b', '', String(s.note)))));
  $('#ansehen').hidden = false;
  $('#bearbeiten').hidden = !besitzer;
  $('#bearbeiten').textContent = titel.note === null ? 'Schon gesehen, bewerten' : 'Bearbeiten';
  formular.hidden = true;
  formular.reset();
  $('#detail-fehler').textContent = '';
  formular.elements.note.value = titel.note ?? '';
  formular.elements.gesehen.max = heute();
  formular.elements.gesehen.value = titel.gesehen ?? heute();
  formular.elements.kommentar.value = titel.kommentar;
  $('#merken').hidden = Boolean(vorhanden);
  $('#loeschen').hidden = !vorhanden;
  if (vorhanden || grund) {
    zeigeTrailer(titel);
    zeigeInfos(titel);
  } else {
    bearbeite(titel);
  }
  if (!$('#detail').open) $('#detail').showModal();
  $('#detail').scrollTop = 0;
}

async function mitTrailer(titel) {
  if (titel.trailer) return titel;
  try {
    return { ...titel, trailer: await holeTrailer(liesSchluessel().tmdb, titel.id) };
  } catch {
    return titel; // Eine Bewertung soll nie am Trailer scheitern.
  }
}

async function sichere(baueAenderung, nachricht) {
  const typ = typVon(zustand.offen);
  const fehlerfeld = $('#detail-fehler');
  const knoepfe = [...document.querySelectorAll('#detail .knoepfe button')];
  fehlerfeld.textContent = '';
  knoepfe.forEach((k) => { k.disabled = true; });
  try {
    const liste = await speichere(liesSchluessel().github, await baueAenderung(), nachricht);
    $('#detail').close();
    $('#suche').close();
    setze({ liste, typ, geladen: true });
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
  const angaben = {
    note,
    gesehen: formular.elements.gesehen.value,
    kommentar: formular.elements.kommentar.value,
    staffeln: liesStaffeln(),
  };
  sichere(
    async () => bewerte(await mitTrailer(titel), angaben),
    `chore: ${titel.name} mit ${note} bewerten`,
  );
});
const merkeOffenen = () => {
  const titel = zustand.offen;
  sichere(async () => merke(await mitTrailer(titel)), `chore: ${titel.name} merken`);
};
$('#merken').addEventListener('click', merkeOffenen);
$('#vorschlag-merken').addEventListener('click', merkeOffenen);
$('#bearbeiten').addEventListener('click', () => {
  bearbeite(zustand.offen);
  (formular.querySelector('[name=note]:checked') ?? formular.elements.note[0]).focus();
});
// Ohne das liefe der Ton nach dem Schliessen weiter. Das Ereignis kommt verzögert:
// Ist schon der nächste Titel offen, gehört der Trailer zu ihm.
$('#detail').addEventListener('close', () => {
  if (!$('#detail').open) $('#trailer').replaceChildren();
});
$('#loeschen').addEventListener('click', () => {
  const { id, name } = zustand.offen;
  if (confirm(`«${name}» aus der Sammlung löschen?`)) sichere(async () => entferne(id), `chore: ${name} löschen`);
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
    const [daten] = await Promise.all([ladeAlsBesitzer(github), sucheTitel(tmdb, 'Dune', heute())]);
    localStorage.setItem(SPEICHER.github, github);
    localStorage.setItem(SPEICHER.tmdb, tmdb);
    $('#einrichten').close();
    setze({ ...daten, geladen: true });
    ladeFehlendeTrailer();
  } catch (fehler) {
    schluesselFormular.querySelector('.fehler').textContent = fehler.message;
  }
});
$('#abmelden').addEventListener('click', () => {
  Object.values(SPEICHER).forEach((name) => localStorage.removeItem(name));
  $('#einrichten').close();
  setze({ ansicht: 'gesehen' });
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
document.querySelectorAll('[data-typ]').forEach((k) =>
  k.addEventListener('click', () => setze({
    typ: k.dataset.typ,
    ansicht: k.dataset.typ === 'serie' && zustand.ansicht === 'reihen' ? 'gesehen' : zustand.ansicht,
  })));
document.querySelectorAll('[data-ansicht]').forEach((k) =>
  k.addEventListener('click', () => setze({ ansicht: k.dataset.ansicht })));
document.querySelectorAll('[data-schliessen]').forEach((k) =>
  k.addEventListener('click', () => k.closest('dialog').close()));

zeichne();
lade();
