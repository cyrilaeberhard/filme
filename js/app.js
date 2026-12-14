import { SKALA_MAX, SKALEN, bewerte, bewerteSchnell, brauchtBewertung, entferne, ergaenze, istSerie, merke, nachNote, stelleWiederHer, waehleAus } from './sammlung.js?v=20261214142531';
import { ladeAlsBesitzer, ladeAlsBesucher, speichere, speichereAbgelehnt, speichereImportiert, speichereSchauspieler } from './github.js?v=20261214142531';
import { bild } from './bild.js?v=20261214142531';
import { einmalProId } from './einmal.js?v=20261214142531';
import { element, knopf as neuerKnopf, schoenerUmbruch, stufe, zahlen } from './element.js?v=20261214142531';
import { beendeEntdecken, zeichneEntdecken } from './entdecken.js?v=20261214142531';
import { findeUniversum, reiheAusTmdb } from './reihen.js?v=20261214142531';
import { erstelleReihenansicht } from './reihenansicht.js?v=20261214142531';
import { bereiteInfosAuf, filterAngaben } from './infos.js?v=20261214142531';
import { lasseWiederZu, lehneAb } from './abgelehnt.js?v=20261214142531';
import { entmarkiere, markiere } from './schauspieler.js?v=20261214142531';
import { filmAusInfos, holeAnbieter, holeBekannte, holeBeliebtBei, holeEmpfehlungen, holeFilmografie, holeImKino, holeInfos, holeMerkmale, holeReihe, holeRollen, holeStaffelnummern, holeTeile, holeTrailer, holeWochentrend, sucheKandidaten, sucheNachArt, sucheReihen, sucheTitel } from './tmdb.js?v=20261214142531';
import { GENRES, hatGenre, vorhandeneGenres } from './genres.js?v=20261214142531';
import { baueGeschmack } from './geschmack.js?v=20261214142531';
import { trailerInhalt } from './trailer.js?v=20261214142531';
import { berechneVorschlaege, quelleAusPerson, quelleAusTitel, waehleAehnliche, waehleQuellen } from './vorschlaege.js?v=20261214142531';
import { erstelleAblage, ladeAlle } from './ablage.js?v=20261214142531';
import { erstelleChat } from './chat.js?v=20261214142531';
import { erstelleHinweis } from './hinweis.js?v=20261214142531';
import { liesEingabe } from './schnelleingabe.js?v=20261214142531';
import { liesStaffeln, zeichneStaffeln } from './staffeln.js?v=20261214142531';
import { baueTrends, waehleAnbieter } from './trends.js?v=20261214142531';
import { erstelleHeute, liesAbos } from './heute.js?v=20261214142531';
import { erstelleFilmografie, markierKnopf } from './person.js?v=20261214142531';
import { liesSchluessel, merkeSchluessel, vergissSchluessel } from './schluessel.js?v=20261214142531';
import { alsDatum, heute, infoText, typVon } from './text.js?v=20261214142531';
import { STUFEN, alsErstes, einordnungVon, ordneEin, spaeter, teileMerkliste } from './reihenfolge.js?v=20261214142531';
import { erstelleOrdnen, erstelleOrdnungsabschluss } from './ordnen.js?v=20261214142531';
import { bauePassung, ladeMerkmale } from './passung.js?v=20261214142531';
import { mitTiteln, nochOffen } from './importiert.js?v=20261214142531';
import { nimmTextEntgegen, zeichneImportiert } from './importansicht.js?v=20261214142531';
import { erstelleImport } from './import.js?v=20261214142531';
import { inGruppen } from './gruppen.js?v=20261214142531';
import { erstelleAbschluss, erstelleRueckblick } from './rueckblickansicht.js?v=20261214142531';
import { erstelleDuell, erstelleDuellabschluss } from './duell.js?v=20261214142531';
import { beginneDuelle, naechstesDuell } from './rangfolge.js?v=20261214142531';
import { zeichneTop } from './topansicht.js?v=20261214142531';
import { berechneAbzeichen } from './abzeichen.js?v=20261214142531';
import { erstelleQuiz } from './quiz.js?v=20261214142531';
import { baueStory, erstelleStory } from './story.js?v=20261214142531';
import { zeigeTopbild } from './topbild.js?v=20261214142531';
import { topTitel } from './topliste.js?v=20261214142531';
import { bewegeKopf, macheZiehbar } from './bewegung.js?v=20261214142531';
import { desTages, zeichneHeld } from './held.js?v=20261214142531';
import { erstelleSchritte } from './schritte.js?v=20261214142531';
import { liesZwischenstand, merkeZwischenstand, vergissZwischenstand } from './zwischenstand.js?v=20261214142531';

const $ = (auswahl) => document.querySelector(auswahl);
const HINWEIS_DAUER = 8000;
const ablage = erstelleAblage();
const ablageAbgelehnt = erstelleAblage();
const ablageImportiert = erstelleAblage();
const ABLAGEN = { liste: ablage, abgelehnt: ablageAbgelehnt, importiert: ablageImportiert };
const vonAllen = (lies) => Object.fromEntries(Object.entries(ABLAGEN).map(([feld, eine]) => [feld, lies(eine)]));
const setzeAlle = (daten) => Object.entries(ABLAGEN).forEach(([feld, eine]) => eine.setze(daten[feld]));
// Wohin sichere() schreibt.
const ZIELE = {
  sammlung: { ablage, speichere },
  abgelehnt: { ablage: ablageAbgelehnt, speichere: speichereAbgelehnt },
  importiert: { ablage: ablageImportiert, speichere: speichereImportiert },
};

let zustand = { liste: [], schauspieler: [], abgelehnt: [], importiert: [], merkmale: null, typ: 'film', ansicht: 'gesehen', sortierung: 'note', filter: '', laenge: '', genre: '', note: '', filterOffen: false, offen: null, geladen: false, vorschlaege: null, alleVorschlaege: false };
const setze = (aenderung) => {
  zustand = { ...zustand, ...aenderung };
  // Ist alles bestätigt, geht es dort weiter, wo die Titel gelandet sind.
  if (zustand.ansicht === 'importiert' && !nochOffen(zustand.importiert, zustand.liste).length) zustand = { ...zustand, ansicht: 'merkliste' };
  zeichne();
  if ('ansicht' in aenderung || 'liste' in aenderung) aktualisiereMerkmale();
  if (['ansicht', 'typ', 'liste', 'schauspieler', 'abgelehnt'].some((feld) => feld in aenderung)) aktualisiereVorschlaege();
};

// Zeigt den Stand der Ablage und merkt sich den bestätigten für den nächsten Besuch.
function uebernimm(aenderung = {}) {
  const stand = { ...aenderung, ...vonAllen((eine) => eine.stand()) };
  // Nur was sich wirklich geändert hat, sonst würden die Vorschläge unnötig neu berechnet.
  const neu = Object.entries(stand).filter(([feld, wert]) => JSON.stringify(wert) !== JSON.stringify(zustand[feld]));
  setze({ ...Object.fromEntries(neu), geladen: true });
  if (!liesSchluessel().github) return;
  merkeZwischenstand({ schauspieler: zustand.schauspieler, ...vonAllen((eine) => eine.bestaetigt()) });
}

