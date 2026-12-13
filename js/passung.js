// Schätzt, welche Note ein Titel bekommen würde: aus den eigenen Noten und Angaben von TMDB.
// Geprüft im Dezember 2026 an 68 Noten, jede ohne sie selbst und ohne Teile derselben Reihe vorhergesagt:
// im Schnitt 1,4 daneben. Immer den eigenen Durchschnitt zu raten liegt 1,9 daneben.
import { baueVorlieben } from './geschmack.js?v=20261213181454';

const SPEICHER = 'filme.merkmale';
const BEWERTET_MIN = 10;
const GLEICHZEITIG = 8;
const BESETZUNG = 8;
// Unter so vielen Stimmen sagt der Schnitt von TMDB nichts.
const STIMMEN_MIN = 50;
// So viele gedachte Durchschnittsnoten zählen mit, damit ein einzelner Titel nicht zu viel entscheidet.
const DAEMPFUNG = { person: 2, aehnlich: 1 };
const GEWICHT = { leute: 0.5, aehnlich: 0.5 };

const summe = (zahlen) => zahlen.reduce((s, z) => s + z, 0);
const schnitt = (zahlen) => summe(zahlen) / (zahlen.length || 1);
const gedaempft = (zahlen, daempfung) => summe(zahlen) / (zahlen.length + daempfung);

// Aus der Antwort von TMDB nur das, was für die Schätzung zählt.
export function merkmaleAus(d, id) {
  const [art] = id.split('-');
  const regie = (d.credits?.crew ?? []).filter((p) => p.job === 'Director');
  return {
    wertung: d.vote_count >= STIMMEN_MIN ? d.vote_average : null,
    besetzung: (d.credits?.cast ?? []).slice(0, BESETZUNG).map((p) => p.id),
    regie: [...regie, ...(d.created_by ?? [])].map((p) => p.id),
    aehnliche: (d.recommendations?.results ?? []).map((t) => `${t.media_type ?? art}-${t.id}`),
  };
}

// Liefert zu einem Titel die geschätzte Note von 1 bis 10, oder null, wenn zu wenig bekannt ist.
export function bauePassung(liste, merkmale) {
  const bewertet = liste.filter((t) => t.note !== null && merkmale[t.id]);
  if (bewertet.length < BEWERTET_MIN) return () => null;
  const mittel = schnitt(bewertet.map((t) => t.note));
  const mittlereWertung = schnitt(bewertet.map((t) => merkmale[t.id].wertung).filter((w) => w !== null));
  const vorlieben = baueVorlieben(bewertet);
  const abweichungen = (passt) => bewertet.filter((t) => passt(merkmale[t.id], t)).map((t) => t.note - mittel);
  const fuerPersonen = (personen, feld) =>
    summe(personen.map((id) => gedaempft(abweichungen((m) => m[feld].includes(id)), DAEMPFUNG.person)));

  return (titel) => {
    const eigene = merkmale[titel.id];
    if (!eigene) return null;
    const genre = schnitt((titel.genres ?? []).map((g) => vorlieben.get(g) ?? 0));
    const wertung = eigene.wertung === null ? 0 : eigene.wertung - mittlereWertung;
    const leute = fuerPersonen(eigene.besetzung, 'besetzung') + fuerPersonen(eigene.regie, 'regie');
    const aehnlich = gedaempft(
      abweichungen((m, t) => m.aehnliche.includes(titel.id) || eigene.aehnliche.includes(t.id)), DAEMPFUNG.aehnlich);
    const note = mittel + genre + wertung + GEWICHT.leute * leute + GEWICHT.aehnlich * aehnlich;
    return Math.min(10, Math.max(1, note));
  };
}

// Beste Passung zuerst, Unbekanntes zuletzt.
export const nachPassung = (passung) => (a, b) => (passung(b) ?? 0) - (passung(a) ?? 0);

function liesGemerkte() {
  try {
    return JSON.parse(localStorage.getItem(SPEICHER)) ?? {};
  } catch {
    return {};
  }
}

// Fragt nur ab, was dieses Gerät noch nicht kennt. Was scheitert, versucht der nächste Aufruf nochmals.
export async function ladeMerkmale(liste, hole) {
  const bekannt = liesGemerkte();
  const fehlende = liste.map((t) => t.id).filter((id) => !bekannt[id]);
  const gruppen = Array.from({ length: Math.ceil(fehlende.length / GLEICHZEITIG) }, (_, i) =>
    fehlende.slice(i * GLEICHZEITIG, (i + 1) * GLEICHZEITIG));
  const neue = await gruppen.reduce(async (bisher, gruppe) => [
    ...await bisher,
    ...await Promise.all(gruppe.map((id) => hole(id).then((d) => [[id, merkmaleAus(d, id)]], () => []))),
  ], Promise.resolve([]));
  const alle = { ...bekannt, ...Object.fromEntries(neue.flat()) };
  // Nur was noch in der Sammlung steht, sonst wächst der Speicher immer weiter.
  const merkmale = Object.fromEntries(liste.filter((t) => alle[t.id]).map((t) => [t.id, alle[t.id]]));
  try {
    if (fehlende.length) localStorage.setItem(SPEICHER, JSON.stringify(merkmale));
  } catch {
    // Kein Platz: Dann fragt der nächste Besuch wieder nach.
  }
  return merkmale;
}
