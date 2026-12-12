import { SKALA_MAX, SKALEN, bewerte, brauchtBewertung, entferne, ergaenze, istSerie, merke, mische, waehleAus } from './sammlung.js?v=20261212173732';
import { ladeAlsBesitzer, ladeAlsBesucher, speichere, speichereSchauspieler } from './github.js?v=20261212173732';
import { bild } from './bild.js?v=20261212173732';
import { element } from './element.js?v=20261212173732';
import { beendeEntdecken, zeichneEntdecken } from './entdecken.js?v=20261212173732';
import { findeUniversum, reiheAusTmdb } from './reihen.js?v=20261212173732';
import { erstelleReihenansicht } from './reihenansicht.js?v=20261212173732';
import { bereiteInfosAuf, filterAngaben } from './infos.js?v=20261212173732';
import { entmarkiere, markiere } from './schauspieler.js?v=20261212173732';
import { filmAusInfos, holeEmpfehlungen, holeInfos, holeReihe, holeRollen, holeStaffelnummern, holeTrailer, sucheReihen, sucheTitel } from './tmdb.js?v=20261212173732';
import { vorhandeneGenres } from './genres.js?v=20261212173732';
import { baueGeschmack } from './geschmack.js?v=20261212173732';
import { erstellePlayer } from './trailer.js?v=20261212173732';
import { berechneVorschlaege, quelleAusPerson, quelleAusTitel, waehleAehnliche, waehleQuellen } from './vorschlaege.js?v=20261212173732';

const $ = (auswahl) => document.querySelector(auswahl);
const SPEICHER = { github: 'filme.github', tmdb: 'filme.tmdb' };
const liesSchluessel = () => ({
  github: localStorage.getItem(SPEICHER.github),
  tmdb: localStorage.getItem(SPEICHER.tmdb),
});
// sv-SE schreibt das lokale Datum als JJJJ-MM-TT.
const heute = () => new Date().toLocaleDateString('sv-SE');
const alsDatum = (iso) => iso.split('-').map(Number).reverse().join('.');

let zustand = { liste: [], schauspieler: [], typ: 'film', ansicht: 'gesehen', sortierung: 'note', filter: '', laenge: '', genre: '', offen: null, geladen: false, vorschlaege: null, alleVorschlaege: false };
const setze = (aenderung) => {
  zustand = { ...zustand, ...aenderung };
  zeichne();
  if (['ansicht', 'typ', 'liste', 'schauspieler'].some((feld) => feld in aenderung)) aktualisiereVorschlaege();
};

// --- Darstellung ---

const typVon = (titel) => (istSerie(titel) ? 'serie' : 'film');
const infoText = (titel) => [istSerie(titel) ? 'Serie' : 'Film', titel.jahr].filter(Boolean).join(', ');

// auszug: Text auf der Karte, falls er nicht auch im Detail als Grund stehen soll.
function karte(titel, grund, auszug = grund ?? titel.kommentar) {
  const poster = bild(titel);
  const knopf = element('button', 'karte', poster, element('span', 'name', titel.name), element('span', 'info', titel.jahr ?? ''));
  if (titel.note !== null) {
    const note = element('span', 'note', String(titel.note));
    note.setAttribute('aria-label', `Note ${titel.note} von 10`);
    note.setAttribute('role', 'img');
    poster.append(note);
  }
  if (auszug) knopf.append(element('span', 'auszug', auszug));
  knopf.type = 'button';
  knopf.addEventListener('click', () => oeffneDetail(titel, grund));
  return element('li', '', knopf);
}