// --- Darstellung ---


// auszug: Text auf der Karte, falls er nicht auch im Detail als Grund stehen soll.
function karte(titel, grund, auszug = grund ?? titel.kommentar, beiKlick = () => oeffneDetail(titel, grund)) {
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
  knopf.addEventListener('click', beiKlick);
  return element('li', '', knopf);
}

const istAbgelehnt = (titel) => zustand.abgelehnt.some((t) => t.id === titel.id);

function karteMitPassung(titel, note, platz) {
  const knoten = karte(titel);
  if (platz) {
    const marke = element('span', 'platz', String(platz));
    marke.setAttribute('role', 'img');
    marke.setAttribute('aria-label', `Platz ${platz}`);
    knoten.querySelector('.karte').firstElementChild.append(marke);
  }
  if (note === null) return knoten;
  const marke = element('span', 'passung', `passt ${Math.round(note)}/10`);
  marke.setAttribute('role', 'img');
  marke.setAttribute('aria-label', `Passt etwa ${Math.round(note)} von 10`);
  knoten.querySelector('.karte').firstElementChild.append(marke);
  return knoten;
}

// Ein Vorschlag lässt sich direkt auf der Karte ablehnen, ohne ihn zu öffnen.
function vorschlagsKarte(titel, grund) {
  const knoten = karte(titel, grund);
  const ablehnen = neuerKnopf('ablehnen', () => schalteInteresse(titel), '✕');
  ablehnen.title = 'Kein Interesse';
  ablehnen.setAttribute('aria-label', `Kein Interesse an ${titel.name}`);
  knoten.append(ablehnen);
  return knoten;
}

function leerText() {
  const art = zustand.typ === 'film' ? 'Filme' : 'Serien';
  if (zustand.filter.trim() || zustand.laenge || zustand.genre || zustand.note) return `Keine ${art} passen zu deiner Auswahl.`;
  return zustand.ansicht === 'gesehen' ? `Noch keine ${art} bewertet.` : `Keine ${art} auf der Merkliste.`;
}

const istMarkiert = (person) => zustand.schauspieler.some((p) => p.id === person.id);

const personKnopf = (person) => neuerKnopf(istMarkiert(person) ? 'person markiert' : 'person', () => oeffnePerson(person),
  istMarkiert(person) ? `★ ${person.name}` : person.name);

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
    uebernimm({ schauspieler });
  } catch (fehler) {
    fehlerfeld.textContent = `Nicht gespeichert. ${fehler.message}`;
  }
}

function zeichneEntdeckenTab() {
  const { liste, typ, filter, genre, alleVorschlaege } = zustand;
  zeichneEntdecken({
    raster: $('#raster'),
    melde: (text) => { $('#meldung').textContent = text; },
    daten: {
      infosZu,
      reiheZu,
      sucheReihen: reihenZu,
      sucheTitel: titelZu,
    },
    liste,
    typ,
    filter,
    genre,
    vorschlaege: offeneVorschlaege(),
    alleVorschlaege,
    heute: heute(),
    zeigeAlle: () => setze({ alleVorschlaege: true }),
    titelKarte: karte,
    vorschlagsKarte,
    oeffneReihe,
  });
}

// Eben Gemerktes oder Abgelehntes verschwindet sofort, auch wenn die neue Berechnung noch läuft.
function offeneVorschlaege() {
  const { vorschlaege, liste } = zustand;
  return vorschlaege && {
    ...vorschlaege,
    eintraege: vorschlaege.eintraege.filter(({ titel }) => !istAbgelehnt(titel) && !liste.some((t) => t.id === titel.id)),
  };
}

// Die Titel, aus denen die Kategorien der aktuellen Ansicht stammen.
function titelFuerGenres(vomTyp) {
  const { ansicht, typ, filter } = zustand;
  const vorschlaege = offeneVorschlaege();
  if (ansicht !== 'entdecken') return vomTyp.filter((t) => (t.note === null) === (ansicht === 'merkliste'));
  if (filter.trim() || vorschlaege?.typ !== typ) return [];
  return vorschlaege.eintraege.map((e) => e.titel);
}

// Häufige Kategorien zuerst. Ein zweiter Tipp auf die gewählte hebt sie auf.
function zeichneGenres(titel) {
  const { genre } = zustand;
  const anzahl = (nummer) => titel.filter((t) => hatGenre(t, nummer)).length;
  const genres = vorhandeneGenres(titel)
    .map(([nummer, name]) => [String(nummer), name, anzahl(nummer)])
    .sort((a, b) => b[2] - a[2]);
  const leiste = $('#genre');
  const fokus = leiste.contains(document.activeElement) ? document.activeElement.dataset.genre : null;
  leiste.hidden = !genres.length && !genre;
  leiste.replaceChildren(...[['', 'Alle', titel.length], ...genres].map(([nummer, name, zahl]) => {
    const wahl = neuerKnopf('klein', () => setze({ genre: nummer === genre ? '' : nummer }), `${name} `, element('span', '', String(zahl)));
    wahl.dataset.genre = nummer;
    wahl.setAttribute('aria-pressed', String(nummer === genre));
    return wahl;
  }));
  // Neu gezeichnete Knöpfe verlieren den Fokus, das stört bei Bedienung mit der Tastatur.
  if (fokus !== null) leiste.querySelector(`[data-genre="${fokus}"]`)?.focus({ preventScroll: true });
}

const SUCHTEXTE = { gesehen: 'In Gesehen suchen', merkliste: 'In Merkliste suchen', entdecken: 'Neue Titel suchen' };

// Ist das Filterfeld zu, zeigen kleine Knöpfe, was noch wirkt. Ein Tipp hebt es auf.
function zeichneAktive() {
  const { genre, laenge, note, filterOffen } = zustand;
  const aktive = [
    ['note', note && `Note ${note}`],
    ['genre', GENRES[genre]],
    ['laenge', laenge && $(`#laenge option[value="${laenge}"]`).textContent],
  ].filter(([, name]) => name);
  // Die Note lässt sich im Filterfeld nicht wählen, darum bleibt ihr Knopf auch dort stehen.
  $('#aktive').hidden = (filterOffen && !note) || !aktive.length;
  $('#aktive').replaceChildren(...aktive.map(([feld, name]) => {
    const wahl = neuerKnopf('klein', () => {
      setze({ [feld]: '' });
      $('#filterknopf').focus({ preventScroll: true });
    }, `${name} ✕`);
    wahl.setAttribute('aria-label', `Filter ${name} aufheben`);
    return wahl;
  }));
}

// Steht im Suchfeld ein Titel mit Note, z. B. «breaking bad 8», bietet die Seite an, ihn zu bewerten.
const getippteBewertung = () =>
  (zustand.geladen && liesSchluessel().github ? liesEingabe(zustand.filter) : null);

