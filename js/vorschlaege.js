import { istSerie } from './sammlung.js?v=20261213171609';

const QUELLEN_MAX = 25;
const VORSCHLAEGE_MAX = 24;
const AEHNLICHE_MAX = 10;
const STIMMEN_MIN = 50;
const GEWICHT_MERKLISTE = 2;
const GEWICHT_SCHAUSPIELER = 6;

// Note 10 zählt stark dafür, 5 gar nicht, darunter spricht ein Titel gegen Ähnliches.
const gewicht = (titel) => (titel.note === null ? GEWICHT_MERKLISTE : titel.note - 5);

const stand = (titel) => titel.gesehen ?? titel.hinzugefuegt;

// Die Titel, die am meisten über den Geschmack sagen; bei Gleichstand die neusten.
export const waehleQuellen = (liste, typ) =>
  liste
    .filter((t) => istSerie(t) === (typ === 'serie') && gewicht(t) !== 0)
    .sort((a, b) => Math.abs(gewicht(b)) - Math.abs(gewicht(a)) || stand(b).localeCompare(stand(a)))
    .slice(0, QUELLEN_MAX);

// Eine Quelle hat ein Gewicht, einen Grund und Treffer: [{ titel, schnitt, stimmen }], beste zuerst.
export const quelleAusTitel = (titel, treffer) => ({
  gewicht: gewicht(titel),
  grund: titel.note === null ? `Passt zu «${titel.name}» auf deiner Merkliste` : `Weil dir «${titel.name}» gefällt`,
  treffer,
});
export const quelleAusPerson = (person, treffer) => ({
  gewicht: GEWICHT_SCHAUSPIELER,
  grund: `Mit ${person.name}`,
  treffer,
});

// Ähnliches zu einem einzelnen Titel, ohne schon Gesehenes. TMDB sagt, was ähnlich ist;
// geschmack (siehe geschmack.js) zieht nach vorne, was zu den eigenen Noten passt.
export function waehleAehnliche(liste, treffer, geschmack) {
  const gesehen = new Set(liste.filter((t) => t.note !== null).map((t) => t.id));
  return treffer
    .filter(({ titel, stimmen }) => !gesehen.has(titel.id) && stimmen >= STIMMEN_MIN)
    .map(({ titel }, rang) => ({ titel, punkte: geschmack(titel) / (1 + rang / 10) }))
    .sort((a, b) => b.punkte - a.punkte)
    .map(({ titel }) => titel)
    .slice(0, AEHNLICHE_MAX);
}

export function berechneVorschlaege(liste, quellen) {
  const bekannt = new Set(liste.map((t) => t.id));
  const beitraege = quellen.flatMap(({ gewicht: wucht, grund, treffer }) =>
    treffer
      .map(({ titel, schnitt, stimmen }, rang) => ({
        titel, grund, stimmen, punkte: (wucht * (schnitt / 10)) / (1 + rang / 10),
      }))
      .filter(({ titel, stimmen }) => !bekannt.has(titel.id) && stimmen >= STIMMEN_MIN));

  return Object.values(Object.groupBy(beitraege, ({ titel }) => titel.id))
    .map((gruppe) => {
      const [staerkster] = gruppe.toSorted((a, b) => b.punkte - a.punkte);
      return {
        titel: staerkster.titel,
        grund: staerkster.grund,
        punkte: gruppe.reduce((summe, { punkte }) => summe + punkte, 0),
      };
    })
    .filter(({ punkte }) => punkte > 0)
    .sort((a, b) => b.punkte - a.punkte)
    .slice(0, VORSCHLAEGE_MAX);
}
