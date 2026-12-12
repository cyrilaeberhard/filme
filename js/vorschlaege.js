import { istSerie } from './sammlung.js';

const QUELLEN_MAX = 25;
const VORSCHLAEGE_MAX = 24;
const STIMMEN_MIN = 50;
const GEWICHT_MERKLISTE = 2;

// Note 10 zählt stark dafür, 5 gar nicht, darunter spricht ein Titel gegen Ähnliches.
const gewicht = (titel) => (titel.note === null ? GEWICHT_MERKLISTE : titel.note - 5);

const stand = (titel) => titel.gesehen ?? titel.hinzugefuegt;

// Die Titel, die am meisten über den Geschmack sagen; bei Gleichstand die neusten.
export const waehleQuellen = (liste, typ) =>
  liste
    .filter((t) => istSerie(t) === (typ === 'serie') && gewicht(t) !== 0)
    .sort((a, b) => Math.abs(gewicht(b)) - Math.abs(gewicht(a)) || stand(b).localeCompare(stand(a)))
    .slice(0, QUELLEN_MAX);

const begruende = (quelle) =>
  quelle.note === null ? `Passt zu «${quelle.name}» auf deiner Merkliste` : `Weil dir «${quelle.name}» gefällt`;

// empfehlungen: [{ quelle, treffer: [{ titel, schnitt, stimmen }] }], beste Treffer zuerst.
export function berechneVorschlaege(liste, empfehlungen) {
  const bekannt = new Set(liste.map((t) => t.id));
  const beitraege = empfehlungen.flatMap(({ quelle, treffer }) =>
    treffer
      .map(({ titel, schnitt, stimmen }, rang) => ({
        titel, quelle, stimmen, punkte: (gewicht(quelle) * (schnitt / 10)) / (1 + rang / 10),
      }))
      .filter(({ titel, stimmen }) => !bekannt.has(titel.id) && stimmen >= STIMMEN_MIN));

  return Object.values(Object.groupBy(beitraege, ({ titel }) => titel.id))
    .map((gruppe) => {
      const [staerkster] = gruppe.toSorted((a, b) => b.punkte - a.punkte);
      return {
        titel: staerkster.titel,
        grund: begruende(staerkster.quelle),
        punkte: gruppe.reduce((summe, { punkte }) => summe + punkte, 0),
      };
    })
    .filter(({ punkte }) => punkte > 0)
    .sort((a, b) => b.punkte - a.punkte)
    .slice(0, VORSCHLAEGE_MAX);
}
