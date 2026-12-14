import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { bewerte, bewerteSchnell, stelleWiederHer, ergaenze, merke, mische, entferne, waehleAus, liesSammlung, schreibeSammlung } from './js/sammlung.js?v=20261214142531';
import { alsFund, liesImportiert, nimmAuf, nochOffen, schreibeImportiert, verwirf } from './js/importiert.js?v=20261214142531';
import { alsErstes, einordnungVon, ordneEin, spaeter, teileMerkliste } from './js/reihenfolge.js?v=20261214142531';
import { bauePassung, merkmaleAus } from './js/passung.js?v=20261214142531';
import { findeImVerlauf, liesVerlauf } from './js/netflix.js?v=20261214142531';
import { ausAntworten, erstelleStapel, nimmZurueck } from './js/rueckblick.js?v=20261214142531';
import { beginneDuelle, entscheide, naechstesDuell, setzeRaenge } from './js/rangfolge.js?v=20261214142531';
import { baueRegale, baueZahlen, topTitel } from './js/topliste.js?v=20261214142531';
import { berechneAbzeichen } from './js/abzeichen.js?v=20261214142531';
import { waehlePaar } from './js/quiz.js?v=20261214142531';
import { baueStory } from './js/story.js?v=20261214142531';
import { baueTrends, waehleAnbieter } from './js/trends.js?v=20261214142531';
import { teileAuf } from './js/importansicht.js?v=20261214142531';
import { findeTitelImText, moeglicheTitel } from './js/textimport.js?v=20261214142531';
import { erstelleAblage, ladeAlle } from './js/ablage.js?v=20261214142531';
import { vorhandeneGenres } from './js/genres.js?v=20261214142531';
import { baueGeschmack, grundAusGeschmack } from './js/geschmack.js?v=20261214142531';
import { alsDauer, bereiteInfosAuf, filterAngaben } from './js/infos.js?v=20261214142531';
import { speichere } from './js/github.js?v=20261214142531';
import { UNIVERSEN, findeUniversum, mitStand, reiheAusTmdb } from './js/reihen.js?v=20261214142531';
import { BEKANNTE_REIHEN } from './js/reihenliste.js?v=20261214142531';
import { ordneFilmografie, waehleTrailer } from './js/tmdb.js?v=20261214142531';
import { findeTitel, kuerzereBegriffe, liesEingabe } from './js/schnelleingabe.js?v=20261214142531';
import { filtereFuerHeute, waehleDrei } from './js/heute.js?v=20261214142531';
import { lasseWiederZu, lehneAb, liesAbgelehnt, schreibeAbgelehnt } from './js/abgelehnt.js?v=20261214142531';
import { entmarkiere, liesSchauspieler, markiere, schreibeSchauspieler } from './js/schauspieler.js?v=20261214142531';
import { berechneVorschlaege, quelleAusPerson, quelleAusTitel, waehleAehnliche, waehleQuellen } from './js/vorschlaege.js?v=20261214142531';
import { desTages } from './js/held.js?v=20261214142531';

const titel = (id, extra = {}) => ({
  id, name: id, jahr: '2021', poster: null, note: null, gesehen: null,
  kommentar: '', hinzugefuegt: '2026-01-01', ...extra,
});
const note = (n, gesehen = '2026-01-02') => ({ note: n, gesehen, kommentar: '' });

test('bewerten ersetzt, merken überschreibt keine Bewertung', () => {
  const dune = titel('movie-1');
  const gemerkt = merke(dune)([]);
  const bewertet = bewerte(dune, note(8))(gemerkt);
  assert.equal(bewertet.length, 1);
  assert.equal(bewertet[0].note, 8);
  assert.equal(gemerkt[0].note, null);
  assert.equal(merke(dune)(bewertet), bewertet);
  assert.equal(bewerte(dune, note(5))(bewertet)[0].note, 5);
  assert.deepEqual(entferne('movie-1')(bewertet), []);
});

test('ungültige Noten und Daten werden abgelehnt', () => {
  for (const n of [0, 11, 7.5, NaN]) assert.throws(() => bewerte(titel('movie-1'), note(n)));
  assert.throws(() => bewerte(titel('movie-1'), note(8, '')));
  assert.throws(() => liesSammlung('{"titel":[{"id":"x"}]}'));
  assert.throws(() => liesSammlung('kaputt'));
});

test('sortiert nach Note, bei Gleichstand zuletzt gesehen zuerst', () => {
  const liste = [
    titel('movie-1', note(8, '2026-01-01')), titel('movie-2', note(9, '2025-01-01')),
    titel('movie-3', note(8, '2026-02-01')), titel('movie-4'), titel('tv-5', note(10)),
  ];
  const ids = (o) => waehleAus(liste, { typ: 'film', ansicht: 'gesehen', sortierung: 'note', filter: '', ...o }).map((t) => t.id);
  assert.deepEqual(ids(), ['movie-2', 'movie-3', 'movie-1']);
  assert.deepEqual(ids({ typ: 'serie' }), ['tv-5']);
  assert.deepEqual(ids({ sortierung: 'datum' }), ['movie-3', 'movie-1', 'movie-2']);
  assert.deepEqual(ids({ ansicht: 'merkliste', sortierung: 'datum' }), ['movie-4']);
  assert.deepEqual(ids({ filter: 'MOVIE-3' }), ['movie-3']);
});

test('Suche: Satzzeichen, Akzente und Bindestriche sind egal', () => {
  const liste = ['Mission: Impossible', 'Die fabelhafte Welt der Amélie', 'Spider-Man', "Ocean's Eleven", 'Liebesgrüße aus Moskau', '寄生虫']
    .map((name, i) => titel(`movie-${i}`, { name }));
  const finde = (filter) => waehleAus(liste, { typ: 'film', ansicht: 'merkliste', sortierung: 'name', filter }).map((t) => t.name);
  for (const [begriff, name] of [['mission impossible', 0], ['Mission: Imp', 0], ['amelie', 1], ['spider man', 2], ['spiderman', 2],
    ['spider-', 2], ['oceans', 3], ["ocean's", 3], ['grüsse', 4], ['grüße', 4], ['寄生', 5]]) {
    assert.deepEqual(finde(begriff), [liste[name].name], begriff);
  }
  assert.deepEqual(finde('qwertz'), []);
  assert.equal(finde(' ').length, liste.length);
});