function zeichneBewerten() {
  const eingabe = getippteBewertung();
  $('#bewerten').hidden = !eingabe;
  if (eingabe) $('#bewerten').textContent = `«${eingabe.name}» mit ${eingabe.note} bewerten`;
}

// Besucher und der erste Besuch haben noch keine Merkmale, dann fehlt die Schätzung.
const ordnungshilfen = () => {
  const { liste, merkmale } = zustand;
  return {
    passung: merkmale ? bauePassung(liste, merkmale) : () => null,
    reiheVon: (titel) => merkmale?.[titel.id]?.reihe ?? null,
  };
};
const gemerkteVom = (titel) => titel.filter((t) => t.note === null);

// Die Plätze gelten für die ganze Merkliste, auch wenn ein Filter nur einen Teil davon zeigt.
function merklisteKarten(gewaehlte, vomTyp, mitAbschnitten) {
  const hilfen = ordnungshilfen();
  const alsKarte = (titel, platz) => karteMitPassung(titel, hilfen.passung(titel), platz);
  if (!mitAbschnitten) return gewaehlte.map((t) => alsKarte(t));
  const abschnitte = teileMerkliste(gemerkteVom(vomTyp), hilfen);
  return abschnitte.flatMap(({ name, titel, nummeriert }) => {
    const karten = titel.map((t, i) => [t, nummeriert && i + 1]).filter(([t]) => gewaehlte.includes(t)).map(([t, platz]) => alsKarte(t, platz));
    // Ist noch nichts eingeordnet, braucht es keine Überschrift.
    return karten.length && abschnitte.length > 1 ? [element('li', 'abschnitt', element('h2', '', name)), ...karten] : karten;
  });
}

// Findet die Suche hier nichts, zeigt sie, wo der Titel sonst steht. So muss ihn niemand nochmals tippen.
function zeichneAnderswo(leer) {
  const { liste, typ, ansicht, filter } = zustand;
  const orte = !leer || !filter.trim() ? [] : ['film', 'serie'].flatMap((art) => ['gesehen', 'merkliste'].map((wo) => ({
    typ: art,
    ansicht: wo,
    anzahl: waehleAus(liste, { typ: art, ansicht: wo, sortierung: 'name', filter }).length,
  }))).filter((ort) => ort.anzahl && (ort.typ !== typ || ort.ansicht !== ansicht));
  const geheZu = (ziel) => () => {
    setze({ ...ziel, laenge: '', genre: '', note: '', filterOffen: false, alleVorschlaege: false });
    $(`[data-ansicht=${ziel.ansicht}]`).focus({ preventScroll: true });
  };
  const wege = orte.map(({ anzahl, ...ziel }) => neuerKnopf('klein', geheZu(ziel),
    `${anzahl} ${ziel.ansicht === 'gesehen' ? 'in Gesehen' : 'auf der Merkliste'}${ziel.typ === typ ? '' : ` (${ziel.typ === 'film' ? 'Filme' : 'Serien'})`}`));
  const neu = leer && filter.trim().length >= 2 && liesSchluessel().github && !getippteBewertung()
    ? [neuerKnopf('klein haupt', geheZu({ ansicht: 'entdecken' }), `«${filter.trim()}» neu suchen`)] : [];
  $('#anderswo').replaceChildren(...wege, ...neu);
}

// Gibt es nur in der iPhone-App. Sie öffnet die Fotos, liest den Text und übergibt ihn wie beim Teilen.
const fotoauswahl = window.webkit?.messageHandlers?.fotos;
$('#fotos').addEventListener('click', () => fotoauswahl.postMessage(''));

// Steht nur über der ungefilterten Liste. Wer sucht, will Treffer sehen.
function zeichneStartbild(vomTyp) {
  const { ansicht, filter, laenge, genre, note, geladen } = zustand;
  const passt = geladen && !filter.trim() && !laenge && !genre && !note;
  const merkliste = ansicht === 'merkliste';
  const auswahl = !passt ? []
    : merkliste ? teileMerkliste(gemerkteVom(vomTyp), ordnungshilfen()).flatMap((a) => a.titel).slice(0, 1)
      : ansicht === 'gesehen' ? topTitel(vomTyp) : [];
  const titel = desTages(auswahl, heute());
  zeichneHeld($('#held'), {
    titel,
    zeile: merkliste ? 'Als Nächstes' : 'Aus meinen Besten',
    oeffne: () => oeffneDetail(titel),
    // Besucher haben keinen Key, dann dient das Bild des Trailers.
    holeHintergrund: async () => (liesSchluessel().tmdb ? (await infosZu(titel.id)).backdrop_path ?? null : null),
  });
}

// Nach Noten sortiert bekommt jede Note ihren eigenen Abschnitt.
function notenKarten(titel) {
  const noten = [...new Set(titel.map((t) => t.note))];
  return noten.flatMap((note) => {
    const gleiche = titel.filter((t) => t.note === note);
    const kopf = element('h2', '', element('span', 'unsichtbar', 'Note '), String(note));
    return [element('li', 'abschnitt notenkopf', kopf, element('span', 'info', `${gleiche.length} Titel`)), ...gleiche.map((t) => karte(t))];
  });
}

