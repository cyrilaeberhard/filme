import { GENRES } from './genres.js?v=20261214124458';

// So viele gedachte Durchschnittsnoten zählen bei jedem Genre mit. Sonst würde ein einzelner Film zu viel entscheiden.
const DAEMPFUNG = 2;

// Ab so viel über dem eigenen Schnitt gilt ein Genre als beliebt.
const BELIEBT = 0.3;

// Vergleicht die Noten pro Genre mit der eigenen Durchschnittsnote.
export function baueVorlieben(liste) {
  const bewertet = liste.filter((t) => t.note !== null && t.genres?.length);
  const schnitt = bewertet.reduce((summe, t) => summe + t.note, 0) / (bewertet.length || 1);
  return new Map(Object.keys(GENRES).map(Number).map((genre) => {
    const abweichungen = bewertet.filter((t) => t.genres.includes(genre)).map((t) => t.note - schnitt);
    return [genre, abweichungen.reduce((summe, a) => summe + a, 0) / (abweichungen.length + DAEMPFUNG)];
  }));
}

// Nennt das liebste Genre eines Titels, oder nichts, wenn keines heraussticht.
export function grundAusGeschmack(liste) {
  const vorlieben = baueVorlieben(liste);
  return ({ genres = [] }) => {
    const [bestes] = genres.toSorted((a, b) => (vorlieben.get(b) ?? 0) - (vorlieben.get(a) ?? 0));
    return (vorlieben.get(bestes) ?? 0) >= BELIEBT ? `${GENRES[bestes]} magst du meist` : '';
  };
}

// Gibt zu einem Titel ein Gewicht: 1 ist neutral, mehr heisst «gefällt meist», weniger «gefällt eher nicht».
export function baueGeschmack(liste) {
  const vorlieben = baueVorlieben(liste);
  return ({ genres }) => {
    if (!genres?.length) return 1;
    return Math.exp(genres.reduce((summe, genre) => summe + (vorlieben.get(genre) ?? 0), 0) / genres.length);
  };
}