test('Duelle: jede Reihenfolge lässt sich herstellen, der Rang fällt mit der Note weg', () => {
  const wunsch = ['movie-3', 'movie-1', 'movie-5', 'movie-2', 'movie-4'];
  const liste = [...[1, 2, 3, 4, 5].map((n) => titel(`movie-${n}`, note(9))), titel('movie-6', note(10)), titel('movie-7')];
  const besser = ([a, b]) => wunsch.indexOf(a.id) < wunsch.indexOf(b.id);
  let stand = beginneDuelle(liste.filter((t) => t.note));
  let fragen = 0;
  for (let duell = naechstesDuell(stand); duell; duell = naechstesDuell(stand)) {
    assert.ok(duell.paar.every((t) => t.note === 9));
    stand = entscheide(stand, besser(duell.paar));
    fragen += 1;
    assert.ok(fragen <= 8);
  }
  const geordnet = liesSammlung(schreibeSammlung(setzeRaenge(stand.raenge)(liste)));
  assert.deepEqual(topTitel(geordnet).map((t) => t.id), ['movie-6', ...wunsch]);
  const rangVon = (l) => l.find((t) => t.id === 'movie-3').rang;
  assert.equal(rangVon(bewerteSchnell(titel('movie-3'), 9, null)(geordnet)), 5);
  assert.equal(rangVon(bewerteSchnell(titel('movie-3'), 8, null)(geordnet)), undefined);
  // Auf einem anderen Gerät umbewertet: Der alte Rang gilt dort nicht.
  assert.equal(rangVon(setzeRaenge(stand.raenge)([titel('movie-3', note(4))])), undefined);
  // Ein neuer Titel wird nur noch eingeordnet, der Rest bleibt.
  const mitNeuem = beginneDuelle([...geordnet, titel('movie-8', note(9))].filter((t) => t.note));
  assert.equal(naechstesDuell(mitNeuem).paar[0].id, 'movie-8');
});

test('Top: Listen nach Genre, Jahrzehnt und Ruf, zu kurze fehlen, Zahlen stimmen', () => {
  const liste = [1, 2, 3, 4, 5, 6].map((n) => titel(`movie-${n}`, { ...note(n + 3, `2026-01-0${n}`), genres: [28], laenge: 60, jahr: n < 3 ? '1999' : '2015' }));
  const regale = baueRegale(liste, { jahr: '2026', wertungVon: (t) => (t.id === 'movie-1' ? null : 5) });
  const ids = (name) => regale.find((r) => r.name === name)?.eintraege.map((e) => e.titel.id);
  assert.deepEqual(ids('Top 2010er'), ['movie-6', 'movie-5', 'movie-4', 'movie-3']);
  assert.deepEqual(ids('Besser als ihr Ruf'), ['movie-6', 'movie-5', 'movie-4']);
  assert.deepEqual(ids('Das Beste aus meinem 2026'), ['movie-6', 'movie-5', 'movie-4', 'movie-3']);
  for (const name of ['Top 1990er', 'Top Action', 'Überschätzt', 'Die grössten Flops']) assert.equal(ids(name), undefined, name);
  assert.deepEqual(baueZahlen(liste), { anzahl: 6, schnitt: 6.5, stunden: 6, genre: 'Action', verteilung: [0, 0, 0, 1, 1, 1, 1, 1, 1, 0] });
  assert.equal(baueZahlen([]).schnitt, 0);
  // Viele Titel mit demselben Datum sind nachgetragen und zählen nicht zum Jahr.
  const amSelbenTag = [1, 2, 3, 4, 5].map((n) => titel(`movie-${n}`, note(8, '2026-12-13')));
  assert.equal(baueRegale(amSelbenTag, { jahr: '2026' }).some((r) => r.name.includes('2026')), false);
});

test('Trends: Reihenfolge von TMDB bleibt, Passendes enthält nur Neues nach Geschmack', () => {
  const treffer = (n, genre, stimmen = 500) => ({ titel: titel(`movie-${n}`, { genres: [genre] }), schnitt: 7, stimmen });
  const liste = [titel('movie-90', { ...note(10), genres: [28] }), titel('movie-91', { ...note(2), genres: [27] }), titel('movie-1')];
  const quellen = [
    { name: 'Woche', treffer: [treffer(1, 28), treffer(2, 27), treffer(3, 28), treffer(4, 28, 3)] },
    { name: 'Kino', treffer: [treffer(3, 28), treffer(5, 28)] },
    { name: 'Leer', treffer: [] },
  ];
  const regale = baueTrends(quellen, { liste, istAbgelehnt: (t) => t.id === 'movie-5' });
  assert.deepEqual(regale.map((r) => [r.name, r.eintraege.map((e) => e.titel.id.slice(6)).join()]), [
    ['Woche', '1,2,3,4'], ['Angesagt und passend für dich', '3,2'], ['Kino', '3,5'],
  ]);
  const anbieter = ['Netflix', 'Disney Plus', 'Sky', 'Apple TV'].map((name, id) => ({ id, name }));
  assert.deepEqual(waehleAnbieter(anbieter, ['Sky']).map((a) => a.name), ['Sky']);
  assert.equal(waehleAnbieter(anbieter, []).length, 3);
});

test('Quiz: nie gleiche Noten, zuerst leicht, ohne sofortige Wiederholung', () => {
  const liste = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => titel(`movie-${n}`, note(n)));
  const abstand = ([a, b]) => Math.abs(a.note - b.note);
  for (let i = 0; i < 200; i += 1) {
    assert.ok(abstand(waehlePaar(liste, 0)) >= 4);
    const spaet = waehlePaar(liste, 30, ['movie-1', 'movie-2']);
    assert.ok(abstand(spaet) >= 1);
    assert.ok(spaet.every((t) => !['movie-1', 'movie-2'].includes(t.id)));
  }
  assert.equal(abstand(waehlePaar(liste.slice(0, 2), 0, ['movie-1', 'movie-2'])), 1);
  assert.equal(waehlePaar([titel('movie-1', note(5)), titel('movie-2', note(5))], 0), null);
  assert.equal(waehlePaar([], 0), null);
});

test('Abzeichen und Story: Stufen stimmen, Unbekanntes fehlt statt falsch dazustehen', () => {
  const liste = Array.from({ length: 12 }, (_, i) => titel(`movie-${i}`, { ...note(i < 3 ? 10 : 6), laenge: 120, genres: [28] }));
  const von = (l, name) => berechneAbzeichen(l).find((a) => a.name === name);
  assert.deepEqual([von(liste, 'Sammler').stufe, von(liste, 'Sammler').ziel], [1, 50]);
  assert.deepEqual([von(liste, 'Marathon').stand, von(liste, 'Marathon').stufe], [24, 1]);
  assert.equal(von([...liste, titel('movie-99')], 'Sammler').stand, 12);
  const viele = Array.from({ length: 500 }, (_, i) => titel(`tv-${i}`, note(5)));
  assert.equal(von(viele, 'Sammler').ziel, null);

  const seiten = baueStory(liste, 'film');
  assert.equal(seiten[0].gross, '12 Filme');
  assert.match(seiten[0].text, /24 Stunden, also 1\.0 Tage/);
  assert.equal(seiten.at(-1).text, 'Note 10');
  assert.ok(!seiten.some((s) => s.klein === 'Meine Zeitreise'));
  assert.equal(baueStory([titel('tv-1', { ...note(7), jahr: null })], 'serie').length, 3);
  assert.deepEqual(baueStory([titel('tv-1')], 'serie'), []);
});

