// Der Tab «Entdecken»: eine Suche für Titel und Reihen. Ohne Suchbegriff stehen dort
// persönliche Vorschläge, angefangene Reihen und bekannte Reihen zum Stöbern.
import { bild } from './bild.js?v=20261213162635';
import { element, knopf } from './element.js?v=20261213162635';
import { hatGenre } from './genres.js?v=20261213162635';
import { UNIVERSEN, findeUniversum, mitStand } from './reihen.js?v=20261213162635';
import { BEKANNTE_REIHEN } from './reihenliste.js?v=20261213162635';
import { istSerie } from './sammlung.js?v=20261213162635';

const SUCHPAUSE = 300;
const VORSCHLAEGE_KURZ = 8;

// Jede Zeichnung bekommt eine Nummer. Kommt eine Antwort für eine ältere zurück, verfällt sie.
let lauf = 0;
// Die Suche, deren Treffer gerade dastehen. Sie werden nach dem Speichern ohne Flackern erneuert.
let gezeigteSuche = '';
export const beendeEntdecken = () => { lauf += 1; };

// daten: { infosZu, reiheZu, sucheReihen, sucheTitel }, alle mit Promise.
async function ladeUeberFilm(id, { infosZu, reiheZu }) {
  const { belongs_to_collection: sammlung } = await infosZu(`movie-${id}`);
  if (!sammlung) throw new Error('TMDB führt dazu keine Reihe.');
  return reiheZu(sammlung.id);
}

const ausUniversum = (reihe, { infosZu }) => ({
  name: reihe.name,
  lade: async () => {
    const infos = await infosZu(reihe.erscheinung[0].id).catch(() => null);
    return { ...reihe, poster: infos?.poster_path ?? null };
  },
});

// Reihen, aus denen schon ein Film in der Sammlung steht.
// ponytail: eine Abfrage pro Film der Sammlung; bei vielen hundert Filmen die Reihe mitspeichern.
async function holeAngefangene(filme, { infosZu, reiheZu }) {
  const infos = await Promise.allSettled(filme.filter((t) => !findeUniversum(t.id)).map((t) => infosZu(t.id)));
  const ids = new Set(infos.map((e) => e.value?.belongs_to_collection?.id).filter(Boolean));
  const reihen = await Promise.allSettled([...ids].map(reiheZu));
  return reihen.filter((e) => e.status === 'fulfilled' && e.value.erscheinung.length > 1).map((e) => e.value);
}

function reihenKarte(eintrag, { liste, heute, oeffneReihe }) {
  const info = element('span', 'info');
  const inhalt = knopf('karte', () => oeffneReihe(eintrag), bild({ name: eintrag.name, poster: null }),
    element('span', 'name', eintrag.name), info);
  const fuelle = async () => {
    try {
      const reihe = await eintrag.lade();
      const { gesehen, eintraege } = mitStand(reihe.erscheinung, liste, heute);
      info.textContent = `${gesehen} von ${eintraege.length} gesehen`;
      if (reihe.poster) inhalt.querySelector('.bild').replaceWith(bild({ name: eintrag.name, poster: reihe.poster }));
    } catch {
      // Die Karte bleibt mit Namen stehen, der Fehler erscheint beim Antippen.
    }
  };
  return { knoten: element('li', '', inhalt), fuelle };
}

// abschnitte: [Überschrift, Karten]; eine Karte ist { knoten, fuelle? }.
// Reihen werden erst geladen, wenn sie in Sicht kommen. Sonst wären es Hunderte Abfragen auf einmal.
function zeige(raster, abschnitte) {
  const fuellen = new Map();
  const beobachter = new IntersectionObserver((sichtungen) => {
    for (const { target, isIntersecting } of sichtungen) {
      if (isIntersecting) {
        beobachter.unobserve(target);
        fuellen.get(target)();
      }
    }
  }, { rootMargin: '200px' });

  const knoten = abschnitte.filter(([, karten]) => karten.length).flatMap(([titel, karten]) => {
    karten.filter((k) => k.fuelle).forEach((k) => fuellen.set(k.knoten, k.fuelle));
    return [element('li', 'abschnitt', element('h2', '', titel)), ...karten.map((k) => k.knoten)];
  });
  raster.replaceChildren(...knoten);
  fuellen.forEach((_, ziel) => beobachter.observe(ziel));
}

const volleBreite = (...inhalt) => ({ knoten: element('li', 'abschnitt', ...inhalt) });

const fehlerText = (fehler) =>
  (fehler instanceof TypeError ? 'TMDB ist nicht erreichbar. Bist du online?' : fehler.message);

function titelTreffer(treffer, { liste, typ, titelKarte }) {
  const passtZumTyp = (t) => Number(istSerie(t) === (typ === 'serie'));
  return treffer.toSorted((a, b) => passtZumTyp(b) - passtZumTyp(a)).map((gefunden) => {
    const vorhanden = liste.find((t) => t.id === gefunden.id);
    const art = istSerie(gefunden) ? 'Serie' : 'Film';
    const stand = vorhanden && (vorhanden.note === null ? 'auf der Merkliste' : 'schon bewertet');
    return { knoten: titelKarte(vorhanden ?? gefunden, undefined, [art, stand].filter(Boolean).join(', ')) };
  });
}

