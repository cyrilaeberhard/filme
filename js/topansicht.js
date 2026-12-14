// Der Tab «Top»: Rangliste, Zahlen und weitere Bestenlisten als Regale zum Wischen.
import { element, knopf } from './element.js?v=20261214125203';
import { baueRegale, baueZahlen, topTitel } from './topliste.js?v=20261214125203';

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

// karte(titel, text): Listeneintrag. duell, teile: Funktion oder null, wenn es den Knopf nicht braucht.
export function zeichneTop({ raster, liste, typ, jahr, wertungVon, karte, zeigeNote, duell, teile }) {
  const art = typ === 'film' ? 'Filme' : 'Serien';
  const regale = baueRegale(liste, { jahr, wertungVon });
  raster.replaceChildren(element('li', 'abschnitt top',
    regal(`Meine Top ${topTitel(liste).length} ${art}`, topTitel(liste).map((titel) => ({ titel })), karte,
      ...(duell ? [knopf('klein haupt', duell, 'Duell starten')] : []),
      knopf('klein', teile, 'Als Bild')),
    zahlenteil(baueZahlen(liste), typ, zeigeNote),
    ...regale.map(({ name, eintraege }) => regal(name, eintraege, karte))));
}
