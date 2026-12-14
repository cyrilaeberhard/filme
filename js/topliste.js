// Ranglisten und Zahlen aus den eigenen Noten. Reine Logik, ohne Darstellung.
import { GENRES, hatGenre, vorhandeneGenres } from './genres.js?v=20261214142531';
import { baueVorlieben } from './geschmack.js?v=20261214142531';
import { SKALEN, nachNote } from './sammlung.js?v=20261214142531';

export const TOP = 10;
const GUT = 6;
const SCHLECHT = 4;
const REGAL_MIN = 3;
const GENRE_MIN = 5;
const GENRES_MAX = 6;
// So viele Punkte muss die eigene Note von der Wertung bei TMDB abweichen.
const ABWEICHUNG = 1.5;
const SKALA_HOCH = 3;
// Wer an einem Tag mehr Titel bewertet, trägt nach. Das Datum sagt dann nicht, wann er sie gesehen hat.
const PRO_TAG_MAX = 4;

const bewerteteAus = (liste) => liste.filter((t) => t.note !== null).sort(nachNote);
export const topTitel = (liste) => bewerteteAus(liste).slice(0, TOP);

// Wo weicht der eigene Geschmack von allen anderen ab? richtung 1: besser bewertet, -1: schlechter.
function gegenDenStrom(bewertet, wertungVon, richtung) {
  return bewertet
    .map((titel) => ({ titel, wertung: wertungVon(titel) }))
    .filter(({ wertung }) => wertung !== null)
    .map(({ titel, wertung }) => ({ titel, abstand: (titel.note - wertung) * richtung, text: `TMDB ${wertung.toFixed(1)}` }))
    .filter(({ abstand }) => abstand >= ABWEICHUNG)
    .sort((a, b) => b.abstand - a.abstand);
}

function gesehenIm(jahr, titel) {
  const amTag = (tag) => titel.filter((t) => t.gesehen === tag).length;
  return titel.filter((t) => t.gesehen?.startsWith(jahr) && amTag(t.gesehen) <= PRO_TAG_MAX);
}

// Das Genre, dessen Titel am meisten über dem eigenen Schnitt liegen: { nummer, name } oder null.
export function lieblingsgenre(liste) {
  const bewertet = bewerteteAus(liste);
  const vorlieben = baueVorlieben(bewertet);
  const [bestes] = vorhandeneGenres(bewertet)
    .filter(([nummer]) => bewertet.filter((t) => hatGenre(t, nummer)).length >= REGAL_MIN)
    .sort(([a], [b]) => vorlieben.get(b) - vorlieben.get(a));
  return bestes ? { nummer: bestes[0], name: GENRES[bestes[0]] } : null;
}

// liste: Titel eines Typs. wertungVon(titel): Wertung bei TMDB oder null.
// Liefert [{ name, eintraege: [{ titel, text? }] }]. Zu kurze Listen fehlen.
export function baueRegale(liste, { jahr, wertungVon = () => null }) {
  const bewertet = bewerteteAus(liste);
  const gute = bewertet.filter((t) => t.note >= GUT);
  const vorlieben = baueVorlieben(bewertet);
  const regal = (name, titel) => ({ name, eintraege: titel.map((t) => ({ titel: t })) });
  const genres = vorhandeneGenres(gute)
    .sort(([a], [b]) => vorlieben.get(b) - vorlieben.get(a))
    .map(([nummer, name]) => regal(`Top ${name}`, gute.filter((t) => hatGenre(t, nummer))))
    .filter(({ eintraege }) => eintraege.length >= GENRE_MIN)
    .slice(0, GENRES_MAX);
  const jahrzehnte = [...new Set(gute.map((t) => t.jahr?.slice(0, 3)).filter(Boolean))].sort().reverse()
    .map((anfang) => regal(`Top ${anfang}0er`, gute.filter((t) => t.jahr?.startsWith(anfang))));
  const skalen = Object.entries(SKALEN).map(([feld, name]) => regal(`Am meisten ${name}`, bewertet
    .filter((t) => t.skalen?.[feld] >= SKALA_HOCH).sort((a, b) => b.skalen[feld] - a.skalen[feld])));
  return [
    regal(`Das Beste aus meinem ${jahr}`, gesehenIm(jahr, bewertet).filter((t) => t.note >= GUT)),
    { name: 'Besser als ihr Ruf', eintraege: gegenDenStrom(bewertet, wertungVon, 1) },
    ...genres,
    ...jahrzehnte,
    ...skalen,
    { name: 'Überschätzt', eintraege: gegenDenStrom(bewertet, wertungVon, -1) },
    regal('Die grössten Flops', bewertet.filter((t) => t.note <= SCHLECHT).reverse()),
  ].filter(({ eintraege }) => eintraege.length >= REGAL_MIN)
    .map(({ name, eintraege }) => ({ name, eintraege: eintraege.slice(0, TOP) }));
}

// verteilung: Anzahl Titel mit Note 1 bis 10.
export function baueZahlen(liste) {
  const bewertet = bewerteteAus(liste);
  return {
    anzahl: bewertet.length,
    schnitt: bewertet.reduce((summe, t) => summe + t.note, 0) / (bewertet.length || 1),
    stunden: Math.round(bewertet.reduce((summe, t) => summe + (t.laenge ?? 0), 0) / 60),
    genre: lieblingsgenre(bewertet)?.name ?? null,
    verteilung: Array.from({ length: 10 }, (_, i) => bewertet.filter((t) => t.note === i + 1).length),
  };
}
