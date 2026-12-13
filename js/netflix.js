// Liest den Titelverlauf, den man bei Netflix als CSV herunterladen kann, und findet die Titel bei TMDB.
import { waehleSicheren } from './schnelleingabe.js?v=20261213182343';

// «Dark: Staffel 1: Geheimnisse». Ohne Folge dahinter ist es eher ein Film, z. B. «Dune: Part Two».
const FOLGE = /^(.+?): (?:staffel|season|teil|part|miniserie|limited series|volume|vol\.|buch|book|kapitel|chapter|saison|stagione)\b[^:]*: ./i;
// Manche Serien haben keine Staffel im Namen. So viele Einträge mit gleichem Anfang gelten als Serie.
const FOLGEN_MIN = 3;

const ZELLE = /("(?:[^"]|"")*"|[^,]*)(?:,|$)/g;
const entpacke = (zelle) => (zelle.startsWith('"') ? zelle.slice(1, -1).replaceAll('""', '"') : zelle).trim();
const liesCsv = (text) =>
  text.split(/\r?\n/).filter((zeile) => zeile.trim()).map((zeile) => [...zeile.matchAll(ZELLE)].map(([, zelle]) => entpacke(zelle)));

// Je nach Sprache des Kontos 31.12.21, 31/12/2021, 12/31/21 oder 2021-12-31.
function baueDatumsleser(daten) {
  const teile = (text) => text.match(/\d+/g)?.map(Number) ?? [];
  const mitStrich = daten.filter((d) => d.includes('/')).map(teile);
  const tagZuerst = mitStrich.some(([a]) => a > 12);
  const monatZuerst = mitStrich.some(([, b]) => b > 12);
  return (text) => {
    const [a, b, c] = teile(text);
    if (c === undefined) return null;
    if (a > 31) return alsIso(a, b, c);
    if (!text.includes('/') || (tagZuerst && !monatZuerst)) return alsIso(c, b, a);
    // Lässt es sich nicht unterscheiden, ist kein Datum besser als ein falsches.
    return monatZuerst && !tagZuerst ? alsIso(c, a, b) : null;
  };
}
function alsIso(jahr, monat, tag) {
  if (monat < 1 || monat > 12 || tag < 1 || tag > 31) return null;
  return [jahr < 100 ? jahr + 2000 : jahr, monat, tag].map((n) => String(n).padStart(2, '0')).join('-');
}

// Liefert [{ name, serie, gesehen, folgen, original }], Serien nur einmal, das zuletzt Gesehene zuerst.
export function liesVerlauf(text) {
  const [kopf = [], ...zeilen] = liesCsv(text.replace(/^﻿/, ''));
  const spalte = (muster) => kopf.findIndex((name) => muster.test(name));
  const [titel, datum] = [spalte(/^tit(le|el)$/i), spalte(/^(date|datum)$/i)];
  if (titel < 0 || datum < 0) throw new Error('Das ist kein Titelverlauf von Netflix.');
  const liesDatum = baueDatumsleser(zeilen.map((z) => z[datum] ?? ''));
  const eintraege = zeilen.filter((z) => z[titel]).map((z) => ({ original: z[titel], gesehen: liesDatum(z[datum] ?? '') }));

  const anfang = (name) => (name.includes(': ') ? name.split(': ')[0] : null);
  const folgenZu = Map.groupBy(new Set(eintraege.map((e) => e.original)), anfang);
  const serieIn = (name) => name.match(FOLGE)?.[1]
    ?? (anfang(name) && folgenZu.get(anfang(name)).length >= FOLGEN_MIN ? anfang(name) : null);

  const gruppen = Map.groupBy(eintraege, ({ original }) => (serieIn(original) ?? original).toLowerCase());
  return [...gruppen.values()].map((gruppe) => {
    const [{ original }] = gruppe;
    const serie = serieIn(original);
    return {
      name: serie ?? original,
      serie: serie !== null,
      gesehen: gruppe.map((e) => e.gesehen).filter(Boolean).sort().at(-1) ?? null,
      folgen: new Set(gruppe.map((e) => e.original)).size,
      original,
    };
  }).sort((a, b) => (b.gesehen ?? '').localeCompare(a.gesehen ?? ''));
}

// suche(begriff, sprache) liefert Kandidaten von TMDB. Ergebnis: der Titel oder null.
export async function findeImVerlauf({ name, serie, original }, suche) {
  const finde = async (begriff, art) => {
    const passende = async (sprache) => (await suche(begriff, sprache)).filter((k) => k.titel.id.startsWith(`${art}-`));
    const deutsch = await passende('de-DE');
    return waehleSicheren(begriff, deutsch)
      ?? (deutsch.length ? waehleSicheren(begriff, await passende('en-US')) : null);
  };
  return serie
    ? await finde(name, 'tv') ?? finde(original, 'movie')
    : await finde(name, 'movie') ?? finde(name, 'tv');
}