function zeichne() {
  const { liste, typ, ansicht, sortierung, filter, laenge, genre, note, geladen } = zustand;
  const entdecken = ansicht === 'entdecken';
  const importiert = ansicht === 'importiert';
  const top = ansicht === 'top';
  const offeneFunde = nochOffen(zustand.importiert, liste);
  const vomTyp = liste.filter((t) => typVon(t) === typ);
  const merkliste = ansicht === 'merkliste';
  // Auf der Merkliste gibt es keine Noten. Dort gilt die eigene Reihenfolge.
  const wirksam = merkliste && brauchtBewertung(sortierung) ? 'note' : sortierung;

  const suchtext = SUCHTEXTE[ansicht];
  const kannTippen = !entdecken && liesSchluessel().github;

  $('[data-ansicht=entdecken]').hidden = !liesSchluessel().github;
  $('[data-ansicht=importiert]').hidden = !liesSchluessel().github || !offeneFunde.length;
  // Importiertes zeigt Filme und Serien zusammen. Suche und Filter gibt es dort nicht.
  $('.suche').hidden = importiert || top;
  $('#fotos').hidden = !fotoauswahl || !liesSchluessel().github || ansicht === 'gesehen' || top;
  zeichneBewerten();
  zeichneStartbild(vomTyp);
  $('#sortierung').hidden = entdecken;
  zeichneGenres(titelFuerGenres(vomTyp));
  // In «Entdecken» gibt es nur Kategorien. Ohne sie wäre das Filterfeld leer.
  const ohneFilter = entdecken && $('#genre').hidden;
  $('#filterknopf').hidden = ohneFilter;
  $('#filterknopf').setAttribute('aria-expanded', String(zustand.filterOffen));
  $('#filterfeld').hidden = importiert || top || ohneFilter || !zustand.filterOffen;
  zeichneAktive();
  $('#laenge').hidden = entdecken || typ === 'serie';
  $('#laenge').value = laenge;
  $('#heute').hidden = !merkliste || !vomTyp.some((t) => t.note === null);
  const ungeordnete = vomTyp.filter((t) => t.note === null && !t.stufe).length;
  $('#ordnen').hidden = !merkliste || !geladen || !liesSchluessel().github || !ungeordnete;
  $('#ordnen').textContent = `${ungeordnete} einordnen`;
  $('#rueckblick').hidden = ansicht !== 'gesehen' || !geladen || !liesSchluessel().github;
  $('#heute').textContent = typ === 'film' ? 'Film für heute' : 'Serie für heute';
  $('#filter').placeholder = kannTippen ? 'Suchen oder «Dune 8»' : suchtext;
  $('#filter').setAttribute('aria-label', kannTippen ? `${suchtext} oder Titel mit Note eingeben` : suchtext);
  if ($('#filter').value !== filter) $('#filter').value = filter;
  $('#sortierung').value = wirksam;
  for (const wahl of $('#sortierung').options) wahl.disabled = merkliste && brauchtBewertung(wahl.value) && wahl.value !== 'note';
  $('#sortierung [value=note]').textContent = merkliste ? 'Meine Reihenfolge' : 'Beste zuerst';
  for (const knopf of document.querySelectorAll('[data-typ]')) {
    knopf.setAttribute('aria-pressed', String(knopf.dataset.typ === typ));
  }
  for (const knopf of document.querySelectorAll('[data-ansicht]')) {
    knopf.setAttribute('aria-pressed', String(knopf.dataset.ansicht === ansicht));
    const anzahl = knopf.querySelector('span');
    const gesehen = knopf.dataset.ansicht === 'gesehen';
    if (anzahl) anzahl.textContent = geladen ? vomTyp.filter((t) => (t.note !== null) === gesehen).length : '';
  }
  $('[data-ansicht=importiert] span').textContent = offeneFunde.length;
  $('#lieblinge').replaceChildren(...(entdecken && !filter.trim() ? zustand.schauspieler.map(personKnopf) : []));
  beendeEntdecken();
  const nachNoten = ansicht === 'gesehen' && wirksam === 'note' && !filter.trim();
  $('#raster').classList.toggle('nachnoten', nachNoten);
  zeichneAnderswo(false);
  if (importiert && geladen) {
    $('#meldung').textContent = '';
    return zeichneImportiert({ raster: $('#raster'), funde: offeneFunde.map(mitTiteln), karte: (titel, beiKlick) => karte(titel, '', '', beiKlick), uebernimm: importe.uebernimm, verwirf: importe.verwirfFunde });
  }
  if (top && geladen) return zeichneTopTab(vomTyp.filter((t) => t.note !== null));
  if (entdecken && geladen) return zeichneEntdeckenTab();
  const gewaehlte = entdecken ? [] : waehleAus(liste, { typ, ansicht, sortierung: merkliste && wirksam === 'note' ? 'datum' : wirksam, filter, laenge, genre, note });
  const karten = merkliste ? merklisteKarten(gewaehlte, vomTyp, wirksam === 'note') : nachNoten ? notenKarten(gewaehlte) : gewaehlte.map((t) => karte(t));
  $('#raster').replaceChildren(...karten);
  if (geladen) $('#meldung').textContent = karten.length || getippteBewertung() ? '' : leerText();
  zeichneAnderswo(geladen && !karten.length);
}

// --- Top ---

// Fällt eine Liste aus, fehlt nur sie. Erst wenn gar nichts kommt, gibt es eine Fehlermeldung.
const trendsVon = einmalProId(async (kennung) => {
  const [typ, abos] = JSON.parse(kennung);
  const { tmdb } = liesSchluessel();
  const beiAnbietern = holeAnbieter(tmdb, typ).then((anbieter) => Promise.all(waehleAnbieter(anbieter, abos).map(async ({ id, name }) =>
    ({ name: `Beliebt bei ${name}`, treffer: await holeBeliebtBei(tmdb, typ, id, heute()) }))));
  const antworten = await Promise.allSettled([
    holeWochentrend(tmdb, typ, heute()).then((treffer) => [{ name: 'Top 10 diese Woche', treffer }]),
    typ === 'film' ? holeImKino(tmdb, heute()).then((treffer) => [{ name: 'Gerade im Kino', treffer }]) : [],
    beiAnbietern,
  ]);
  if (antworten[0].status === 'rejected') throw antworten[0].reason;
  return antworten.flatMap((a) => a.value ?? []);
});
const ladeTrends = async (typ) =>
  baueTrends(await trendsVon(JSON.stringify([typ, liesAbos()])), { liste: zustand.liste, istAbgelehnt });

function trendKarte(titel) {
  const vorhanden = zustand.liste.find((t) => t.id === titel.id);
  return karte(vorhanden ?? titel, 'Gerade angesagt', vorhanden?.note === null ? 'auf der Merkliste' : '');
}

function zeichneTopTab(bewertet) {
  const { typ, merkmale } = zustand;
  const mitTrends = Boolean(liesSchluessel().tmdb);
  $('#meldung').textContent = bewertet.length || mitTrends ? '' : `Noch keine ${typ === 'film' ? 'Filme' : 'Serien'} bewertet.`;
  const offenesDuell = liesSchluessel().github && naechstesDuell(beginneDuelle(bewertet));
  zeichneTop({
    raster: $('#raster'),
    liste: bewertet,
    typ,
    jahr: heute().slice(0, 4),
    wertungVon: (titel) => merkmale?.[titel.id]?.wertung ?? null,
    karte: (titel, text) => karte(titel, undefined, text),
    trendKarte,
    ladeTrends: mitTrends ? () => ladeTrends(typ) : null,
    zeigeNote: (note) => {
      setze({ ansicht: 'gesehen', note });
      $('#aktive button')?.focus({ preventScroll: true });
      window.scrollTo(0, 0);
    },
    duell: offenesDuell
      ? () => oeffneSpiel('Duell', 'Kläre die Reihenfolge bei gleicher Note.', erstelleDuell(bewertet.toSorted(nachNote))) : null,
    story: () => oeffneSpiel(typ === 'film' ? 'Film-Story' : 'Serien-Story', '', erstelleStory(baueStory(bewertet, typ))),
    quiz: () => oeffneSpiel('Quiz', 'Kennst du meinen Geschmack? Es wird immer schwieriger.', erstelleQuiz(bewertet, typ)),
    abzeichen: berechneAbzeichen(zustand.liste),
    teile: () => oeffneTopbild(topTitel(bewertet)),
  });
}

function oeffneSpiel(name, info, zeige) {
  const eintrag = { name };
  betrete(() => {
    beginneAnsicht(eintrag, info);
    zeige($('#detail-reihe'));
  });
}

