// Der Tab «Reihen»: angefangene Reihen zuerst, dann bekannte zum Stöbern. Die Suche kennt alle.
import { bild } from './bild.js?v=20261212002446';
import { element, knopf } from './element.js?v=20261212002446';
import { UNIVERSEN, findeUniversum, mitStand } from './reihen.js?v=20261212002446';
import { BEKANNTE_REIHEN } from './reihenliste.js?v=20261212002446';

const SUCHPAUSE = 300;

// Jede Zeichnung bekommt eine Nummer. Kommt eine Antwort für eine ältere zurück, verfällt sie.
let lauf = 0;
export const beendeReihen = () => { lauf += 1; };

// daten: { infosZu, reiheZu, sucheReihen }, alle mit Promise.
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

function karte(eintrag, { liste, heute, oeffne }) {
  const info = element('span', 'info');
  const inhalt = knopf('karte', () => oeffne(eintrag), bild({ name: eintrag.name, poster: null }),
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

// Erst wenn eine Karte in Sicht kommt, wird sie geladen. Sonst wären es Hunderte Abfragen auf einmal.
function zeige(raster, gruppen, angaben) {
  const fuellen = new Map();
  const beobachter = new IntersectionObserver((sichtungen) => {
    for (const { target, isIntersecting } of sichtungen) {
      if (isIntersecting) {
        beobachter.unobserve(target);
        fuellen.get(target)();
      }
    }
  }, { rootMargin: '200px' });

  const knoten = gruppen.filter(([, eintraege]) => eintraege.length).flatMap(([titel, eintraege]) => {
    const karten = eintraege.map((eintrag) => karte(eintrag, angaben));
    karten.forEach((k) => fuellen.set(k.knoten, k.fuelle));
    return [element('li', 'abschnitt', element('h2', '', titel)), ...karten.map((k) => k.knoten)];
  });
  raster.replaceChildren(...knoten);
  fuellen.forEach((_, ziel) => beobachter.observe(ziel));
}

async function zeigeSuche(begriff, angaben, gilt) {
  const { raster, melde, daten } = angaben;
  raster.replaceChildren();
  melde('Reihen werden gesucht …');
  await new Promise((fertig) => setTimeout(fertig, SUCHPAUSE));
  if (!gilt()) return;
  try {
    const treffer = await daten.sucheReihen(begriff);
    if (!gilt()) return;
    const welten = UNIVERSEN.filter((u) => u.name.toLocaleLowerCase('de').includes(begriff.toLocaleLowerCase('de')));
    const eintraege = [
      ...welten.map((u) => ausUniversum(u, daten)),
      ...treffer.map(({ id, name }) => ({ name, lade: () => daten.reiheZu(id) })),
    ];
    zeige(raster, [['Gefundene Reihen', eintraege]], angaben);
    melde(eintraege.length ? '' : 'Keine Reihe gefunden.');
  } catch (fehler) {
    if (gilt()) melde(fehler instanceof TypeError ? 'TMDB ist nicht erreichbar. Bist du online?' : fehler.message);
  }
}

export async function zeichneReihen(angaben) {
  const { raster, melde, daten, liste, filter } = angaben;
  lauf += 1;
  const meiner = lauf;
  const gilt = () => meiner === lauf;
  const begriff = filter.trim();
  if (begriff.length >= 2) return zeigeSuche(begriff, angaben, gilt);

  const filme = liste.filter((t) => t.id.startsWith('movie-'));
  const begonnen = (reihe) => reihe.erscheinung.some((f) => filme.some((t) => t.id === f.id));
  const welten = (auswahl) => UNIVERSEN.filter(auswahl).map((u) => ausUniversum(u, daten));
  const zeichne = (angefangene) => {
    const abgedeckt = new Set(angefangene.flatMap((r) => r.erscheinung.map((f) => f.id)));
    zeige(raster, [
      ['Deine Reihen', [
        ...welten(begonnen),
        ...angefangene.map((reihe) => ({ name: reihe.name, lade: async () => reihe })),
      ]],
      ['Weitere Reihen', [
        ...welten((u) => !begonnen(u)),
        ...BEKANNTE_REIHEN.filter(([, id]) => !abgedeckt.has(`movie-${id}`))
          .map(([name, id]) => ({ name, lade: () => ladeUeberFilm(id, daten) })),
      ]],
    ], angaben);
  };
  melde('');
  zeichne([]);
  const angefangene = await holeAngefangene(filme, daten);
  if (gilt() && angefangene.length) zeichne(angefangene);
}