test('Staffelnoten sind freiwillig, entfernbar und nur für Serien', () => {
  const serie = titel('tv-1');
  const mit = bewerte(serie, { ...note(9), staffeln: [{ nummer: 1, note: 10 }] })([]);
  assert.deepEqual(liesSammlung(schreibeSammlung(mit))[0].staffeln, [{ nummer: 1, note: 10 }]);
  const ohne = bewerte(mit[0], note(9))(mit);
  assert.ok(!('staffeln' in JSON.parse(schreibeSammlung(ohne)).titel[0]));
  assert.throws(() => bewerte(serie, { ...note(9), staffeln: [{ nummer: 1, note: 11 }] }));
  assert.throws(() => bewerte(titel('movie-1'), { ...note(9), staffeln: [{ nummer: 1, note: 9 }] }));
});

test('Skalen sind freiwillig, entfernbar, geprüft und sortierbar', () => {
  const mit = bewerte(titel('movie-1'), { ...note(6), skalen: { brutal: 5, comedy: 1 } })([]);
  assert.deepEqual(liesSammlung(schreibeSammlung(mit))[0].skalen, { brutal: 5, comedy: 1 });
  assert.ok(!('skalen' in JSON.parse(schreibeSammlung(bewerte(mit[0], note(6))(mit))).titel[0]));
  for (const skalen of [{ brutal: 6 }, { brutal: 0 }, { brutal: 2.5 }, { grusel: 3 }]) {
    assert.throws(() => bewerte(titel('movie-1'), { ...note(6), skalen }));
  }
  const liste = [titel('movie-2', note(10)), titel('movie-3', { ...note(9), skalen: { brutal: 2 } }), ...mit];
  const sortiert = waehleAus(liste, { typ: 'film', ansicht: 'gesehen', sortierung: 'brutal', filter: '' });
  assert.deepEqual(sortiert.map((t) => t.id), ['movie-1', 'movie-3', 'movie-2']);
});

test('Trailer: offiziell, englisch, ältester; Ergänzen überschreibt nichts', () => {
  const video = (key, extra) => ({
    key: key.padEnd(11, '_'), site: 'YouTube', type: 'Trailer', iso_639_1: 'en', official: true,
    published_at: '2021-05-01', ...extra,
  });
  assert.equal(waehleTrailer([
    video('fan', { official: false, published_at: '2020-01-01' }), video('teaser', { type: 'Teaser' }),
    video('deutsch', { iso_639_1: 'de' }), video('zweiter'), video('erster', { published_at: '2021-01-01' }),
  ]), 'erster_____');
  assert.equal(waehleTrailer([
    video('kurz', { name: 'Trailer 1' }), video('richtig', { name: 'Official Trailer', published_at: '2022-01-01' }),
  ]), 'richtig____');
  assert.equal(waehleTrailer([]), null);

  const alt = [titel('movie-1'), titel('movie-2', { trailer: 'vorhanden__' })];
  const neu = ergaenze({ 'movie-1': { trailer: 'abcdefghijk', laenge: undefined }, 'movie-2': { trailer: 'abcdefghijk', laenge: 99 } })(alt);
  assert.deepEqual(neu.map((t) => t.trailer), ['abcdefghijk', 'vorhanden__']);
  assert.equal(neu[1].laenge, 99);
  assert.ok(!('laenge' in neu[0]));
  // Ein veralteter Stand im Formular löscht den inzwischen ergänzten Trailer nicht.
  assert.equal(bewerte(titel('movie-1'), note(7))(neu)[0].trailer, 'abcdefghijk');
});

test('Vorschläge folgen den Noten und lassen Bekanntes weg', () => {
  const top = titel('movie-1', note(10));
  const flop = titel('movie-2', note(2));
  const gemerkt = titel('movie-3');
  const liste = [top, flop, gemerkt, titel('movie-4', note(5)), titel('tv-9', note(10))];
  assert.deepEqual(waehleQuellen(liste, 'film').map((t) => t.id), ['movie-1', 'movie-2', 'movie-3']);

  const treffer = (id, stimmen = 500) => ({ titel: titel(id), schnitt: 8, stimmen });
  const ergebnis = berechneVorschlaege(liste, [
    quelleAusTitel(top, [treffer('movie-3'), treffer('movie-10'), treffer('movie-11'), treffer('movie-12', 3)]),
    quelleAusTitel(gemerkt, [treffer('movie-13'), treffer('movie-11')]),
    quelleAusTitel(flop, [treffer('movie-13'), treffer('movie-14')]),
  ]);
  // 11 hat zwei Fürsprecher, 13 gleicht der Flop aus, 12 hat zu wenig Stimmen, 3 ist schon gemerkt.
  assert.deepEqual(ergebnis.map((v) => v.titel.id), ['movie-11', 'movie-10']);
  assert.equal(ergebnis[0].grund, 'Weil dir «movie-1» gefällt');
  assert.deepEqual(berechneVorschlaege([], []), []);
  const mitPerson = berechneVorschlaege(liste, [
    quelleAusTitel(top, [treffer('movie-10')]), quelleAusPerson({ name: 'Ansel Elgort' }, [treffer('movie-1'), treffer('movie-20')]),
  ]);
  assert.deepEqual(mitPerson.map((v) => [v.titel.id, v.grund]), [
    ['movie-20', 'Mit Ansel Elgort'], ['movie-10', 'Weil dir «movie-1» gefällt'],
  ]);
});

test('Ähnliches: ohne Gesehenes und Unbekanntes, Gemerktes bleibt', () => {
  const treffer = (id, stimmen = 500) => ({ titel: titel(id), schnitt: 8, stimmen });
  const liste = [titel('movie-1', note(8)), titel('movie-2')];
  const ergebnis = waehleAehnliche(liste, [treffer('movie-1'), treffer('movie-2'), treffer('movie-3', 3), treffer('movie-4')], () => 1);
  assert.deepEqual(ergebnis.map((t) => t.id), ['movie-2', 'movie-4']);
});