function oeffneTopbild(titel) {
  const eintrag = { name: `Meine Top ${titel.length} ${zustand.typ === 'film' ? 'Filme' : 'Serien'}` };
  betrete(async () => {
    beginneAnsicht(eintrag, 'Bild wird gemalt …');
    const gilt = () => zustand.offen === eintrag && $('#detail').open;
    try {
      await zeigeTopbild($('#detail-reihe'), titel, eintrag.name, gilt);
      if (gilt()) $('#detail-info').textContent = 'Zum Verschicken oder Posten.';
    } catch {
      if (gilt()) $('#detail-info').textContent = 'Das Bild lässt sich hier nicht malen.';
    }
  });
}

// --- Was schaue ich heute? ---

async function zeigeHeute(eintrag) {
  beginneAnsicht(eintrag, 'Wird ausgesucht …');
  const gilt = () => zustand.offen === eintrag;
  await eintrag.zeige($('#detail-reihe'), gilt);
  if (gilt()) $('#detail-info').textContent = 'Nur drei zur Wahl. Tippe an, worauf du Lust hast.';
}

function oeffneHeute() {
  const { typ } = zustand;
  const zeige = erstelleHeute({
    typ,
    liste: () => zustand.liste,
    holeInfos: (id) => (liesSchluessel().tmdb ? infosZu(id) : null),
    heute: heute(),
    karte: (titel, angaben) => karte(titel, undefined, angaben),
  });
  const eintrag = { name: $('#heute').textContent, zeige };
  betrete(() => zeigeHeute(eintrag));
}

// --- Laden ---

async function lade() {
  const { github } = liesSchluessel();
  const zwischenstand = github ? liesZwischenstand() : null;
  if (zwischenstand) {
    setzeAlle(zwischenstand);
    uebernimm({ schauspieler: zwischenstand.schauspieler });
  }
  try {
    const daten = await ladeAlle(ABLAGEN, () => (github ? ladeAlsBesitzer(github) : ladeAlsBesucher()));
    uebernimm({ schauspieler: daten.schauspieler });
    if (github) beginneAlsBesitzer();
  } catch (fehler) {
    if (zwischenstand) {
      erstelleHinweis($('#hinweise')).zeige(`Stand vom letzten Besuch. ${fehler.message}`, { schliessbar: true });
      return;
    }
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
    const aenderung = ergaenze(Object.fromEntries(gefunden));
    await ablage.sichere(aenderung, () => speichere(github, aenderung, 'chore: Trailer, Länge und Genres ergänzen'));
    uebernimm();
  } catch {
    // Nebensache: Der nächste Seitenaufruf versucht es wieder.
  }
}

// --- Vorschläge ---

const empfehlungenZu = einmalProId((id) => holeEmpfehlungen(liesSchluessel().tmdb, id, heute()));
const rollenVon = {
  film: einmalProId((id) => holeRollen(liesSchluessel().tmdb, id, 'film', heute())),
  serie: einmalProId((id) => holeRollen(liesSchluessel().tmdb, id, 'serie', heute())),
};
const reiheZu = einmalProId(async (id) => reiheAusTmdb(await holeReihe(liesSchluessel().tmdb, id)));
const titelZu = einmalProId((begriff) => sucheTitel(liesSchluessel().tmdb, begriff, heute()));
const reihenZu = einmalProId((begriff) => sucheReihen(liesSchluessel().tmdb, begriff));
const filmografieVon = einmalProId((id) => holeFilmografie(liesSchluessel().tmdb, id, heute()));
const infosZu = einmalProId((id) => holeInfos(liesSchluessel().tmdb, id));

const ohneAbgelehnte = (treffer) => treffer.filter(({ titel }) => !istAbgelehnt(titel));

