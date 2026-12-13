// Findet Film- und Serientitel in Text, den das Handy aus Bildschirmfotos gelesen hat.
import { findeTitel, naehe, vorsprung } from './schnelleingabe.js?v=20261213181454';

export const TEXT_MAX = 20000;
// So schickt die App einen von Hand getippten Titel. Dort sind Tippfehler erlaubt.
const GETIPPT = /^Titel: (.+)$/gm;
// Der Kurzbefehl setzt diese Zeile zwischen zwei Bildschirmfotos.
const TRENNER = /^-{3,}$/;
const ZEILEN_MAX = 80;
const GLEICHZEITIG = 6;
const AUSWAHL_MAX = 3;
const SICHER = 0.9;
const MOEGLICH = 0.7;
const STIMMEN_MIN = 200;
// Einzelne Wörter heissen oft zufällig wie ein Film. Dann muss er bekannt sein.
const STIMMEN_EIN_WORT = 1000;

// Beschriftungen von Instagram, auf Deutsch und Englisch.
const OBERFLAECHE = new Set(`
  reels reel folgen follow gefolgt following abonniert freunde friends für dich for you gefällt mir likes like
  kommentare kommentar comments comment teilen share senden send speichern save gespeichert saved mehr more
  original audio originalaudio originalton übersetzung anzeigen see translation antworten reply werbung gesponsert sponsored
  startseite home suche search profil profile nachricht message kommentieren add comment abo
  part teil film filme movie movies serie serien series netflix prime video amazon prime video disney hbo max apple tv
`.trim().split('\n').flatMap((zeile) => zeile.trim().split(/\s+/)));

const istOberflaeche = (text) => text.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean).every((wort) => /^\d+$/.test(wort) || OBERFLAECHE.has(wort));
const istName = (text) => /^@/.test(text) || /^[a-z0-9]+([._][a-z0-9]+)+$/.test(text);

