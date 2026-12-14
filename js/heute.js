// «Film für heute»: drei Vorschläge aus der Merkliste, passend zu Zeit, Lust und Streaming-Abos.
import { element, knopf } from './element.js?v=20261214125755';
import { baueGeschmack, grundAusGeschmack } from './geschmack.js?v=20261214125755';
import { GENRES, vorhandeneGenres } from './genres.js?v=20261214125755';
import { gewichtVon } from './reihenfolge.js?v=20261214125755';
import { alsDauer, anbieterIn } from './infos.js?v=20261214125755';
import { mische, waehleAus } from './sammlung.js?v=20261214125755';

const ANZAHL = 3;
const GENRES_MAX = 6;
const ZEITEN = [['', 'Egal'], ['90', 'Bis 90 Min.'], ['120', 'Bis 2 Std.']];
const SPEICHER = 'filme.abos';

// Die Abos gelten pro Gerät und stehen nicht im öffentlichen Repo.
export function liesAbos() {
  try {
    const abos = JSON.parse(localStorage.getItem(SPEICHER));
    return Array.isArray(abos) ? abos.filter((name) => typeof name === 'string') : [];
  } catch {
    return [];
  }
}

// Die Sammlung kennt nur das Jahr, TMDB den genauen Tag.
function istErschienen(titel, info, heute) {
  const datum = info?.release_date || info?.first_air_date;
  return datum ? datum <= heute : titel.jahr !== null && titel.jahr <= heute.slice(0, 4);
}

// infos: Map von der Titel-Nummer zur TMDB-Antwort. Ist sie leer, zählen die Abos nicht.
export const filtereFuerHeute = (titel, { abos, infos, heute }) =>
  titel
    .filter((t) => istErschienen(t, infos.get(t.id), heute))
    .filter((t) => !abos.length || !infos.size || anbieterIn(infos.get(t.id)).some((name) => abos.includes(name)));

// Noch nicht Gezeigtes zuerst, danach das, was am längsten her ist.
export const waehleDrei = (gemischt, gezeigt) =>
  gemischt.toSorted((a, b) => gezeigt.indexOf(a.id) - gezeigt.indexOf(b.id)).slice(0, ANZAHL);