async function aktualisiereVorschlaege() {
  const { ansicht, typ, liste, schauspieler, abgelehnt, geladen } = zustand;
  if (ansicht !== 'entdecken' || !geladen) return;
  const ergebnisse = await Promise.allSettled([
    ...waehleQuellen(liste, typ).map(async (titel) => quelleAusTitel(titel, ohneAbgelehnte(await empfehlungenZu(titel.id)))),
    ...schauspieler.map(async (person) => quelleAusPerson(person, ohneAbgelehnte(await rollenVon[typ](person.id)))),
  ]);
  const veraltet = zustand.liste !== liste || zustand.schauspieler !== schauspieler
    || zustand.abgelehnt !== abgelehnt || zustand.typ !== typ;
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

// --- Schon gesehen? ---

const seiteVon = einmalProId((id) => {
  const [typ, seite] = id.split(' ');
  return holeBekannte(liesSchluessel().tmdb, typ, seite, heute());
});
const teileVon = einmalProId((id) => holeTeile(liesSchluessel().tmdb, id, heute()));

// Nebensache: Was nicht lädt, fehlt nur in der Auswahl.
function ladeFuerRueckblick(typ, nimmAuf) {
  zustand.schauspieler.forEach((person) =>
    rollenVon[typ](person.id).then((treffer) => nimmAuf(treffer, 'person', `mit ${person.name}`), () => {}));
  if (typ === 'serie') return;
  const reihen = new Set();
  inGruppen(zustand.liste.filter((t) => t.note !== null && !istSerie(t)), 6, async (titel) => {
    const reihe = await infosZu(titel.id).then((d) => d.belongs_to_collection, () => null);
    if (!reihe || reihen.has(reihe.id)) return;
    reihen.add(reihe.id);
    nimmAuf(await teileVon(reihe.id).catch(() => []), 'reihe', `Gleiche Reihe wie «${titel.name}»`);
  });
}

function oeffneRueckblick() {
  const { typ } = zustand;
  const zeige = erstelleRueckblick({
    typ,
    liste: () => zustand.liste,
    istAbgelehnt,
    holeSeite: (seite) => seiteVon(`${typ} ${seite}`),
    ladeWeitere: (nimmAuf) => ladeFuerRueckblick(typ, nimmAuf),
    suche: (begriff, sprache, art) => sucheNachArt(liesSchluessel().tmdb, begriff, heute(), sprache, art),
  });
  const eintrag = { name: 'Schon gesehen?' };
  betrete(() => {
    beginneAnsicht(eintrag, typ === 'film' ? 'Kennst du den Film? Tippe deine Note an.' : 'Kennst du die Serie? Tippe deine Note an.');
    zeige($('#detail-reihe'));
  });
}
$('#rueckblick').addEventListener('click', oeffneRueckblick);

// --- Merkliste ordnen ---

$('#ordnen').addEventListener('click', () => {
  const { liste, typ } = zustand;
  const hilfen = ordnungshilfen();
  const offene = gemerkteVom(liste).filter((t) => typVon(t) === typ && !t.stufe);
  const zeige = erstelleOrdnen({
    titel: teileMerkliste(offene, hilfen).flatMap((abschnitt) => abschnitt.titel),
    passung: hilfen.passung,
    holeBeschreibung: async (titel) => (await infosZu(titel.id)).overview,
  });
  const eintrag = { name: 'Merkliste einordnen' };
  betrete(() => {
    beginneAnsicht(eintrag, typ === 'film' ? 'Wann willst du den Film schauen?' : 'Wann willst du die Serie schauen?');
    zeige($('#detail-reihe'));
  });
});

// Im Detail eines gemerkten Titels: nach vorne holen oder die Stufe ändern.
function zeichnePlatz(titel) {
  const aendere = (text, sofort) => sichere({
    titel,
    text: `«${titel.name}» ${text}`,
    nachricht: `chore: ${titel.name} auf der Merkliste einordnen`,
    sofort,
    umkehr: ordneEin({ [titel.id]: einordnungVon(titel) }),
  });
  const stufen = Object.entries(STUFEN).map(([stufe, name]) => {
    const wahl = neuerKnopf('klein', () => aendere(`steht jetzt unter «${name}».`, ordneEin({ [titel.id]: { stufe } })), name);
    wahl.setAttribute('aria-pressed', String(titel.stufe === stufe));
    wahl.disabled = titel.stufe === stufe;
    return wahl;
  });
  $('#detail-platz').replaceChildren(
    neuerKnopf('klein haupt', () => aendere('kommt als Erstes.', alsErstes(titel.id)), 'Als Erstes schauen'),
    ...(titel.stufe === 'bald' ? [neuerKnopf('klein', () => aendere('kommt später.', spaeter(titel.id)), 'Später')] : []),
    ...stufen);
}

// --- Titel ansehen und bewerten ---

const betrete = erstelleSchritte($('#detail'), (tiefe) => { $('#zurueck').hidden = tiefe < 2; });
const oeffneDetail = (titel, grund) => betrete(() => zeigeDetail(titel, grund));
const oeffnePerson = (person) => betrete(() => zeigePerson(person));
const oeffneReihe = (eintrag) => betrete(() => zeigeReiheAllein(eintrag));

const formular = $('#bewertung');

const zeichneTrailer = (titel) => $('#trailer').replaceChildren(...trailerInhalt(titel));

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
  const aehnliche = waehleAehnliche(zustand.liste, ohneAbgelehnte(treffer), baueGeschmack(zustand.liste));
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

// Leert den Dialog für eine Ansicht, die keinen einzelnen Titel zeigt.
function beginneAnsicht(eintrag, info) {
  zustand = { ...zustand, offen: eintrag };
  $('#detail-name').textContent = schoenerUmbruch(eintrag.name);
  $('#detail-info').textContent = info;
  ['#trailer', '#detail-platz', '#detail-infos', '#detail-beschreibung', '#detail-reihe', '#detail-aehnlich', '#detail-skalen', '#detail-staffeln', '#detail-kommentar', '#detail-fehler']
    .forEach((feld) => $(feld).replaceChildren());
  $('#ansehen').hidden = false;
  ['#bewertung', '#bearbeiten', '#merken', '#vergessen', '#ablehnen', '#schnellnote'].forEach((feld) => { $(feld).hidden = true; });
  if (!$('#detail').open) $('#detail').showModal();
  $('.spalten').hidden = true;
  $('#detail').scrollTop = 0;
}

async function zeigePerson(person) {
  beginneAnsicht(person, 'Filme werden geladen …');
  const stern = markierKnopf({ istMarkiert: () => istMarkiert(person), schalte: () => schalteSchauspieler(person) });
  $('#detail-reihe').replaceChildren(stern);
  try {
    const titel = await filmografieVon(person.id);
    if (zustand.offen !== person) return;
    $('#detail-info').textContent = titel.length ? 'Die bekanntesten zuerst.' : 'TMDB kennt keine Filme oder Serien.';
    $('#detail-reihe').append(erstelleFilmografie({
      titel, liste: zustand.liste, karte: (t, stand) => karte(t, `Mit ${person.name}`, stand),
    }));
  } catch (fehler) {
    if (zustand.offen !== person) return;
    $('#detail-info').textContent = '';
    $('#detail-fehler').textContent = `Die Filme lassen sich nicht laden. ${fehler.message}`;
  }
}

// Eine Reihe ohne bestimmten Film öffnen, aus dem Tab «Entdecken».
async function zeigeReiheAllein(eintrag) {
  beginneAnsicht(eintrag, 'Reihe wird geladen …');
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

const liesSkalen = () =>
  Object.fromEntries(Object.keys(SKALEN)
    .map((name) => [name, Number(formular.elements[name].value)])
    .filter(([, wert]) => wert));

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
function zeigeDetail(gewaehlt, grund) {
  const vorhanden = zustand.liste.find((t) => t.id === gewaehlt.id);
  const titel = vorhanden ?? gewaehlt;
  const besitzer = Boolean(liesSchluessel().github);
  const gesehen = titel.gesehen && `gesehen am ${alsDatum(titel.gesehen)}`;
  const note = titel.note !== null && `Note ${titel.note}`;

  zustand = { ...zustand, offen: titel };
  $('#detail-name').textContent = schoenerUmbruch(titel.name);
  $('#detail-info').textContent = [infoText(titel), note, gesehen].filter(Boolean).join(', ');
  $('#detail-kommentar').textContent = (!vorhanden && grund) || (titel.kommentar && `Kommentar: ${titel.kommentar}`);
  $('#merken').hidden = Boolean(vorhanden);
  $('#vergessen').hidden = !besitzer || !vorhanden || vorhanden.note !== null;
  if (besitzer && vorhanden?.note === null) zeichnePlatz(vorhanden);
  else $('#detail-platz').replaceChildren();
  $('#ablehnen').hidden = Boolean(vorhanden) || !besitzer;
  $('#ablehnen').textContent = istAbgelehnt(titel) ? 'Wieder vorschlagen' : 'Kein Interesse';
  $('#detail-skalen').replaceChildren(
    ...Object.entries(SKALEN).filter(([name]) => titel.skalen?.[name]).map(([name, text]) =>
      element('li', '', text, element('b', '', `${titel.skalen[name]} von ${SKALA_MAX}`))));
  $('#detail-staffeln').replaceChildren(
    ...(titel.staffeln ?? []).map((s) => element('li', '', `Staffel ${s.nummer}`, element('b', '', String(s.note)))));
  $('#ansehen').hidden = false;
  $('#schnellnote').hidden = !besitzer || titel.note !== null;
  $('#bearbeiten').hidden = !besitzer;
  $('#bearbeiten').textContent = titel.note === null ? 'Ausführlich bewerten' : 'Bearbeiten';
  formular.hidden = true;
  formular.reset();
  $('#detail-fehler').textContent = '';
  formular.elements.note.value = titel.note ?? '';
  // Ohne Angabe bleibt «–» gewählt, das setzt reset().
  for (const [name, wert] of Object.entries(titel.skalen ?? {})) formular.elements[name].value = wert;
  formular.elements.gesehen.max = heute();
  formular.elements.gesehen.value = titel.gesehen ?? (titel.note === null ? heute() : '');
  formular.elements.kommentar.value = titel.kommentar;
  $('#loeschen').hidden = !vorhanden;
  $('.spalten').hidden = false;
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

// Zeigt die Änderung sofort und speichert im Hintergrund.
// baueAenderung: was gespeichert wird, falls dafür zuerst noch Angaben von TMDB nötig sind.
// erledigt: läuft, sobald die Änderung gespeichert ist.
// umkehr: die Gegenänderung für «Rückgängig», sonst kommt der vorherige Titel zurück.
function sichere({ titel, text, nachricht, sofort, baueAenderung = () => sofort, umkehr, umkehrbar = true, ziel = 'sammlung', erledigt = () => {} }) {
  const { github } = liesSchluessel();
  const vorher = zustand.liste.find((t) => t.id === titel.id);
  const hinweis = erstelleHinweis($('#hinweise'));
  const nimmZurueck = () => sichere({
    titel,
    text: `«${titel.name}»: rückgängig gemacht.`,
    nachricht: `chore: Änderung an ${titel.name} rückgängig machen`,
    sofort: umkehr ?? stelleWiederHer(titel.id, vorher),
    umkehrbar: false,
    ziel,
  });
  const versuche = async () => {
    hinweis.zeige(`${text} Wird gespeichert …`);
    const lauf = ZIELE[ziel].ablage.sichere(sofort, async () => ZIELE[ziel].speichere(github, await baueAenderung(), nachricht));
    uebernimm();
    try {
      await lauf;
      erledigt();
      hinweis.zeige(text, { dauer: HINWEIS_DAUER, aktionen: umkehrbar ? [['Rückgängig', nimmZurueck]] : [] });
    } catch (fehler) {
      hinweis.zeige(`${text} Nicht gespeichert. ${fehler.message}`, { aktionen: [['Nochmals', versuche]], schliessbar: true });
    }
    uebernimm();
  };
  $('#detail').close();
  versuche();
}

function schalteInteresse(titel) {
  const ablehnung = lehneAb(titel);
  const zulassung = lasseWiederZu(titel.id);
  const warAbgelehnt = istAbgelehnt(titel);
  sichere({
    titel,
    text: `«${titel.name}» wird ${warAbgelehnt ? 'wieder' : 'nicht mehr'} vorgeschlagen.`,
    nachricht: `chore: ${titel.name} ${warAbgelehnt ? 'wieder vorschlagen' : 'nicht mehr vorschlagen'}`,
    sofort: warAbgelehnt ? zulassung : ablehnung,
    umkehr: warAbgelehnt ? ablehnung : zulassung,
    ziel: 'abgelehnt',
  });
}

// Wer eine Note nur ändert, hat den Titel nicht unbedingt heute gesehen. Das alte Datum bleibt darum.
function bewerteDirekt(titel, note) {
  const vorhanden = zustand.liste.find((t) => t.id === titel.id);
  const datum = vorhanden?.note ? vorhanden.gesehen : heute();
  const bisher = vorhanden?.note ? `, bisher ${vorhanden.note}` : '';
  sichere({
    titel,
    text: `«${titel.name}» (${infoText(titel)}) mit ${note} bewertet${bisher}.`,
    nachricht: `chore: ${titel.name} mit ${note} bewerten`,
    sofort: bewerteSchnell(titel, note, datum),
    baueAenderung: async () => bewerteSchnell(await mitAngaben(titel), note, datum),
  });
}

formular.addEventListener('submit', (ereignis) => {
  ereignis.preventDefault();
  const titel = zustand.offen;
  const note = Number(formular.elements.note.value);
  const angaben = {
    note,
    gesehen: formular.elements.gesehen.value || null,
    kommentar: formular.elements.kommentar.value,
    staffeln: liesStaffeln(),
    skalen: liesSkalen(),
  };
  try {
    sichere({
      titel,
      text: `«${titel.name}» mit ${note} bewertet.`,
      nachricht: `chore: ${titel.name} mit ${note} bewerten`,
      sofort: bewerte(titel, angaben),
      baueAenderung: async () => bewerte(await mitAngaben(titel), angaben),
    });
  } catch (fehler) {
    $('#detail-fehler').textContent = `Nicht gespeichert. ${fehler.message}`;
  }
});
$('#ablehnen').addEventListener('click', () => schalteInteresse(zustand.offen));
$('#merken').addEventListener('click', () => {
  const titel = zustand.offen;
  sichere({
    titel,
    text: `«${titel.name}» ist auf der Merkliste.`,
    nachricht: `chore: ${titel.name} merken`,
    sofort: merke(titel),
    baueAenderung: async () => merke(await mitAngaben(titel)),
  });
});
$('#bearbeiten').addEventListener('click', () => {
  const titel = zustand.offen;
  betrete(() => bearbeite(titel));
  (formular.querySelector('[name=note]:checked') ?? formular.elements.note[0]).focus();
});
// Ohne das liefe der Ton nach dem Schliessen weiter. Das Ereignis kommt verzögert:
// Ist schon der nächste Titel offen, gehört der Trailer zu ihm.
$('#detail').addEventListener('close', () => {
  if ($('#detail').open) return;
  $('#trailer').replaceChildren();
  schliesseRueckblickAb();
  schliesseOrdnenAb();
  schliesseDuellAb();
});
// Ohne Nachfrage, denn «Rückgängig» holt den Titel zurück.
$('#vergessen').addEventListener('click', () => {
  const titel = zustand.offen;
  // Sonst käme ein eben bestätigter Import wieder in die Vorschau.
  importe.raeumeAuf();
  sichere({
    titel,
    text: `«${titel.name}» ist nicht mehr auf der Merkliste.`,
    nachricht: `chore: ${titel.name} von der Merkliste nehmen`,
    sofort: entferne(titel.id),
  });
});
$('#loeschen').addEventListener('click', () => {
  const titel = zustand.offen;
  if (!confirm(`«${titel.name}» aus der Sammlung löschen?`)) return;
  sichere({
    titel,
    text: `«${titel.name}» gelöscht.`,
    nachricht: `chore: ${titel.name} löschen`,
    sofort: entferne(titel.id),
  });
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
    merkeSchluessel({ github, tmdb });
    $('#einrichten').close();
    setzeAlle(daten);
    uebernimm({ schauspieler: daten.schauspieler });
    beginneAlsBesitzer();
  } catch (fehler) {
    schluesselFormular.querySelector('.fehler').textContent = fehler.message;
  }
});
$('#abmelden').addEventListener('click', () => {
  vergissSchluessel();
  $('#einrichten').close();
  vergissZwischenstand();
  setze({ ansicht: 'gesehen', filter: '', genre: '', note: '' });
  lade();
});

// --- Bedienung ---


$('#schnellnoten').append(...zahlen(10).map((n) => {
  const wahl = neuerKnopf('', () => bewerteDirekt(zustand.offen, Number(n)), n);
  wahl.setAttribute('aria-label', `Note ${n} von 10 speichern`);
  return wahl;
}));
$('#noten').append(...zahlen(10).map((n) => stufe('note', n, n, true)));
$('#skalen').append(...Object.entries(SKALEN).map(([name, text]) => {
  const ohne = stufe(name, '', '–');
  ohne.firstChild.defaultChecked = true;
  ohne.firstChild.setAttribute('aria-label', 'keine Angabe');
  return element('fieldset', '', element('legend', '', text),
    element('div', 'stufen', ohne, ...zahlen(SKALA_MAX).map((n) => stufe(name, n, n))));
}));
$('#sortierung').append(...Object.entries(SKALEN).map(([name, text]) => new Option(`${text} zuerst`, name)));
$('#filter').addEventListener('input', (e) => {
  setze({ filter: e.target.value });
  // Beim Suchen fällt das Startbild weg. Ohne das läge das Suchfeld plötzlich oberhalb des Bildschirms.
  window.scrollTo(0, 0);
});
$('#filterknopf').addEventListener('click', () => setze({ filterOffen: !zustand.filterOffen }));
$('#heute').addEventListener('click', oeffneHeute);
$('#laenge').addEventListener('change', (e) => setze({ laenge: e.target.value }));
$('#sortierung').addEventListener('change', (e) => setze({ sortierung: e.target.value }));
// Blendet beim Wechsel des Bereichs weich über, wo der Browser das kann und niemand weniger Bewegung wünscht.
function wechsle(aenderung) {
  // Die Kopfzeile ist auch weiter unten erreichbar. Ein neuer Bereich beginnt trotzdem oben.
  window.scrollTo(0, 0);
  const ruhig = !document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (ruhig) setze(aenderung);
  // Wer schnell weitertippt, bricht die Überblendung ab. Das ist kein Fehler.
  else document.startViewTransition(() => setze(aenderung)).ready.catch(() => {});
}
document.querySelectorAll('[data-typ]').forEach((k) =>
  k.addEventListener('click', () => wechsle({ typ: k.dataset.typ, laenge: '', genre: '', note: '', alleVorschlaege: false })));
document.querySelectorAll('[data-ansicht]').forEach((k) =>
  k.addEventListener('click', () => {
    const { ansicht } = k.dataset;
    // Im Tab «Entdecken» sucht das Feld bei TMDB, sonst in der Sammlung. Der Text gilt nicht für beides.
    const gleicheSuche = ansicht !== 'top' && (ansicht === 'entdecken') === (zustand.ansicht === 'entdecken');
    wechsle({ ansicht, filter: gleicheSuche ? zustand.filter : '', laenge: '', genre: '', note: '', filterOffen: false, alleVorschlaege: false });
  }));
$('#zurueck').addEventListener('click', () => history.back());
// Ein Klick neben den Dialog schliesst ihn, ausser beim Ausfüllen der Bewertung.
$('#detail').addEventListener('click', (e) => {
  const { left, right, top, bottom } = $('#detail').getBoundingClientRect();
  const daneben = e.clientX < left || e.clientX > right || e.clientY < top || e.clientY > bottom;
  if (e.target === $('#detail') && daneben && formular.hidden) $('#detail').close();
});
window.addEventListener('beforeunload', (e) => { if (Object.values(ABLAGEN).some((eine) => eine.wartet())) e.preventDefault(); });
document.querySelectorAll('[data-schliessen]').forEach((k) =>
  k.addEventListener('click', () => k.closest('dialog').close()));

const bewerteGetippt = erstelleChat({
  neueAntwort: () => erstelleHinweis($('#hinweise')),
  liste: () => zustand.liste,
  suche: (begriff) => sucheKandidaten(liesSchluessel().tmdb, begriff, heute()),
  bewerte: bewerteDirekt,
});
function schickeAb() {
  const eingabe = getippteBewertung();
  setze({ filter: '' });
  bewerteGetippt(eingabe);
}
$('#bewerten').addEventListener('click', schickeAb);
// Enter bewertet nur, wenn es nichts zu suchen gab: «Dune 2» kann auch ein Titel sein.
$('#filter').addEventListener('keydown', (e) => {
  const sucht = zustand.ansicht === 'entdecken' || $('#raster').childElementCount > 0;
  if (e.key === 'Enter' && !e.isComposing && !sucht && getippteBewertung()) schickeAb();
});

const importe = erstelleImport({
  stand: () => zustand,
  sichere,
  speichereStill: async (aenderung, nachricht) => {
    const { github } = liesSchluessel();
    await ablageImportiert.sichere(aenderung, () => speichereImportiert(github, aenderung, nachricht));
    uebernimm();
  },
  neuerHinweis: () => erstelleHinweis($('#hinweise')),
  suche: (begriff, sprache) => importSuche(`${sprache} ${begriff}`),
  mitAngaben,
  heute,
  oeffneTab: () => setze({ ansicht: 'importiert', filter: '', filterOffen: false }),
});
const schliesseOrdnenAb = erstelleOrdnungsabschluss({ liste: () => zustand.liste, sichere });
const schliesseDuellAb = erstelleDuellabschluss({ liste: () => zustand.liste, sichere });
const schliesseRueckblickAb = erstelleAbschluss({ liste: () => zustand.liste, sichere, mitAngaben });
const importSuche = einmalProId((frage) =>
  sucheKandidaten(liesSchluessel().tmdb, frage.slice(6), heute(), frage.slice(0, 5)));

// Erst beim Öffnen der Merkliste oder von «Top», weil es beim ersten Mal eine Abfrage pro Titel braucht.
let laedtMerkmale = false;
async function aktualisiereMerkmale() {
  const { github, tmdb } = liesSchluessel();
  const { liste, ansicht, merkmale } = zustand;
  if (!github || !tmdb || !['merkliste', 'top'].includes(ansicht) || laedtMerkmale || liste.every((t) => merkmale?.[t.id])) return;
  laedtMerkmale = true;
  const neue = await ladeMerkmale(liste, (id) => holeMerkmale(tmdb, id));
  laedtMerkmale = false;
  setze({ merkmale: neue });
}

// Was bei jedem Besuch mit Schlüsseln im Hintergrund läuft.
function beginneAlsBesitzer() {
  ladeFehlendeAngaben();
  importe.raeumeAuf();
  importe.verarbeite();
  // Antworten, die beim letzten Besuch nicht mehr gespeichert wurden.
  schliesseRueckblickAb();
  schliesseOrdnenAb();
  schliesseDuellAb();
}
// Ist die Seite schon offen, ändert der Kurzbefehl nur die Adresse.
window.addEventListener('hashchange', () => {
  nimmTextEntgegen();
  if (zustand.geladen && liesSchluessel().github) importe.verarbeite();
});

bewegeKopf($('#kopf'));
document.querySelectorAll('dialog').forEach(macheZiehbar);
nimmTextEntgegen();
zeichne();
lade();