async function zeigeSuche(begriff, angaben, gilt) {
  const { raster, melde, daten, typ } = angaben;
  const suche = `${typ} ${begriff}`;
  if (suche !== gezeigteSuche) {
    gezeigteSuche = '';
    raster.replaceChildren();
    melde('Wird gesucht …');
    await new Promise((fertig) => setTimeout(fertig, SUCHPAUSE));
    if (!gilt()) return;
  }
  const [titel, reihen] = await Promise.allSettled([
    daten.sucheTitel(begriff),
    typ === 'film' ? daten.sucheReihen(begriff) : [],
  ]);
  if (!gilt()) return;
  if (titel.status === 'rejected') return melde(fehlerText(titel.reason));

  gezeigteSuche = suche;
  const klein = begriff.toLocaleLowerCase('de');
  const welten = typ === 'film' ? UNIVERSEN.filter((u) => u.name.toLocaleLowerCase('de').includes(klein)) : [];
  const gefundeneReihen = [
    ...welten.map((u) => ausUniversum(u, daten)),
    ...(reihen.value ?? []).map(({ id, name }) => ({ name, lade: () => daten.reiheZu(id) })),
  ];
  const treffer = titelTreffer(titel.value, angaben);
  zeige(raster, [
    ['Filme und Serien', treffer],
    ['Reihen', gefundeneReihen.map((eintrag) => reihenKarte(eintrag, angaben))],
  ]);
  melde(treffer.length + gefundeneReihen.length ? '' : 'Nichts gefunden.');
}

function vorschlagsKarten({ liste, typ, genre, vorschlaege, alleVorschlaege, zeigeAlle, vorschlagsKarte }) {
  if (vorschlaege?.typ !== typ) return [volleBreite('Vorschläge werden gesucht …')];
  if (vorschlaege.fehler) return [volleBreite(vorschlaege.fehler)];
  // Eben Gemerktes verschwindet sofort, auch wenn die neue Berechnung noch läuft.
  const offene = vorschlaege.eintraege.filter(({ titel }) => !liste.some((t) => t.id === titel.id));
  if (!offene.length) {
    const art = typ === 'film' ? 'Filme' : 'Serien';
    return [volleBreite(`Noch keine Vorschläge. Bewerte ein paar ${art} mit 6 oder mehr, oder markiere Schauspieler.`)];
  }
  const passende = offene.filter(({ titel }) => hatGenre(titel, genre));
  if (!passende.length) return [volleBreite('Keine Vorschläge in dieser Kategorie.')];
  const sichtbar = alleVorschlaege ? passende : passende.slice(0, VORSCHLAEGE_KURZ);
  const mehr = passende.length > sichtbar.length
    ? [volleBreite(knopf('', zeigeAlle, `Alle ${passende.length} Vorschläge zeigen`))]
    : [];
  return [...sichtbar.map(({ titel, grund }) => ({ knoten: vorschlagsKarte(titel, grund) })), ...mehr];
}

function reihenAbschnitte(angefangene, filme, angaben) {
  const { daten } = angaben;
  const begonnen = (reihe) => reihe.erscheinung.some((f) => filme.some((t) => t.id === f.id));
  const welten = (auswahl) => UNIVERSEN.filter(auswahl).map((u) => ausUniversum(u, daten));
  const abgedeckt = new Set(angefangene.flatMap((r) => r.erscheinung.map((f) => f.id)));
  const deine = [
    ...welten(begonnen),
    ...angefangene.map((reihe) => ({ name: reihe.name, lade: async () => reihe })),
  ];
  const weitere = [
    ...welten((u) => !begonnen(u)),
    ...BEKANNTE_REIHEN.filter(([, id]) => !abgedeckt.has(`movie-${id}`))
      .map(([name, id]) => ({ name, lade: () => ladeUeberFilm(id, daten) })),
  ];
  return [['Deine Reihen', deine], ['Weitere Reihen', weitere]]
    .map(([titel, eintraege]) => [titel, eintraege.map((eintrag) => reihenKarte(eintrag, angaben))]);
}

export async function zeichneEntdecken(angaben) {
  const { raster, melde, daten, liste, typ, filter, genre } = angaben;
  lauf += 1;
  const meiner = lauf;
  const gilt = () => meiner === lauf;
  const begriff = filter.trim();
  if (begriff.length >= 2) return zeigeSuche(begriff, angaben, gilt);

  gezeigteSuche = '';
  // Reihen haben keine Kategorie. Ist eine gewählt, stehen nur die Vorschläge da.
  const mitReihen = typ === 'film' && !genre;
  const filme = liste.filter((t) => !istSerie(t));
  const zeichne = (angefangene) => zeige(raster, [
    ['Für dich', vorschlagsKarten(angaben)],
    ...(mitReihen ? reihenAbschnitte(angefangene, filme, angaben) : []),
  ]);
  melde('');
  zeichne([]);
  if (!mitReihen) return;
  const angefangene = await holeAngefangene(filme, daten);
  if (gilt() && angefangene.length) zeichne(angefangene);
}
