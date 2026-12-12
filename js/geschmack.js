import { GENRES } from './genres.js?v=20261212145312';

// So viele gedachte Durchschnittsnoten zählen bei jedem Genre mit. Sonst würde ein einzelner Film zu viel entscheiden.
const DAEMPFUNG = 2;

// Vergleicht die Noten pro Genre mit der eigenen Durchschnittsnote. Das Ergebnis gibt zu einem Titel
// ein Gewicht: 1 ist neutral, mehr heisst «gefällt meist», weniger «gefällt eher nicht».
export function baueGeschmack(liste) {
  const bewertet = liste.filter((t) => t.note !== null && t.genres?.length);
  const schnitt = bewertet.reduce((summe, t) => summe + t.note, 0) / (bewertet.length || 1);
  const vorlieben = new Map(Object.keys(GENRES).map(Number).map((genre) => {
    const abweichungen = bewertet.filter((t) => t.genres.includes(genre)).map((t) => t.note - schnitt);
    return [genre, abweichungen.reduce((summe, a) => summe + a, 0) / (abweichungen.length + DAEMPFUNG)];
  }));
  return ({ genres }) => {
    if (!genres?.length) return 1;
    return Math.exp(genres.reduce((summe, genre) => summe + (vorlieben.get(genre) ?? 0), 0) / genres.length);
  };
}