test('Mischen behält alle Titel und stellt den letzten ans Ende', () => {
  const liste = ['movie-1', 'movie-2', 'movie-3'].map((id) => titel(id));
  const werte = [0.9, 0.1];
  assert.deepEqual(mische(liste, { zuletzt: 'movie-1', zufall: () => werte.shift() }).map((t) => t.id), ['movie-3', 'movie-2', 'movie-1']);
  assert.deepEqual(mische([liste[0]], { zuletzt: 'movie-1' }), [liste[0]]);
  // Bei gleichem Zufall gewinnt das grössere Gewicht.
  const gewicht = (t) => (t.id === 'movie-3' ? 3 : 1);
  assert.equal(mische(liste, { gewicht, zufall: () => 0.5 })[0].id, 'movie-3');
});

test('Geschmack: gut benotete Genres zählen mehr, Unbekanntes ist neutral', () => {
  const ACTION = 28;
  const HORROR = 27;
  const liste = [
    titel('movie-1', { ...note(9), genres: [ACTION] }), titel('movie-2', { ...note(3), genres: [HORROR] }),
    titel('movie-3', { genres: [HORROR] }),
  ];
  const geschmack = baueGeschmack(liste);
  assert.ok(geschmack({ genres: [ACTION] }) > 1 && geschmack({ genres: [HORROR] }) < 1);
  assert.equal(geschmack({ genres: [37] }), 1);
  assert.equal(geschmack({}), 1);
  assert.equal(baueGeschmack([])({ genres: [ACTION] }), 1);

  const treffer = (id, genres) => ({ titel: titel(id, { genres }), schnitt: 8, stimmen: 500 });
  const aehnliche = waehleAehnliche(liste, [treffer('movie-8', [HORROR]), treffer('movie-9', [ACTION])], geschmack);
  assert.deepEqual(aehnliche.map((t) => t.id), ['movie-9', 'movie-8']);
});

test('Filter: Länge mit Grenzen, Genre, Titel ohne Angabe fallen weg', () => {
  const liste = [
    titel('movie-1', { laenge: 90, genres: [28, 80] }), titel('movie-2', { laenge: 120, genres: [28] }),
    titel('movie-3', { laenge: 121, genres: [] }), titel('movie-4'),
  ];
  const ids = (o) => waehleAus(liste, { typ: 'film', ansicht: 'merkliste', sortierung: 'name', filter: '', ...o }).map((t) => t.id);
  assert.deepEqual(ids({ laenge: '90' }), ['movie-1']);
  assert.deepEqual(ids({ laenge: '120' }), ['movie-1', 'movie-2']);
  assert.deepEqual(ids({ laenge: 'lang' }), ['movie-3']);
  assert.deepEqual(ids({ genre: '28', laenge: '120' }), ['movie-1', 'movie-2']);
  assert.deepEqual(ids({ genre: '80' }), ['movie-1']);
  assert.equal(ids().length, 4);
  assert.deepEqual(vorhandeneGenres(liste), [[28, 'Action'], [80, 'Krimi']]);
  assert.deepEqual(filterAngaben({ runtime: 0, genres: [{ id: 28 }] }, false), { laenge: undefined, genres: [28] });
  assert.throws(() => liesSammlung(JSON.stringify({ titel: [titel('movie-1', { laenge: -5 })] })));
});

test('Infos: Film und Serie, fehlende Angaben fallen weg', () => {
  assert.deepEqual([155, 120, 45, 0, null].map(alsDauer), ['2 Std. 35 Min.', '2 Std.', '45 Min.', '', '']);
  const film = bereiteInfosAuf({
    runtime: 113, genres: [{ name: 'Action' }, { name: 'Krimi' }], overview: 'Text', vote_average: 7.45, vote_count: 9,
    credits: { crew: [{ name: 'A', job: 'Writer' }, { name: 'Edgar Wright', job: 'Director' }], cast: [{ id: 5, name: 'Ansel Elgort', order: 0 }] },
  }, false);
  assert.deepEqual(film.angaben.map(([name]) => name), ['Länge', 'Regie', 'Genre', 'TMDB-Wertung']);
  assert.equal(film.angaben[1][1], 'Edgar Wright');
  assert.deepEqual(film.besetzung, [{ id: 5, name: 'Ansel Elgort' }]);
  const serie = bereiteInfosAuf({
    number_of_seasons: 1, number_of_episodes: 8, status: 'Ended', episode_run_time: [], last_episode_to_air: { runtime: 50 },
  }, true);
  assert.deepEqual(serie.angaben, [['Umfang', '1 Staffel, 8 Folgen, abgeschlossen'], ['Folgenlänge', '50 Min.']]);
  assert.deepEqual(bereiteInfosAuf({}, false), { angaben: [], besetzung: [], beschreibung: '' });
});

test('Läuft bei: Schweizer Abos und Gratisanbieter, ohne Doppelte und Leihe', () => {
  const laeuftBei = (results) => bereiteInfosAuf({ 'watch/providers': { results } }, false).angaben;
  const netflix = { provider_name: 'Netflix' };
  assert.deepEqual(
    laeuftBei({ CH: { flatrate: [netflix], free: [netflix, { provider_name: 'Play Suisse' }], rent: [{ provider_name: 'Apple TV' }] } }),
    [['Läuft bei', 'Netflix, Play Suisse']],
  );
  assert.deepEqual(laeuftBei({ DE: { flatrate: [netflix] } }), [['Läuft bei', 'Kein Abo in der Schweiz bekannt']]);
});

test('Reihen: vollständig, sortiert, nächster Film stimmt', () => {
  for (const reihe of UNIVERSEN) {
    const ids = reihe.erscheinung.map((f) => f.id);
    assert.equal(new Set(ids).size, ids.length, reihe.name);
    if (reihe.handlung) assert.deepEqual(reihe.handlung.map((f) => f?.id).toSorted(), ids.toSorted(), reihe.name);
    assert.deepEqual(reihe.erscheinung.map((f) => f.datum), reihe.erscheinung.map((f) => f.datum).toSorted(), reihe.name);
  }
  assert.equal(findeUniversum('movie-330459').name, 'Star Wars');
  assert.equal(findeUniversum('movie-1'), null);
  assert.equal(new Set(BEKANNTE_REIHEN.map(([, id]) => id)).size, BEKANNTE_REIHEN.length);
  assert.ok(BEKANNTE_REIHEN.every(([name, id]) => name && Number.isInteger(id) && !findeUniversum(`movie-${id}`)));

  const dune = reiheAusTmdb({ name: 'Dune', parts: [
    { id: 4, title: 'Vier', release_date: '' }, { id: 2, title: 'Zwei', release_date: '2024-02-27' },
    { id: 3, title: 'Drei', release_date: '2026-12-16' }, { id: 1, title: 'Eins', release_date: '2021-09-15' },
  ] });
  const stand = (liste, heute) => mitStand(dune.erscheinung, liste, heute);
  const gesehen = [titel('movie-1', note(8)), titel('movie-2')];
  assert.deepEqual(stand(gesehen, '2026-12-12').eintraege.map((f) => f.id), ['movie-1', 'movie-2', 'movie-3', 'movie-4']);
  assert.equal(stand(gesehen, '2026-12-12').naechster.id, 'movie-2');
  assert.equal(stand([titel('movie-1', note(8)), titel('movie-2', note(9))], '2026-12-12').naechster, null);
  assert.equal(stand([titel('movie-1', note(8)), titel('movie-2', note(9))], '2026-12-16').naechster.id, 'movie-3');
});