function putze(zeile) {
  return zeile
    .replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}"„“”«»]/gu, ' ')
    .replace(/#\p{L}[\p{L}\p{N}_]*/gu, ' ')
    .replace(/^\s*(?:(?:#|nr\.?|no\.?)\s*)?\d{1,3}\s*[.):]\s+/iu, '')
    .replace(/^\s*#\d{1,3}\s+/u, '')
    .replace(/^\s*(?:film|movie|titel|title|serie|series)\s*[:：]\s*/iu, '')
    .replace(/^[\s•·\-–—*>]+|[\s•·\-–—*<,;:]+$/gu, '')
    .replace(/\s+/g, ' ').trim();
}

// «Inception (2010)» wird zu Name und Jahr. TMDB findet mit Jahr im Namen oft nichts.
function zerlege(text) {
  const [, name, jahr] = text.match(/^(.+?)\s*[([]((?:19|20)\d\d)[)\]].*$/) ?? [];
  return name ? { name, jahr } : { name: text, jahr: null };
}

const taugt = ({ name }) =>
  name.length >= 2 && name.length <= 70 && /\p{L}/u.test(name) && name.split(' ').length <= 10
  && !istOberflaeche(name) && !istName(name);

// Liefert mögliche Titel. Grosse Schrift bricht oft um, darum zählen auch zwei Zeilen zusammen.
export function moeglicheTitel(text) {
  const fotos = text.slice(0, TEXT_MAX).split(/\r?\n/).reduce((alle, zeile) => (TRENNER.test(zeile.trim())
    ? [...alle, []]
    : [...alle.slice(0, -1), [...alle.at(-1), zeile]]), [[]]);
  const eintraege = fotos.flatMap((foto) => {
    const zeilen = foto.flatMap((zeile) => zeile.split(/[|•]/)).map(putze).filter(Boolean).map(zerlege);
    const einzeln = zeilen.map((e) => ({ ...e, teile: [] }));
    const paare = zeilen.slice(1).map((e, i) => ({
      name: `${zeilen[i].name} ${e.name}`, jahr: e.jahr, teile: [zeilen[i].name, e.name],
    })).filter((_, i) => !zeilen[i].jahr && taugt(zeilen[i]) && taugt(zeilen[i + 1]));
    return [...einzeln.filter(taugt), ...paare.filter(taugt)];
  });
  const proName = new Map(eintraege.toReversed().map((e) => [`${e.name.toLowerCase()} ${e.jahr ?? ''}`, e]));
  return [...proName.values()].toReversed().slice(0, ZEILEN_MAX * 2);
}

// Was TMDB zu einer Zeile liefert, wird zu { sicher, kandidaten } oder null.
export function bewerteTreffer({ name, jahr }, treffer) {
  const mindestens = name.includes(' ') ? STIMMEN_MIN : STIMMEN_EIN_WORT;
  const passtZumJahr = ({ titel }) => !jahr || Math.abs(Number(titel.jahr) - Number(jahr)) <= 1;
  const moegliche = treffer
    .filter((k) => k.stimmen >= mindestens && passtZumJahr(k))
    .map((kandidat) => ({ kandidat, wert: naehe(name, kandidat) }))
    .filter(({ wert }) => wert >= MOEGLICH)
    .sort((a, b) => b.wert + vorsprung(b.kandidat) - a.wert - vorsprung(a.kandidat));
  if (!moegliche.length) return null;
  const sicher = moegliche[0].wert >= SICHER;
  return { sicher, kandidaten: moegliche.slice(0, sicher ? 1 : AUSWAHL_MAX).map(({ kandidat }) => kandidat.titel) };
}

// Mehrere Abfragen gleichzeitig, aber nicht alle auf einmal.
async function inGruppen(eintraege, tue) {
  const gruppen = Array.from({ length: Math.ceil(eintraege.length / GLEICHZEITIG) }, (_, i) => eintraege.slice(i * GLEICHZEITIG, (i + 1) * GLEICHZEITIG));
  return gruppen.reduce(async (bisher, gruppe) => [...await bisher, ...await Promise.all(gruppe.map(tue))], Promise.resolve([]));
}

// Reels nennen oft den englischen Namen, z. B. «Money Heist». Der Titel selbst bleibt deutsch.
const verbinde = (deutsch, englisch) => englisch.map((k) => {
  const gleicher = deutsch.find((d) => d.titel.id === k.titel.id);
  return gleicher ? { ...gleicher, namen: [...gleicher.namen, ...k.namen] } : k;
});

async function pruefeZeile(eintrag, suche) {
  const deutsch = await suche(eintrag.name, 'de-DE');
  const fund = bewerteTreffer(eintrag, deutsch);
  // Findet TMDB auf Deutsch gar nichts, dann auch nicht auf Englisch: Es durchsucht immer alle Namen.
  if (fund?.sicher || !deutsch.length) return fund;
  return bewerteTreffer(eintrag, verbinde(deutsch, await suche(eintrag.name, 'en-US')));
}

// suche(begriff, sprache) liefert Kandidaten von TMDB. Ergebnis: [[titel], [titel, titel]], eine Liste pro Fund.
export async function findeTitelImText(text, suche) {
  const getippte = [...text.matchAll(GETIPPT)].map(([, name]) => name.trim());
  const antworten = await inGruppen(getippte, (name) => findeTitel(name, [], (begriff) => suche(begriff, 'de-DE')));
  const ausTippen = antworten.map(({ titel, auswahl }) => (titel ? [titel] : auswahl)).filter((k) => k.length);
  const ausBildern = await findeInBildern(text.replace(GETIPPT, ''), suche);
  return [...new Map([...ausTippen, ...ausBildern].map((k) => [k[0].id, k])).values()];
}

async function findeInBildern(text, suche) {
  const funde = (await inGruppen(moeglicheTitel(text), async (eintrag) => {
    const fund = await pruefeZeile(eintrag, suche);
    return fund && { ...eintrag, ...fund };
  })).filter(Boolean);
  // Ist «The Dark / Knight» als Ganzes sicher, sind die halben Zeilen keine eigenen Titel.
  const verbraucht = new Set(funde.filter((f) => f.sicher).flatMap((f) => f.teile));
  const uebrig = funde.filter((f) => f.teile.length ? f.sicher : !verbraucht.has(f.name));
  const sichere = new Map(uebrig.filter((f) => f.sicher).map((f) => [f.kandidaten[0].id, f.kandidaten]));
  const unsichere = new Map(uebrig.filter((f) => !f.sicher && !f.kandidaten.some((t) => sichere.has(t.id)))
    .map((f) => [f.kandidaten[0].id, f.kandidaten]));
  return [...sichere.values(), ...unsichere.values()];
}
