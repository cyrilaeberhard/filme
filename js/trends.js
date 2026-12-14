// Was gerade viel geschaut wird, aus den Angaben von TMDB. Reine Logik, ohne Darstellung.
import { baueGeschmack } from './geschmack.js?v=20261214125755';

export const TRENDS_MAX = 10;
const ANBIETER_MAX = 3;
// Unter so vielen Stimmen sagt die Wertung nichts.
const STIMMEN_MIN = 50;

// Die eigenen Abos zuerst. Ohne Auswahl die wichtigsten Anbieter der Schweiz.
export function waehleAnbieter(anbieter, abos) {
  const eigene = anbieter.filter(({ name }) => abos.includes(name));
  return (eigene.length ? eigene : anbieter).slice(0, ANBIETER_MAX);
}

// quellen: [{ name, treffer: [{ titel, schnitt, stimmen }] }], die erste ist die wichtigste.
// Liefert [{ name, eintraege: [{ titel }] }]. «Angesagt und passend für dich» enthält nur Neues.
export function baueTrends(quellen, { liste, istAbgelehnt }) {
  const geschmack = baueGeschmack(liste);
  const bekannt = new Set(liste.map((t) => t.id));
  const alle = [...new Map(quellen.flatMap(({ treffer }) => treffer).map((t) => [t.titel.id, t])).values()];
  const passende = alle
    .filter(({ titel, stimmen }) => stimmen >= STIMMEN_MIN && !bekannt.has(titel.id) && !istAbgelehnt(titel))
    .sort((a, b) => geschmack(b.titel) * b.schnitt - geschmack(a.titel) * a.schnitt);
  const regale = quellen.map(({ name, treffer }) => ({ name, eintraege: treffer }));
  return [...regale.slice(0, 1), { name: 'Angesagt und passend für dich', eintraege: passende }, ...regale.slice(1)]
    .map(({ name, eintraege }) => ({ name, eintraege: eintraege.slice(0, TRENDS_MAX).map(({ titel }) => ({ titel })) }))
    .filter(({ eintraege }) => eintraege.length);
}