test('Schauspieler markieren und entfernen', () => {
  const person = { id: 5, name: 'Zoë Kravitz' };
  const liste = markiere({ ...person, order: 1 })([]);
  assert.deepEqual(liesSchauspieler(schreibeSchauspieler(liste)), [person]);
  assert.equal(markiere(person)(liste), liste);
  assert.deepEqual(entmarkiere(5)(liste), []);
  assert.throws(() => markiere({ id: 'x', name: 'A' }));
  assert.throws(() => liesSchauspieler('{"titel":[]}'));
});

test('alle Verweise tragen dieselbe Version', () => {
  const texte = ['index.html', ...readdirSync('js').map((n) => `js/${n}`)].map((d) => readFileSync(d, 'utf8')).join('\n');
  const verweise = texte.match(/(?:from '|src="|href=")[\w./-]+\.(?:js|css)[^'"]*/g);
  const versionen = new Set(verweise.map((v) => v.split('?v=')[1]));
  assert.ok(verweise.length > 10);
  assert.equal(versionen.size, 1, 'node stempel.js ausführen');
  assert.ok(!versionen.has(undefined), 'node stempel.js ausführen');
});

test('gleichzeitiges Speichern verliert nichts, Umlaute bleiben heil', async (t) => {
  let datei = schreibeSammlung([]);
  let sha = 1;
  let gestoert = false;
  const antwort = (status, daten) => ({ ok: status < 400, status, json: async () => daten });
  t.mock.method(globalThis, 'fetch', async (_url, { method, body }) => {
    if (method !== 'PUT') return antwort(200, { content: Buffer.from(datei).toString('base64'), sha });
    if (!gestoert) {
      gestoert = true;
      datei = schreibeSammlung([titel('movie-1', { name: 'Vom Handy' })]);
      sha += 1;
    }
    const anfrage = JSON.parse(body);
    if (anfrage.sha !== sha) return antwort(409);
    datei = Buffer.from(anfrage.content, 'base64').toString();
    sha += 1;
    return antwort(200, {});
  });
  await speichere('token', merke(titel('tv-2', { name: 'Für Elise 🎬' })), 'test');
  assert.deepEqual(liesSammlung(datei).map((x) => x.name), ['Vom Handy', 'Für Elise 🎬']);
});

test('Schnellnote behält Kommentar des neusten Stands, Rückgängig stellt alles wieder her', () => {
  const titel = { id: 'movie-1', name: 'A', jahr: '2020', poster: null, note: null, gesehen: null, kommentar: '', hinzugefuegt: '2026-01-01' };
  const [anderswo] = bewerte(titel, { note: 4, gesehen: '2026-02-01', kommentar: 'gut', skalen: { brutal: 2 } })([titel]);
  const [neu] = bewerteSchnell(titel, 9, '2026-03-01')([anderswo]);
  assert.deepEqual([neu.note, neu.gesehen, neu.kommentar, neu.skalen], [9, '2026-03-01', 'gut', { brutal: 2 }]);
  assert.deepEqual(stelleWiederHer('movie-1', anderswo)([neu]), [anderswo]);
  assert.deepEqual(stelleWiederHer('movie-1', anderswo)([]), [anderswo]);
  assert.deepEqual(stelleWiederHer('movie-1', undefined)([neu]), []);
});

test('Ablage: sofort sichtbar, der Reihe nach, ein Fehler nimmt nur seine Änderung zurück', async () => {
  const ablage = erstelleAblage();
  const plus = (x) => (liste) => [...liste, x];
  let server = ['a'];
  const speichere = (x) => async () => { server = plus(x)(server); return server; };
  const laden = ablage.lade(async () => server);
  const b = ablage.sichere(plus('b'), speichere('b'));
  const kaputt = ablage.sichere(plus('x'), async () => { throw new Error('offline'); });
  const c = ablage.sichere(plus('c'), speichere('c'));
  assert.deepEqual(ablage.stand(), ['b', 'x', 'c']);
  assert.equal(ablage.wartet(), true);
  await Promise.all([laden, b, assert.rejects(kaputt, /offline/), c]);
  assert.deepEqual(ablage.stand(), ['a', 'b', 'c']);
  assert.equal(ablage.wartet(), false);
});

test('Kein Interesse: einmal pro Titel, umkehrbar, geprüft, nur Nummer und Name', () => {
  const film = titel('movie-7', { name: 'Öde' });
  const liste = lehneAb(film)(lehneAb(film)([]));
  assert.deepEqual(liste, [{ id: 'movie-7', name: 'Öde' }]);
  assert.deepEqual(liesAbgelehnt(schreibeAbgelehnt(liste)), liste);
  assert.deepEqual(lasseWiederZu('movie-7')(liste), []);
  assert.throws(() => lehneAb({ id: 'person-1', name: 'X' }));
  assert.throws(() => liesAbgelehnt('{}'), /fehlt/);
  assert.deepEqual(liesAbgelehnt(readFileSync('daten/abgelehnt.json', 'utf8')).filter((t) => !t.name), []);
});

test('Schnelleingabe: Titel und Note trennen', () => {
  assert.deepEqual(liesEingabe('breaking ban 8'), { name: 'breaking ban', note: 8 });
  assert.deepEqual(liesEingabe(' Dune 2, 10/10 '), { name: 'Dune 2', note: 10 });
  for (const text of ['Inception', '8', 'Apollo 13', 'Dune 0', 'Dune 11', '']) assert.equal(liesEingabe(text), null, text);
});

test('Schnelleingabe: findet trotz Tippfehler das Richtige, fragt bei Unklarem nach', async () => {
  const k = (id, name, jahr, stimmen, original = name) => ({ titel: titel(id, { name, jahr }), namen: [name, original], stimmen });
  // Antworten wie von TMDB: Tippfehler am Wortende liefern Falsches oder nichts, Wortanfänge treffen.
  const antworten = {
    'breaking ban': [k('tv-1', 'Bangkok Breaking: Himmel und Hölle', '2024', 60), k('movie-2', 'Breaking the Bank', '2016', 40)],
    'breaking ba': [k('tv-1396', 'Breaking Bad', '2008', 15000)],
    incept: [k('movie-27205', 'Inception', '2010', 38000)],
    'dark knig': [k('movie-155', 'The Dark Knight', '2008', 34000)],
    dune: [k('movie-841', 'Der Wüstenplanet', '1984', 3000, 'Dune'), k('movie-438631', 'Dune', '2021', 13000)],
    interstelar: [k('movie-9', 'Interstelar', '2014', 2)],
    interstela: [k('movie-157336', 'Interstellar', '2014', 37000)],
    'money heist': [k('tv-71446', 'Haus des Geldes', '2017', 18000, 'La casa de papel')],
    'toy story 9': [k('movie-301528', 'Toy Story 4', '2019', 9000)],
  };
  const suche = async (begriff) => antworten[begriff] ?? [];
  const finde = async (name, liste = []) => {
    const { titel: t, auswahl } = await findeTitel(name, liste, suche);
    return t ? t.id : auswahl.map((x) => x.id);
  };
  assert.equal(await finde('breaking ban'), 'tv-1396');
  assert.equal(await finde('inceptoin'), 'movie-27205');
  assert.equal(await finde('interstelar'), 'movie-157336');
  assert.equal(await finde('dark knigt'), 'movie-155');
  assert.equal(await finde('dune'), 'movie-438631');
  assert.equal(await finde('dune 1984'), 'movie-841');
  assert.deepEqual(await finde('money heist'), ['tv-71446']);
  assert.deepEqual(await finde('toy story 9'), ['movie-301528']);
  assert.deepEqual(await finde('qwertz'), []);
  assert.equal(await finde('dune', [titel('movie-841', { name: 'Dune' })]), 'movie-841');
  assert.ok(kuerzereBegriffe('it').length === 0);
});

test('Filmografie: alle Filme, keine Gastauftritte, nichts doppelt, Bekanntes zuerst', () => {
  const rolle = (media_type, id, vote_count, mehr = {}) =>
    ({ media_type, id, vote_count, title: `T${id}`, name: `T${id}`, genre_ids: [], order: 50, ...mehr });
  const ids = ordneFilmografie([
    rolle('movie', 1, 10), rolle('movie', 2, 900), rolle('movie', 2, 900),
    rolle('tv', 3, 500, { episode_count: 20 }), rolle('tv', 4, 800, { episode_count: 1 }),
    rolle('tv', 5, 700, { episode_count: 9, genre_ids: [10767] }),
  ], '2026-01-01').map((t) => t.id);
  assert.deepEqual(ids, ['movie-2', 'tv-3', 'movie-1']);
});

test('Für heute: nur Erschienenes und eigene Abos, ohne TMDB zählen die Abos nicht', () => {
  const info = (release_date, ...namen) =>
    ({ release_date, 'watch/providers': { results: { CH: { flatrate: namen.map((provider_name) => ({ provider_name })) } } } });
  const alle = ['1', '2', '3', '4'].map((n) => titel(`movie-${n}`, { jahr: '2026' }));
  const infos = new Map([
    ['movie-1', info('2026-01-01', 'Netflix Standard with Ads')],
    ['movie-2', info('2026-12-24', 'Netflix')],
    ['movie-3', info('2026-01-01', 'Sky')],
  ]);
  const ids = (abos, i = infos) => filtereFuerHeute(alle, { abos, infos: i, heute: '2026-06-01' }).map((t) => t.id);
  assert.deepEqual(ids(['Netflix']), ['movie-1']);
  assert.deepEqual(ids([]), ['movie-1', 'movie-3', 'movie-4']);
  assert.equal(ids(['Netflix'], new Map()).length, 4);
});

test('Für heute: «3 andere» zeigt zuerst Neues, dann das am längsten Vergangene', () => {
  const alle = ['a', 'b', 'c', 'd', 'e'].map((id) => ({ id }));
  assert.deepEqual(waehleDrei(alle, []).map((t) => t.id), ['a', 'b', 'c']);
  assert.deepEqual(waehleDrei(alle, ['a', 'b', 'c']).map((t) => t.id), ['d', 'e', 'a']);
});

test('Grund nennt nur ein wirklich beliebtes Genre', () => {
  const film = (id, note, genres) => titel(id, { note, gesehen: '2026-01-01', genres });
  const grund = grundAusGeschmack([film('movie-1', 10, [80]), film('movie-2', 9, [80]), film('movie-3', 2, [27]), film('movie-4', 3, [27])]);
  assert.equal(grund({ genres: [27, 80] }), 'Krimi magst du meist');
  assert.equal(grund({ genres: [27] }), '');
  assert.equal(grund({}), '');
});

test('Textimport: erkennt Titel aus Bildschirmfotos, auch umgebrochen und auf Englisch', async () => {
  const k = (id, name, jahr, stimmen, original = name) => ({ titel: titel(id, { name, jahr, poster: null }), namen: [name, original], stimmen });
  const deutsch = {
    Inception: [k('movie-1', 'Inception', '2010', 41000)],
    'THE DARK KNIGHT': [k('movie-2', 'The Dark Knight', '2008', 37000)],
    'THE DARK': [k('movie-2', 'The Dark Knight', '2008', 37000)],
    KNIGHT: [k('movie-3', 'Knight', '2000', 5000)],
    'Money Heist': [k('tv-4', 'Haus des Geldes', '2017', 19000, 'La casa de papel')],
    Love: [k('movie-5', 'Love', '2015', 300)],
    'Knives Our': [k('movie-6', 'Knives Out - Mord ist Familiensache', '2019', 14000, 'Knives Out')],
    Dune: [k('movie-7', 'Dune', '2021', 13000), k('movie-8', 'Dune', '1984', 3000)],
  };
  const englisch = { 'Money Heist': [k('tv-4', 'Money Heist', '2017', 19000)] };
  const suche = async (begriff, sprache) => (sprache === 'en-US' ? englisch : deutsch)[begriff] ?? [];
  const text = ['9:41', 'Reels', 'movie.lover.ch', '1. Inception (2010)', 'THE DARK', 'KNIGHT', 'Gefällt mir', '🎬 Money Heist', 'Love',
    '---', 'you need to watch this', 'Dune (1984)', 'Inception', 'Teil 2', '#filme'].join('\n');
  const funde = await findeTitelImText(text, suche);
  assert.deepEqual(funde.map((f) => f.map((t) => t.name + t.jahr)),
    [['Inception2010'], ['Haus des Geldes2017'], ['The Dark Knight2008'], ['Dune1984']]);
  const namen = moeglicheTitel(text).map((e) => e.name);
  for (const unsinn of ['9:41', 'Reels', 'Gefällt mir', 'movie.lover.ch', 'Teil 2', 'Love you need to watch this']) assert.ok(!namen.includes(unsinn), unsinn);
});

test('Importiert: geprüft, ohne Doppelte, Bestätigtes fällt weg', () => {
  const a = alsFund([titel('movie-1')], '2026-12-13');
  const b = alsFund([titel('movie-2'), titel('movie-3')], '2026-12-13');
  assert.deepEqual(Object.keys(a.kandidaten[0]), ['id', 'name', 'jahr', 'poster']);
  const liste = nimmAuf([a, b, a])(nimmAuf([a])([]));
  assert.equal(liste.length, 2);
  assert.deepEqual(liesImportiert(schreibeImportiert(liste)), liste);
  assert.deepEqual(nochOffen(liste, [titel('movie-3')]), [a]);
  assert.deepEqual(verwirf(['movie-1'])(liste), [b]);
  assert.throws(() => alsFund([], '2026-12-13'));
  assert.throws(() => liesImportiert('{"importiert":[{"datum":"x","kandidaten":[]}]}'));
  liesImportiert(readFileSync('daten/importiert.json', 'utf8'));
});

test('ladeAlle füllt jede Ablage und lässt Gespeichertes danach gelten', async () => {
  const ablagen = { liste: erstelleAblage(), abgelehnt: erstelleAblage() };
  const laden = ladeAlle(ablagen, async () => ({ liste: ['a'], abgelehnt: ['x'] }));
  const sichern = ablagen.abgelehnt.sichere((l) => [...l, 'y'], async () => ['x', 'y']);
  await Promise.all([laden, sichern]);
  assert.deepEqual([ablagen.liste.stand(), ablagen.abgelehnt.stand()], [['a'], ['x', 'y']]);
});

test('Textimport: getippte Titel dürfen Tippfehler haben', async () => {
  const inception = { titel: titel('movie-1', { name: 'Inception', jahr: '2010', poster: null }), namen: ['Inception'], stimmen: 41000 };
  const suche = async (begriff) => ('inception'.startsWith(begriff.toLowerCase()) ? [inception] : []);
  const funde = await findeTitelImText('Titel: inceptoin\n---\nInception\nTitel: xyzxyz', suche);
  assert.deepEqual(funde.map((f) => f.map((t) => t.name)), [['Inception']]);
});

test('Importiert: teilt in Angehaktes und Abgewähltes auf', () => {
  const funde = [['movie-1'], ['movie-2'], ['movie-3', 'movie-4'], ['movie-5', 'movie-6']].map((ids) => ({ kandidaten: ids.map((id) => titel(id)) }));
  const { titel: an, verworfene } = teileAuf(funde, (fund) => ({ 'movie-1': 'movie-1', 'movie-2': null, 'movie-3': 'movie-4' })[fund.kandidaten[0].id]);
  assert.deepEqual(an.map((t) => t.id), ['movie-1', 'movie-4']);
  assert.deepEqual(verworfene, [funde[1]]);
});

test('Passung: Lieblingsgenre, beliebte Schauspieler und ähnliche Titel zählen, Unbekanntes bleibt offen', () => {
  const leer = { wertung: 7, besetzung: [], regie: [], aehnliche: [] };
  const gute = Array.from({ length: 6 }, (_, i) => titel(`movie-${i + 1}`, { note: 9, genres: [28] }));
  const schlechte = Array.from({ length: 6 }, (_, i) => titel(`movie-${i + 11}`, { note: 3, genres: [27] }));
  const offen = [21, 22, 23, 24, 25].map((n) => titel(`movie-${n}`, { genres: n === 22 ? [27] : n === 21 ? [28] : [] }));
  const merkmale = {
    ...Object.fromEntries([...gute, ...schlechte, ...offen.slice(0, 4)].map((t) => [t.id, leer])),
    'movie-1': { ...leer, besetzung: [7] }, 'movie-2': { ...leer, besetzung: [7], aehnliche: ['movie-24'] },
    'movie-23': { ...leer, besetzung: [7] },
  };
  const passt = bauePassung([...gute, ...schlechte, ...offen], merkmale);
  const [action, horror, star, aehnlich, unbekannt] = offen.map(passt);
  assert.ok(action > 6 && horror < 6 && star > 6 && aehnlich > 6);
  assert.equal(unbekannt, null);
  assert.equal(bauePassung(gute, merkmale)(offen[0]), null);
  assert.deepEqual(merkmaleAus({ vote_count: 3, vote_average: 9, created_by: [{ id: 5 }], recommendations: { results: [{ id: 8 }] } }, 'tv-1'),
    { wertung: null, besetzung: [], regie: [5], reihe: null, aehnliche: ['tv-8'] });
});

test('Netflix-Verlauf: Folgen werden zu Serien, Filme bleiben, das Datum stimmt in jeder Sprache', () => {
  const csv = '﻿Title,Date\r\n"Dark: Staffel 1: Lügen","2.12.21"\r\n"Dark: Staffel 2: Anfang, ""Ende""","13.12.21"\r\n"Dune: Part Two","1.1.24"\r\n'
    + '"Alf: A","1.1.20"\r\n"Alf: B","2.1.20"\r\n"Alf: C","3.1.20"\r\n"Fear Street: Teil 1: 1994","5.1.22"\r\nHeat,6.1.22\r\n';
  const liste = liesVerlauf(csv);
  const eintrag = (name) => liste.find((e) => e.name === name);
  assert.deepEqual(liste.map((e) => e.name), ['Dune: Part Two', 'Heat', 'Fear Street', 'Dark', 'Alf']);
  assert.deepEqual([eintrag('Dark').serie, eintrag('Dark').folgen, eintrag('Dark').gesehen], [true, 2, '2021-12-13']);
  assert.deepEqual([eintrag('Alf').serie, eintrag('Dune: Part Two').serie, eintrag('Heat').gesehen], [true, false, '2022-01-06']);
  const daten = (...tage) => liesVerlauf(`Title,Date\n${tage.map((t, i) => `"F${i}","${t}"`).join('\n')}`).map((e) => e.gesehen);
  assert.deepEqual(daten('12/31/21', '1/2/21'), ['2021-12-31', '2021-01-02']);
  assert.deepEqual(daten('31/12/2021', '1/2/2021'), ['2021-12-31', '2021-02-01']);
  assert.deepEqual(daten('1/2/21'), [null]);
  assert.throws(() => liesVerlauf('Name,Alter\nA,3'));
});

test('Netflix-Verlauf: findet Serien und Filme, auch bei gleichem Namen und Folgen ohne Staffel', async () => {
  const k = (id, name, jahr, stimmen = 900) => ({ titel: titel(id, { jahr }), namen: [name], stimmen });
  const welt = [
    k('movie-1', 'Dark', '2010'), k('tv-2', 'Dark', '2017'), k('movie-3', 'Fear Street: Teil 1: 1994', '2021'),
    k('movie-4', 'Brick', '2006', 1477), k('movie-5', 'Brick', '2025', 830), k('movie-6', 'Brick', '2026', 9000),
    k('movie-7', 'Psycho', '1960', 10000), k('movie-8', 'Psycho', '2024', 60), k('tv-9', 'Queen: A Story', '2023'),
  ];
  const suche = async (begriff, sprache, art) => welt.filter((t) => t.titel.id.startsWith(art) && t.namen[0] === begriff);
  const finde = async (name, serie, original = name) =>
    (await findeImVerlauf({ name, serie, original, gesehen: '2025-07-31' }, suche))?.id;
  assert.equal(await finde('Dark', true, 'Dark: Staffel 1: A'), 'tv-2');
  assert.equal(await finde('Dark', false), 'movie-1');
  assert.equal(await finde('Dark: Lügen', false), 'tv-2');
  assert.equal(await finde('Queen', true, 'Queen: A Story: Folge'), 'tv-9');
  assert.equal(await finde('Fear Street', true, 'Fear Street: Teil 1: 1994'), 'movie-3');
  assert.equal(await finde('Brick', false), 'movie-5');
  assert.equal(await finde('Psycho', false), 'movie-7');
  assert.equal(await finde('Gibt es nicht', false), undefined);
  const zweisprachig = async (begriff, sprache) => {
    const name = sprache === 'de-DE' ? 'Das Leben der Anderen' : 'The Lives of Others';
    return [{ titel: titel('movie-582', { name, jahr: '2006' }), namen: [name], stimmen: 4000 }];
  };
  const leben = { name: 'The Lives of Others', original: 'The Lives of Others', serie: false, gesehen: '2025-09-10' };
  assert.equal((await findeImVerlauf(leben, zweisprachig)).name, 'Das Leben der Anderen');
});

test('Rückblick: Bekanntes zuerst, Reihen rücken vor, Seiten laden erst bei Bedarf', async () => {
  const treffer = (id, stimmen) => ({ titel: titel(id, { poster: '/a.jpg' }), stimmen });
  const seiten = [[treffer('movie-1', 100), treffer('movie-2', 90)], [treffer('movie-3', 80)], []];
  let geholt = 0;
  const stapel = erstelleStapel({ holeSeite: async (n) => { geholt = n; return seiten[n - 1] ?? []; } });
  stapel.nimmAuf([treffer('movie-4', 19)], 5, 'Reihe');
  const fertig = new Set();
  const reihenfolge = [];
  for (let [naechster] = await stapel.naechste((t) => fertig.has(t.id)); naechster; [naechster] = await stapel.naechste((t) => fertig.has(t.id))) {
    reihenfolge.push(naechster.titel.id);
    if (reihenfolge.length === 2) assert.equal(geholt, 1);
    fertig.add(naechster.titel.id);
  }
  assert.deepEqual(reihenfolge, ['movie-1', 'movie-4', 'movie-2', 'movie-3']);
});

test('Rückblick: speichert alles auf einmal, überschreibt keine Note und lässt sich zurücknehmen', () => {
  const vorher = [titel('movie-1', { note: 4, gesehen: '2026-01-01' }), titel('movie-2')];
  const antworten = [
    { titel: titel('movie-1'), antwort: 9, gesehen: null }, { titel: titel('movie-2'), antwort: 8, gesehen: null },
    { titel: titel('movie-3'), antwort: 'merken', gesehen: null }, { titel: titel('tv-4'), antwort: 7, gesehen: '2021-12-13' },
  ];
  const nachher = ausAntworten(antworten)(vorher);
  assert.deepEqual(nachher.map((t) => [t.id, t.note, t.gesehen]),
    [['movie-1', 4, '2026-01-01'], ['movie-2', 8, null], ['movie-3', null, null], ['tv-4', 7, '2021-12-13']]);
  assert.equal(liesSammlung(schreibeSammlung(nachher)).length, 4);
  assert.deepEqual(nimmZurueck(antworten, vorher)(nachher), vorher);
});

test('Merkliste: Vorgezogenes zuerst, dann Passendes, Reihen der Reihe nach, und nichts geht verloren', () => {
  const liste = Array.from({ length: 9 }, (_, i) => titel(`movie-${i + 1}`, { jahr: String(2010 - i) }));
  const werte = { 'movie-8': { stufe: 'irgendwann' }, 'movie-9': { stufe: 'kaum' } };
  const bald = Object.fromEntries([1, 2, 3, 4, 5, 6].map((n) => [`movie-${n}`, { stufe: 'bald' }]));
  const geordnet = ordneEin({ ...werte, ...bald })(liste);
  // 2 und 5 gehören zusammen: 5 ist älter und kommt darum zuerst.
  const hilfen = { passung: (t) => Number(t.id.slice(6)), reiheVon: (t) => (['movie-2', 'movie-5'].includes(t.id) ? 7 : null) };
  const ids = (stand) => teileMerkliste(stand, hilfen).map((a) => a.titel.map((t) => t.id.slice(6)).join(''));
  assert.deepEqual(ids(geordnet), ['65243', '1', '7', '8', '9']);
  const vorne = alsErstes('movie-9')(alsErstes('movie-1')(geordnet));
  assert.deepEqual(ids(vorne), ['91652', '43', '7', '8']);
  assert.deepEqual(ids(spaeter('movie-9')(vorne)), ['16524', '39', '7', '8']);
  assert.equal(liesSammlung(schreibeSammlung(vorne)).length, 9);
  const zurueck = ordneEin(Object.fromEntries(geordnet.map((t) => [t.id, einordnungVon(t)])))(vorne);
  assert.deepEqual(ids(zurueck), ids(geordnet));
  const [gesehen] = bewerteSchnell(vorne[0], 8, null)(vorne);
  assert.deepEqual([gesehen.note, gesehen.stufe, gesehen.vorrang], [8, undefined, undefined]);
});

test('Das Startbild bleibt einen Tag lang gleich und wechselt dann', () => {
  const titel = ['a', 'b', 'c'];
  assert.equal(desTages(titel, '2026-12-14'), desTages(titel, '2026-12-14'));
  assert.equal(new Set(['2026-12-14', '2026-12-15', '2026-12-16'].map((tag) => desTages(titel, tag))).size, 3);
  assert.equal(desTages([], '2026-12-14'), undefined);
});
