// Das eigene Filmprofil als Story: eine Aussage pro Bild, ein Tipp führt weiter.
import { bild } from './bild.js?v=20261214125755';
import { element, knopf } from './element.js?v=20261214125755';
import { hatGenre } from './genres.js?v=20261214125755';
import { alsDauer } from './infos.js?v=20261214125755';
import { baueZahlen, lieblingsgenre, topTitel } from './topliste.js?v=20261214125755';

const JAHRZEHNT_MIN = 3;
const schnitt = (titel) => titel.reduce((summe, t) => summe + t.note, 0) / titel.length;
const alsNote = (zahl) => zahl.toLocaleString('de-CH', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

function bestesJahrzehnt(bewertet) {
  const anfaenge = [...new Set(bewertet.map((t) => t.jahr?.slice(0, 3)).filter(Boolean))];
  const [bestes] = anfaenge
    .map((anfang) => ({ anfang, titel: bewertet.filter((t) => t.jahr?.startsWith(anfang)) }))
    .filter(({ titel }) => titel.length >= JAHRZEHNT_MIN)
    .sort((a, b) => schnitt(b.titel) - schnitt(a.titel));
  return bestes;
}

// liste: Titel eines Typs. Liefert [{ klein, gross, text, titel }], titel sind die gezeigten Poster.
// Was die Daten nicht hergeben, fehlt.
export function baueStory(liste, typ) {
  const art = typ === 'film' ? 'Filme' : 'Serien';
  const bewertet = liste.filter((t) => t.note !== null);
  if (!bewertet.length) return [];
  const { anzahl, stunden, verteilung } = baueZahlen(bewertet);
  const beste = topTitel(bewertet);
  const genre = lieblingsgenre(bewertet);
  const mitJahr = bewertet.filter((t) => t.jahr).sort((a, b) => a.jahr.localeCompare(b.jahr));
  const jahrzehnt = bestesJahrzehnt(bewertet);
  const [laengster] = bewertet.filter((t) => t.laenge).sort((a, b) => b.laenge - a.laenge);
  const tage = stunden / 24;
  const haeufigste = verteilung.lastIndexOf(Math.max(...verteilung)) + 1;
  return [
    {
      klein: 'So viel habe ich gesehen', gross: `${anzahl} ${art}`, titel: beste.slice(0, 3),
      text: tage >= 1 ? `Das sind ${stunden} Stunden, also ${alsNote(tage)} Tage am Stück.` : '',
    },
    {
      klein: 'Im Schnitt gebe ich', gross: alsNote(schnitt(bewertet)), titel: [],
      text: `Am häufigsten die ${haeufigste}. Eine 10 gab es ${verteilung[9] ? `nur ${verteilung[9]} Mal` : 'noch nie'}.`,
    },
    genre && {
      klein: 'Am liebsten mag ich', gross: genre.name, titel: beste.concat(bewertet).filter((t, i, alle) => hatGenre(t, genre.nummer) && alle.indexOf(t) === i).slice(0, 3),
      text: `${bewertet.filter((t) => hatGenre(t, genre.nummer)).length} ${art} davon, im Schnitt mit ${alsNote(schnitt(bewertet.filter((t) => hatGenre(t, genre.nummer))))}.`,
    },
    mitJahr.length > 1 && mitJahr[0].jahr !== mitJahr.at(-1).jahr && {
      klein: 'Meine Zeitreise', gross: `${mitJahr[0].jahr} bis ${mitJahr.at(-1).jahr}`, titel: [mitJahr[0], mitJahr.at(-1)],
      text: jahrzehnt ? `Die besten Noten bekommen die ${jahrzehnt.anfang}0er.` : '',
    },
    laengster && {
      klein: 'So lange sass ich für einen Film', gross: alsDauer(laengster.laenge), titel: [laengster], text: `«${laengster.name}»`,
    },
    { klein: 'Und mein Platz 1 ist', gross: beste[0].name, titel: [beste[0]], text: `Note ${beste[0].note}` },
  ].filter(Boolean);
}

export function erstelleStory(seiten) {
  let nummer = 0;
  const balken = element('div', 'storybalken', ...seiten.map(() => element('span')));
  balken.setAttribute('aria-hidden', 'true');
  const seite = element('div', 'storyseite');
  seite.setAttribute('aria-live', 'polite');
  const zurueck = knopf('klein', () => blaettere(-1), 'Zurück');
  const weiter = knopf('haupt', () => blaettere(1), '');

  function zeichne() {
    const { klein, gross, text, titel } = seiten[nummer];
    [...balken.children].forEach((strich, i) => strich.classList.toggle('voll', i <= nummer));
    seite.replaceChildren(element('div', 'storyinhalt',
      element('p', '', klein), element('h3', '', gross),
      ...(titel.length ? [element('div', 'storyposter', ...titel.map((t) => bild(t)))] : []),
      element('p', '', text)));
    zurueck.disabled = nummer === 0;
    weiter.textContent = nummer === seiten.length - 1 ? 'Von vorn' : 'Weiter';
  }
  function blaettere(schritt) {
    nummer = (nummer + schritt + seiten.length) % seiten.length;
    zeichne();
  }
  // Auch ein Tipp auf das Bild führt weiter, wie man es von Storys kennt. Für die Tastatur gibt es die Knöpfe.
  seite.addEventListener('click', () => blaettere(1));

  const ansicht = element('div', 'story', balken, seite, element('div', 'knoepfe', zurueck, weiter));
  return function zeige(ort) {
    ort.replaceChildren(ansicht);
    zeichne();
  };
}