function leerText() {
  const art = zustand.typ === 'film' ? 'Filme' : 'Serien';
  if (zustand.filter.trim() || zustand.laenge || zustand.genre) return `Keine ${art} passen zu deiner Auswahl.`;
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

function zeichneEntdeckenTab() {
  const { tmdb } = liesSchluessel();
  const { liste, typ, filter, vorschlaege, alleVorschlaege } = zustand;
  zeichneEntdecken({
    raster: $('#raster'),
    melde: (text) => { $('#meldung').textContent = text; },
    daten: {
      infosZu,
      reiheZu,
      sucheReihen: (begriff) => sucheReihen(tmdb, begriff),
      sucheTitel: (begriff) => sucheTitel(tmdb, begriff, heute()),
    },
    liste,
    typ,
    filter,
    vorschlaege,
    alleVorschlaege,
    heute: heute(),
    zeigeAlle: () => setze({ alleVorschlaege: true }),
    titelKarte: karte,
    oeffneReihe,
  });
}

function zeichne() {
  const { liste, typ, ansicht, sortierung, filter, laenge, genre, geladen } = zustand;
  const entdecken = ansicht === 'entdecken';
  const vomTyp = liste.filter((t) => typVon(t) === typ);
  const merkliste = ansicht === 'merkliste';
  // Auf der Merkliste gibt es keine Noten, dort gilt stattdessen das Datum.
  const wirksam = merkliste && brauchtBewertung(sortierung) ? 'datum' : sortierung;

  const suchtext = entdecken ? 'Film, Serie oder Reihe suchen' : 'Sammlung durchsuchen';

  $('[data-ansicht=entdecken]').hidden = !liesSchluessel().github;
  $('#sortierung').hidden = entdecken;
  const genres = vorhandeneGenres(vomTyp.filter((t) => (t.note === null) === merkliste));
  $('#genre').hidden = entdecken || !genres.length;
  $('#genre').replaceChildren(new Option('Alle Genres', ''), ...genres.map(([nummer, name]) => new Option(name, nummer)));
  $('#genre').value = genre;
  $('#laenge').hidden = entdecken || typ === 'serie';
  $('#laenge').value = laenge;
  $('#heute').hidden = !merkliste || !vomTyp.some((t) => t.note === null);
  $('#filter').placeholder = suchtext;
  $('#filter').setAttribute('aria-label', suchtext);
  if ($('#filter').value !== filter) $('#filter').value = filter;
  $('#sortierung').value = wirksam;
  for (const wahl of $('#sortierung').options) wahl.disabled = merkliste && brauchtBewertung(wahl.value);
  for (const knopf of document.querySelectorAll('[data-typ]')) {
    knopf.setAttribute('aria-pressed', String(knopf.dataset.typ === typ));
  }
  for (const knopf of document.querySelectorAll('[data-ansicht]')) {
    knopf.setAttribute('aria-pressed', String(knopf.dataset.ansicht === ansicht));
    const anzahl = knopf.querySelector('span');
    const gesehen = knopf.dataset.ansicht === 'gesehen';
    if (anzahl) anzahl.textContent = geladen ? vomTyp.filter((t) => (t.note !== null) === gesehen).length : '';
  }
  $('#lieblinge').replaceChildren(...(entdecken && !filter.trim() ? zustand.schauspieler.map(personKnopf) : []));
  beendeEntdecken();
  if (entdecken && geladen) return zeichneEntdeckenTab();
  const karten = entdecken ? [] : waehleAus(liste, { typ, ansicht, sortierung: wirksam, filter, laenge, genre }).map((t) => karte(t));
  $('#raster').replaceChildren(...karten);
  if (geladen) $('#meldung').textContent = karten.length ? '' : leerText();
}

// --- Was schaue ich heute? ---

// Die Sammlung kennt nur das Jahr. Im laufenden Jahr entscheidet darum das genaue Datum von TMDB.
async function istErschienen(titel) {
  const jetzt = heute();
  const jahr = jetzt.slice(0, 4);
  if (titel.jahr !== jahr) return titel.jahr !== null && titel.jahr < jahr;
  if (!liesSchluessel().tmdb) return true;
  const infos = await infosZu(titel.id).catch(() => null);
  const datum = infos?.release_date || infos?.first_air_date;
  return !datum || datum <= jetzt;
}

async function schlageFuerHeuteVor() {
  const { liste, typ, filter, laenge, genre, offen } = zustand;
  const auswahl = waehleAus(liste, { typ, ansicht: 'merkliste', sortierung: 'name', filter, laenge, genre });
  // Was zu den eigenen Noten passt, kommt häufiger.
  for (const titel of mische(auswahl, { zuletzt: offen?.id, gewicht: baueGeschmack(liste) })) {
    if (await istErschienen(titel)) return oeffneDetail(titel);
  }
  $('#meldung').textContent = auswahl.length ? 'Von diesen Titeln ist noch keiner erschienen.' : leerText();
}

// --- Laden ---

async function lade() {
  const { github } = liesSchluessel();
  try {
    setze({ ...await (github ? ladeAlsBesitzer(github) : ladeAlsBesucher()), geladen: true });
    if (github) ladeFehlendeAngaben();
  } catch (fehler) {
    setze({ geladen: false });
    $('#meldung').textContent = fehler.message;
  }
}

const brauchtInfos = (titel) => !titel.genres || (!istSerie(titel) && !titel.laenge);

// Trailer, Länge und Genres, soweit sie fehlen. Was sich nicht laden lässt, bleibt undefined.
async function holeFehlendes(titel) {
  const [trailer, infos] = await Promise.allSettled([
    titel.trailer === undefined ? holeTrailer(liesSchluessel().tmdb, titel.id) : undefined,
    brauchtInfos(titel) ? infosZu(titel.id) : undefined,
  ]);
  return { trailer: trailer.value, ...(infos.value && filterAngaben(infos.value, istSerie(titel))) };
}

// Besucher haben keinen TMDB-Key. Darum stehen diese Angaben in der Sammlung,
// und der Besitzer trägt sie für ältere Titel beim Laden nach.
async function ladeFehlendeAngaben() {
  const { github } = liesSchluessel();
  const offene = zustand.liste.filter((t) => t.trailer === undefined || brauchtInfos(t));
  if (!offene.length) return;
  const gefunden = await Promise.all(offene.map(async (t) => [t.id, await holeFehlendes(t)]));
  try {
    const liste = await speichere(github, ergaenze(Object.fromEntries(gefunden)), 'chore: Trailer, Länge und Genres ergänzen');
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
  if (ansicht !== 'entdecken' || !geladen) return;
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
  $('#detail-aehnlich').replaceChildren();
  if (!liesSchluessel().tmdb) return;
  if (titel.note !== null) zeigeAehnliche(titel);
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

async function zeigeAehnliche(titel) {
  // Nebensache: Ohne Antwort fehlt nur dieser Abschnitt.
  const treffer = await empfehlungenZu(titel.id).catch(() => []);
  const aehnliche = waehleAehnliche(zustand.liste, treffer, baueGeschmack(zustand.liste));
  if (zustand.offen !== titel || !aehnliche.length) return;
  const karten = aehnliche.map((t) => {
    const gemerkt = zustand.liste.some((vorhanden) => vorhanden.id === t.id);
    return karte(t, `Ähnlich wie «${titel.name}»`, gemerkt ? 'auf der Merkliste' : '');
  });
  $('#detail-aehnlich').replaceChildren(element('h3', '', `Ähnlich wie «${titel.name}»`), element('ul', '', ...karten));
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
  ['#trailer', '#detail-infos', '#detail-beschreibung', '#detail-reihe', '#detail-aehnlich', '#detail-skalen', '#detail-staffeln', '#detail-kommentar', '#detail-fehler']
    .forEach((feld) => $(feld).replaceChildren());
  $('#ansehen').hidden = false;
  formular.hidden = true;
  $('#bearbeiten').hidden = true;
  $('#merken').hidden = true;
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

const liesSkalen = () =>
  Object.fromEntries(Object.keys(SKALEN)
    .map((name) => [name, Number(formular.elements[name].value)])
    .filter(([, wert]) => wert));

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

// grund: Warum ein Titel ausserhalb der Sammlung hier auftaucht, z. B. als Vorschlag.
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
  $('#merken').hidden = Boolean(vorhanden);
  $('#detail-skalen').replaceChildren(
    ...Object.entries(SKALEN).filter(([name]) => titel.skalen?.[name]).map(([name, text]) =>
      element('li', '', text, element('b', '', `${titel.skalen[name]} von ${SKALA_MAX}`))));
  $('#detail-staffeln').replaceChildren(
    ...(titel.staffeln ?? []).map((s) => element('li', '', `Staffel ${s.nummer}`, element('b', '', String(s.note)))));
  $('#ansehen').hidden = false;
  $('#bearbeiten').hidden = !besitzer;
  $('#bearbeiten').textContent = titel.note === null ? 'Schon gesehen, bewerten' : 'Bearbeiten';
  formular.hidden = true;
  formular.reset();
  $('#detail-fehler').textContent = '';
  formular.elements.note.value = titel.note ?? '';
  // Ohne Angabe bleibt «–» gewählt, das setzt reset().
  for (const [name, wert] of Object.entries(titel.skalen ?? {})) formular.elements[name].value = wert;
  formular.elements.gesehen.max = heute();
  formular.elements.gesehen.value = titel.gesehen ?? heute();
  formular.elements.kommentar.value = titel.kommentar;
  $('#loeschen').hidden = !vorhanden;
  zeigeTrailer(titel);
  zeigeInfos(titel);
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

// Holt auch Länge und Genres. Scheitert das, wird ohne sie gespeichert.
async function mitAngaben(titel) {
  const basis = await mitTrailer(titel);
  return ergaenze({ [titel.id]: await holeFehlendes(basis) })([basis])[0];
}

async function sichere(baueAenderung, nachricht) {
  const fehlerfeld = $('#detail-fehler');
  const knoepfe = [...document.querySelectorAll('#detail .knoepfe button')];
  fehlerfeld.textContent = '';
  knoepfe.forEach((k) => { k.disabled = true; });
  try {
    const liste = await speichere(liesSchluessel().github, await baueAenderung(), nachricht);
    $('#detail').close();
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
  const angaben = {
    note,
    gesehen: formular.elements.gesehen.value,
    kommentar: formular.elements.kommentar.value,
    staffeln: liesStaffeln(),
    skalen: liesSkalen(),
  };
  sichere(
    async () => bewerte(await mitAngaben(titel), angaben),
    `chore: ${titel.name} mit ${note} bewerten`,
  );
});
$('#merken').addEventListener('click', () => {
  const titel = zustand.offen;
  sichere(async () => merke(await mitAngaben(titel)), `chore: ${titel.name} merken`);
});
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
    ladeFehlendeAngaben();
  } catch (fehler) {
    schluesselFormular.querySelector('.fehler').textContent = fehler.message;
  }
});
$('#abmelden').addEventListener('click', () => {
  Object.values(SPEICHER).forEach((name) => localStorage.removeItem(name));
  $('#einrichten').close();
  setze({ ansicht: 'gesehen', filter: '' });
  lade();
});

// --- Bedienung ---

function stufe(name, wert, text, required = false) {
  const feld = element('input');
  Object.assign(feld, { type: 'radio', name, value: wert, required });
  return element('label', '', feld, text);
}
const zahlen = (bis) => Array.from({ length: bis }, (_, i) => String(i + 1));

$('#noten').append(...zahlen(10).map((n) => stufe('note', n, n, true)));
$('#skalen').append(...Object.entries(SKALEN).map(([name, text]) => {
  const ohne = stufe(name, '', '–');
  ohne.firstChild.defaultChecked = true;
  ohne.firstChild.setAttribute('aria-label', 'keine Angabe');
  return element('fieldset', '', element('legend', '', text),
    element('div', 'stufen', ohne, ...zahlen(SKALA_MAX).map((n) => stufe(name, n, n))));
}));
$('#sortierung').append(...Object.entries(SKALEN).map(([name, text]) => new Option(`${text} zuerst`, name)));
$('#filter').addEventListener('input', (e) => setze({ filter: e.target.value }));
$('#heute').addEventListener('click', schlageFuerHeuteVor);
$('#laenge').addEventListener('change', (e) => setze({ laenge: e.target.value }));
$('#genre').addEventListener('change', (e) => setze({ genre: e.target.value }));
$('#sortierung').addEventListener('change', (e) => setze({ sortierung: e.target.value }));
document.querySelectorAll('[data-typ]').forEach((k) =>
  k.addEventListener('click', () => setze({ typ: k.dataset.typ, laenge: '', genre: '', alleVorschlaege: false })));
document.querySelectorAll('[data-ansicht]').forEach((k) =>
  k.addEventListener('click', () => {
    const { ansicht } = k.dataset;
    // Im Tab «Entdecken» sucht das Feld bei TMDB, sonst in der Sammlung. Der Text gilt nicht für beides.
    const gleicheSuche = (ansicht === 'entdecken') === (zustand.ansicht === 'entdecken');
    setze({ ansicht, filter: gleicheSuche ? zustand.filter : '', laenge: '', genre: '', alleVorschlaege: false });
  }));
document.querySelectorAll('[data-schliessen]').forEach((k) =>
  k.addEventListener('click', () => k.closest('dialog').close()));

zeichne();
lade();
