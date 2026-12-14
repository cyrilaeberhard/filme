// Abzeichen mit Stufen, berechnet aus der ganzen Sammlung.
import { istSerie } from './sammlung.js?v=20261214125755';

const jahrzehnt = (titel) => titel.jahr?.slice(0, 3);
const verschiedene = (werte) => new Set(werte.filter((wert) => wert !== undefined)).size;

// zaehle(bewertete Titel) liefert den Stand, ziele sind die Stufen.
const ABZEICHEN = [
  { name: 'Sammler', zeichen: '🎬', was: 'Titel bewertet', ziele: [10, 50, 100, 250, 500], zaehle: (t) => t.length },
  { name: 'Marathon', zeichen: '🍿', was: 'Stunden Film', ziele: [24, 100, 250, 500, 1000], zaehle: (t) => Math.floor(t.reduce((s, { laenge = 0 }) => s + laenge, 0) / 60) },
  { name: 'Zeitreise', zeichen: '⏳', was: 'Jahrzehnte', ziele: [3, 5, 8, 10], zaehle: (t) => verschiedene(t.map(jahrzehnt)) },
  { name: 'Allesschauer', zeichen: '🎭', was: 'Genres', ziele: [5, 10, 15, 20], zaehle: (t) => verschiedene(t.flatMap(({ genres = [] }) => genres)) },
  { name: 'Serienfan', zeichen: '📺', was: 'Serien bewertet', ziele: [5, 10, 25, 50], zaehle: (t) => t.filter(istSerie).length },
  { name: 'Meisterwerke', zeichen: '🏆', was: 'Titel mit Note 10', ziele: [1, 5, 10, 25], zaehle: (t) => t.filter(({ note }) => note === 10).length },
  { name: 'Harter Kritiker', zeichen: '🍅', was: 'Titel mit Note 1 bis 3', ziele: [3, 10, 25, 50], zaehle: (t) => t.filter(({ note }) => note <= 3).length },
  { name: 'Schiedsrichter', zeichen: '⚖️', was: 'Titel im Duell geordnet', ziele: [4, 20, 50, 100], zaehle: (t) => t.filter(({ rang }) => rang).length },
  { name: 'Wortkünstler', zeichen: '✍️', was: 'Kommentare', ziele: [5, 20, 50, 100], zaehle: (t) => t.filter(({ kommentar }) => kommentar).length },
];

// Liefert pro Abzeichen { name, zeichen, was, stufe, stufen, stand, ziel }. ziel ist null, wenn alles erreicht ist.
export function berechneAbzeichen(liste) {
  const bewertet = liste.filter((t) => t.note !== null);
  return ABZEICHEN.map(({ ziele, zaehle, ...angaben }) => {
    const stand = zaehle(bewertet);
    return {
      ...angaben, stand, stufen: ziele.length,
      stufe: ziele.filter((ziel) => stand >= ziel).length,
      ziel: ziele.find((ziel) => stand < ziel) ?? null,
    };
  });
}