// liste(): die aktuelle Sammlung. holeInfos(id): TMDB-Antwort, oder null für Besucher ohne Schlüssel.
// Liefert eine Funktion, die die Ansicht zeichnet. Die Auswahl bleibt beim Zurückkehren erhalten.
export function erstelleHeute({ typ, liste, holeInfos, heute, karte }) {
  let wahl = { laenge: '', genre: '', abos: liesAbos(), drei: null, gezeigt: [] };
  let infos = null;
  let ort;

  const gemerkt = ({ laenge = '', genre = '' } = {}) =>
    waehleAus(liste(), { typ, ansicht: 'merkliste', sortierung: 'name', filter: '', laenge, genre });
  const passende = () => filtereFuerHeute(gemerkt(wahl), { abos: wahl.abos, infos, heute });

  function ziehe(aenderung = {}) {
    wahl = { ...wahl, ...aenderung };
    // Was zu den eigenen Noten passt oder bald dran sein soll, kommt häufiger.
    const geschmack = baueGeschmack(liste());
    const drei = waehleDrei(mische(passende(), { gewicht: (t) => geschmack(t) * gewichtVon(t) }), wahl.gezeigt).map((t) => t.id);
    wahl = { ...wahl, drei, gezeigt: [...wahl.gezeigt.filter((id) => !drei.includes(id)), ...drei] };
    zeichne();
  }

  function auswahlKnopf(kennung, name, gewaehlt, beiKlick) {
    const neu = knopf('klein', beiKlick, name);
    neu.dataset.wahl = kennung;
    neu.setAttribute('aria-pressed', String(gewaehlt));
    return neu;
  }
  const frage = (feld, text, antworten) => element('fieldset', 'frage', element('legend', '', text),
    ...antworten.map(([wert, name]) => auswahlKnopf(`${feld}-${wert}`, name, wahl[feld] === wert, () => ziehe({ [feld]: wert, gezeigt: [] }))));

  function genreFrage() {
    const titel = gemerkt();
    const anzahl = (nummer) => titel.filter((t) => t.genres?.includes(nummer)).length;
    const genres = vorhandeneGenres(titel).sort(([a], [b]) => anzahl(b) - anzahl(a)).slice(0, GENRES_MAX);
    return frage('genre', 'Worauf hast du Lust?', [['', 'Egal'], ...genres.map(([nummer, name]) => [String(nummer), name])]);
  }

  function schalteAbo(name) {
    const abos = wahl.abos.includes(name) ? wahl.abos.filter((a) => a !== name) : [...wahl.abos, name];
    try {
      localStorage.setItem(SPEICHER, JSON.stringify(abos));
    } catch {
      // Ohne Platz im Browser gilt die Wahl nur für diesen Besuch.
    }
    ziehe({ abos, gezeigt: [] });
  }

  function aboFrage(offen) {
    const namen = [...new Set([...wahl.abos, ...[...infos.values()].flatMap(anbieterIn)])].sort((a, b) => a.localeCompare(b, 'de'));
    if (!namen.length) return [];
    const feld = element('details', 'abos',
      element('summary', '', wahl.abos.length ? `Meine Abos: ${wahl.abos.join(', ')}` : 'Meine Abos wählen'),
      element('div', 'frage', ...namen.map((name) => auswahlKnopf(`abo-${name}`, name, wahl.abos.includes(name), () => schalteAbo(name)))));
    feld.open = offen;
    return [feld];
  }

  function angaben(titel, grund) {
    const anbieter = anbieterIn(infos.get(titel.id));
    const eigene = anbieter.filter((name) => wahl.abos.includes(name));
    return [alsDauer(titel.laenge), (eigene.length ? eigene : anbieter.slice(0, 2)).join(', '), grund(titel)].filter(Boolean).join('\n');
  }

  function ergebnis() {
    const titel = passende();
    const drei = wahl.drei.map((id) => titel.find((t) => t.id === id)).filter(Boolean);
    if (!drei.length) return [element('p', '', 'Nichts auf deiner Merkliste passt dazu. Wähle oben weniger streng.')];
    const grund = grundAusGeschmack(liste());
    return [
      element('ul', '', ...drei.map((t) => karte(t, angaben(t, grund)))),
      ...(titel.length > ANZAHL ? [auswahlKnopf('andere', `${ANZAHL} andere`, false, () => ziehe())] : []),
      element('p', 'info', `${titel.length} von ${gemerkt().length} auf deiner Merkliste passen.`),
      ...(wahl.abos.length && !infos.size ? [element('p', 'info', 'Die Streaming-Angaben fehlen gerade, deine Abos zählen darum nicht.')] : []),
    ];
  }

  function zeichne() {
    // Neu gezeichnete Knöpfe verlieren den Fokus, das stört bei Bedienung mit der Tastatur.
    const fokus = ort.contains(document.activeElement) ? document.activeElement.dataset.wahl : null;
    const abosOffen = ort.querySelector('.abos')?.open ?? false;
    ort.replaceChildren(element('div', 'filmografie heute',
      ...(typ === 'film' ? [frage('laenge', 'Wie viel Zeit hast du?', ZEITEN)] : []),
      genreFrage(),
      ...aboFrage(abosOffen),
      ...ergebnis()));
    if (fokus) [...ort.querySelectorAll('[data-wahl]')].find((k) => k.dataset.wahl === fokus)?.focus({ preventScroll: true });
  }

  // ponytail: eine Abfrage pro gemerktem Titel; bei vielen hundert die Anbieter mitspeichern.
  async function ladeInfos() {
    const antworten = await Promise.allSettled(gemerkt().map(async (t) => [t.id, await holeInfos(t.id)]));
    return new Map(antworten.filter((a) => a.value?.[1]).map((a) => a.value));
  }

  return async function zeige(neuerOrt, gilt) {
    ort = neuerOrt;
    infos ??= await ladeInfos();
    if (!gilt()) return;
    if (wahl.drei) zeichne();
    else ziehe();
  };
}
