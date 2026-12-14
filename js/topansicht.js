// Der Tab «Top»: Rangliste, Zahlen und weitere Bestenlisten als Regale zum Wischen.
import { element, knopf } from './element.js?v=20261214125755';
import { baueRegale, baueZahlen, topTitel } from './topliste.js?v=20261214125755';

// eintraege: [{ titel, text }]. Den Platz zählt das Stylesheet.
function regal(name, eintraege, karte, ...knoepfe) {
  const reihe = element('ol', 'regal', ...eintraege.map(({ titel, text = '' }) => karte(titel, text)));
  reihe.setAttribute('aria-label', name);
  return element('section', '', element('div', 'regalkopf', element('h2', '', name), ...knoepfe), reihe);
}

function kachel(wert, text) {
  return element('div', 'kachel', element('dt', '', text), element('dd', '', wert));
}

// Jeder Balken ist ein Knopf: Er zeigt die Titel mit dieser Note.
function notenbild(verteilung, zeigeNote) {
  const hoechste = Math.max(...verteilung);
  const balken = verteilung.map((anzahl, i) => {
    const saeule = element('span', 'saeule');
    saeule.style.setProperty('--anteil', anzahl / hoechste);
    const wahl = knopf('balken', () => zeigeNote(i + 1),
      element('span', 'anzahl', anzahl ? String(anzahl) : ''), saeule, element('span', 'stelle', String(i + 1)));
    wahl.disabled = !anzahl;
    wahl.title = `Note ${i + 1}: ${anzahl} Titel`;
    wahl.setAttribute('aria-label', `Note ${i + 1}: ${anzahl} Titel zeigen`);
    return wahl;
  });
  const bild = element('div', 'notenbild', ...balken);
  bild.setAttribute('role', 'group');
  bild.setAttribute('aria-label', 'Wie oft ich welche Note gebe');
  return bild;
}

function zahlenteil({ anzahl, schnitt, stunden, genre, verteilung }, typ, zeigeNote) {
  return element('section', 'zahlen',
    element('div', 'regalkopf', element('h2', '', 'In Zahlen')),
    element('dl', 'kacheln',
      kachel(String(anzahl), typ === 'film' ? 'Filme bewertet' : 'Serien bewertet'),
      kachel(schnitt.toLocaleString('de-CH', { minimumFractionDigits: 1, maximumFractionDigits: 1 }), 'Note im Schnitt'),
      ...(stunden ? [kachel(`${stunden} Std.`, 'Laufzeit')] : []),
      ...(genre ? [kachel(genre, 'Lieblingsgenre')] : [])),
    element('p', 'info', 'Wie oft ich welche Note gebe. Ein Tipp zeigt die Titel.'),
    notenbild(verteilung, zeigeNote));
}

function spielKnopf(zeichen, name, text, beiKlick) {
  const bildchen = element('span', 'zeichen', zeichen);
  bildchen.setAttribute('aria-hidden', 'true');
  return knopf('spiel', beiKlick, bildchen, element('span', '', element('b', '', name), element('span', 'info', text)));
}

function abzeichenKarte({ name, zeichen, was, stufe, stufen, stand, ziel }) {
  const bildchen = element('span', 'zeichen', zeichen);
  bildchen.setAttribute('aria-hidden', 'true');
  const fortschritt = element('progress');
  Object.assign(fortschritt, { max: ziel ?? 1, value: ziel ? stand : 1 });
  fortschritt.setAttribute('aria-label', `${name}: Fortschritt`);
  return element('li', stufe ? 'abzeichen' : 'abzeichen offen', bildchen,
    element('b', '', name),
    element('span', 'info', stufe ? `Stufe ${stufe} von ${stufen}` : 'Noch offen'),
    fortschritt,
    element('span', 'info', ziel ? `${stand} von ${ziel} ${was}` : `${stand} ${was}`));
}

function abzeichenteil(abzeichen) {
  return element('section', '', element('div', 'regalkopf', element('h2', '', 'Abzeichen')),
    element('p', 'info', 'Für Filme und Serien zusammen.'),
    element('ul', 'abzeichenliste', ...abzeichen.map(abzeichenKarte)));
}

// Die Trends kommen von TMDB und erscheinen, sobald sie da sind. Der Rest wartet nicht darauf.
function trendteil(ladeTrends, karte) {
  const meldung = element('p', 'info', 'Wird geladen …');
  meldung.setAttribute('role', 'status');
  const teil = element('div', 'top', element('section', '', element('div', 'regalkopf', element('h2', '', 'Top 10 diese Woche')), meldung));
  ladeTrends().then(
    (regale) => teil.replaceChildren(
      ...regale.map(({ name, eintraege }) => regal(name, eintraege, karte)),
      element('p', 'info', 'Beliebtheit laut TMDB, Streaming in der Schweiz laut JustWatch.')),
    (fehler) => { meldung.textContent = `Die Trends lassen sich nicht laden. ${fehler.message}`; });
  return teil;
}

// ladeTrends: Funktion oder null für Besucher, denn ohne TMDB-Key gibt es keine Trends.
// karte(titel, text): Listeneintrag. duell, teile: Funktion oder null, wenn es den Knopf nicht braucht.
export function zeichneTop({ raster, liste, typ, jahr, wertungVon, karte, trendKarte, ladeTrends, zeigeNote, duell, teile, story, quiz, abzeichen }) {
  const art = typ === 'film' ? 'Filme' : 'Serien';
  const regale = baueRegale(liste, { jahr, wertungVon });
  const trends = ladeTrends ? [trendteil(ladeTrends, trendKarte)] : [];
  if (!liste.length) return raster.replaceChildren(element('li', 'abschnitt top', ...trends));
  raster.replaceChildren(element('li', 'abschnitt top',
    ...trends,
    regal(`Meine Top ${topTitel(liste).length} ${art}`, topTitel(liste).map((titel) => ({ titel })), karte,
      ...(duell ? [knopf('klein haupt', duell, 'Duell starten')] : []),
      knopf('klein', teile, 'Als Bild')),
    element('div', 'spiele',
      spielKnopf('✨', typ === 'film' ? 'Film-Story' : 'Serien-Story', 'Mein Geschmack in ein paar Bildern', story),
      spielKnopf('🎯', 'Quiz', 'Was habe ich besser bewertet?', quiz)),
    zahlenteil(baueZahlen(liste), typ, zeigeNote),
    abzeichenteil(abzeichen),
    ...regale.map(({ name, eintraege }) => regal(name, eintraege, karte))));
}
