// Zeigt einen Titel nach dem anderen: Ein Tipp gibt die Note, dann kommt der nächste.
import { bild } from './bild.js?v=20261214124458';
import { element, knopf, zahlen } from './element.js?v=20261214124458';
import { inGruppen } from './gruppen.js?v=20261214124458';
import { findeImVerlauf, liesVerlauf } from './netflix.js?v=20261214124458';
import { MERKEN, NICHT_GESEHEN, ausAntworten, erstelleStapel, liesRueckblick, merkeRueckblick, nimmZurueck } from './rueckblick.js?v=20261214124458';
import { istSerie } from './sammlung.js?v=20261214124458';
import { alsDatum, typVon } from './text.js?v=20261214124458';
import { posterUrl } from './tmdb.js?v=20261214124458';

const GLEICHZEITIG = 6;
const DATEI_MAX = 5_000_000;
const FAKTOR = { reihe: 5, person: 2 };

const grundAusVerlauf = ({ titel, gesehen, folgen }) =>
  ['Netflix', istSerie(titel) && folgen > 1 && `${folgen} Folgen`, gesehen && `am ${alsDatum(gesehen)}`].filter(Boolean).join(', ');

// Speichert alle Antworten auf einmal, damit nicht jeder Tipp einzeln zu GitHub geht.
// Was nicht ankommt, bleibt auf dem Gerät und geht beim nächsten Besuch mit.
export function erstelleAbschluss({ liste, sichere, mitAngaben }) {
  const unterwegs = new Set();
  return function schliesseAb() {
    const { antworten, ungesehen, verlauf } = liesRueckblick();
    if (!antworten.length) return;
    const offene = antworten.filter((a) => a.antwort !== NICHT_GESEHEN);
    const erledigte = new Set(antworten.map((a) => a.titel.id));
    merkeRueckblick({
      antworten: offene,
      ungesehen: [...new Set([...ungesehen, ...antworten.filter((a) => a.antwort === NICHT_GESEHEN).map((a) => a.titel.id)])],
      verlauf: verlauf.filter((v) => !erledigte.has(v.titel.id)),
    });
    const neue = offene.filter((a) => !unterwegs.has(a.titel.id));
    if (!neue.length) return;
    const ids = new Set(neue.map((a) => a.titel.id));
    ids.forEach((id) => unterwegs.add(id));
    const vorher = liste().filter((t) => ids.has(t.id));
    const name = neue.length === 1 ? neue[0].titel.name : `${neue.length} Titel`;
    sichere({
      titel: { id: neue[0].titel.id, name },
      text: neue.length === 1 ? `«${name}» gespeichert.` : `${name} gespeichert.`,
      nachricht: `chore: ${name} aus dem Rückblick übernehmen`,
      sofort: ausAntworten(neue),
      baueAenderung: async () =>
        ausAntworten(await inGruppen(neue, GLEICHZEITIG, async (a) => ({ ...a, titel: await mitAngaben(a.titel) }))),
      umkehr: nimmZurueck(neue, vorher),
      erledigt: () => {
        ids.forEach((id) => unterwegs.delete(id));
        merkeRueckblick({ antworten: liesRueckblick().antworten.filter((a) => !ids.has(a.titel.id)) });
      },
    });
  };
}

// Netflix bietet den Verlauf nur als Datei an. Sie wird hier im Browser gelesen.
function netflixFeld({ suche, liste, fertig }) {
  const meldung = element('p', 'info');
  meldung.setAttribute('role', 'status');
  const datei = element('input');
  Object.assign(datei, { type: 'file', accept: '.csv,text/csv' });

  async function lies(gewaehlt) {
    if (gewaehlt.size > DATEI_MAX) throw new Error('Die Datei ist zu gross.');
    const eintraege = liesVerlauf(await gewaehlt.text());
    let geprueft = 0;
    let gescheitert = 0;
    const funde = await inGruppen(eintraege, GLEICHZEITIG, async (eintrag) => {
      const titel = await findeImVerlauf(eintrag, suche).catch(() => { gescheitert += 1; return null; });
      geprueft += 1;
      meldung.textContent = `${geprueft} von ${eintraege.length} Titeln geprüft …`;
      return titel && { titel, gesehen: eintrag.gesehen, folgen: eintrag.folgen };
    });
    const bewertet = new Set(liste().filter((t) => t.note !== null).map((t) => t.id));
    const gefunden = [...new Map(funde.filter(Boolean).map((f) => [f.titel.id, f])).values()];
    const neue = gefunden.filter((f) => !bewertet.has(f.titel.id));
    const serien = neue.filter((f) => istSerie(f.titel)).length;
    const unbekannt = funde.filter((f) => !f).length - gescheitert;
    merkeRueckblick({ verlauf: [...new Map([...liesRueckblick().verlauf, ...neue].map((f) => [f.titel.id, f])).values()] });
    meldung.textContent = [
      `Neu zum Bewerten: Filme ${neue.length - serien}, Serien ${serien}. Sie kommen jetzt zuerst, die Serien im Bereich «Serien».`,
      gefunden.length > neue.length && `Schon bewertet: ${gefunden.length - neue.length}.`,
      unbekannt && `Nicht erkannt: ${unbekannt}.`,
      gescheitert && `Nicht geprüft, weil TMDB nicht antwortete: ${gescheitert}. Wähle die Datei nochmals.`,
    ].filter(Boolean).join(' ');
    fertig();
  }

  datei.addEventListener('change', async () => {
    const [gewaehlt] = datei.files;
    if (!gewaehlt) return;
    datei.disabled = true;
    try {
      await lies(gewaehlt);
    } catch (fehler) {
      meldung.textContent = `Das hat nicht geklappt. ${fehler.message}`;
    } finally {
      datei.disabled = false;
      datei.value = '';
    }
  });
  const anleitung = element('a', '', 'netflix.com/viewingactivity');
  Object.assign(anleitung, { href: 'https://www.netflix.com/viewingactivity', target: '_blank', rel: 'noopener' });
  return element('details', '',
    element('summary', '', 'Netflix-Verlauf importieren'),
    element('p', 'info', 'Öffne ', anleitung, ' im Browser, wähle ganz unten «Alle herunterladen» und danach hier die Datei. Sie bleibt auf diesem Gerät.'),
    element('label', '', 'Datei wählen ', datei),
    meldung);
}

// liste(), istAbgelehnt(titel), holeSeite(n), suche(begriff, sprache, art).
// ladeWeitere(nimmAuf): legt im Hintergrund Reihen und Schauspieler dazu.
export function erstelleRueckblick({ typ, liste, istAbgelehnt, holeSeite, ladeWeitere, suche }) {
  const stapel = erstelleStapel({ holeSeite });
  let aktuell = null;
  let lauf = 0;

  const poster = element('div', 'poster');
  const grund = element('p', 'info');
  const name = element('h3');
  name.setAttribute('aria-live', 'polite');
  const stand = element('p', 'info');
  const noten = zahlen(10).map((n) => {
    const wahl = knopf('', () => antworte(Number(n)), n);
    wahl.setAttribute('aria-label', `Gesehen, Note ${n} von 10`);
    return wahl;
  });
  const nein = knopf('klein', () => antworte(NICHT_GESEHEN), 'Nicht gesehen');
  const merken = knopf('klein', () => antworte(MERKEN), 'Merken');
  const zurueck = knopf('still klein', () => nimmLetzteZurueck(), 'Rückgängig');
  const nochmals = knopf('klein', () => zeigeNaechsten(), 'Nochmals');

  function zeigeTitel(eintrag, folgender) {
    aktuell = eintrag;
    const { titel } = eintrag;
    poster.replaceChildren(bild(titel));
    name.textContent = [titel.name, titel.jahr && `(${titel.jahr})`].filter(Boolean).join(' ');
    grund.textContent = eintrag.grund;
    if (folgender?.titel.poster) new Image().src = posterUrl(folgender.titel.poster, 342);
  }

  // vorrang: ein zurückgenommener Titel, der nochmals kommt.
  async function zeigeNaechsten(vorrang) {
    lauf += 1;
    const dieser = lauf;
    aktuell = null;
    nochmals.hidden = true;
    const { antworten, ungesehen, verlauf } = liesRueckblick();
    zurueck.hidden = !antworten.length;
    stand.textContent = antworten.length
      ? `${antworten.length} beantwortet. Gespeichert wird beim Schliessen.`
      : 'Höre auf, wann du willst. Das nächste Mal geht es hier weiter.';
    if (vorrang) return zeigeTitel(vorrang);
    const beantwortet = new Set([...antworten.map((a) => a.titel.id), ...ungesehen]);
    const eigene = new Map(liste().map((t) => [t.id, t]));
    const ausVerlauf = verlauf
      .filter(({ titel }) => typVon(titel) === typ && !beantwortet.has(titel.id) && (eigene.get(titel.id)?.note ?? null) === null)
      .map((v) => ({ ...v, grund: grundAusVerlauf(v) }));
    if (ausVerlauf.length) return zeigeTitel(...ausVerlauf.slice(0, 2));
    try {
      const naechste = await stapel.naechste((t) => beantwortet.has(t.id) || eigene.has(t.id) || istAbgelehnt(t));
      if (dieser !== lauf) return;
      if (naechste.length) return zeigeTitel(...naechste);
      name.textContent = 'Du bist durch.';
    } catch (fehler) {
      if (dieser !== lauf) return;
      name.textContent = `Das Laden hat nicht geklappt. ${fehler.message}`;
      nochmals.hidden = false;
    }
    poster.replaceChildren();
    grund.textContent = '';
  }

  function antworte(antwort) {
    // Ein zweiter, zu schneller Tipp soll nicht den nächsten Titel treffen, bevor er zu sehen ist.
    if (!aktuell) return;
    const { titel, gesehen = null } = aktuell;
    merkeRueckblick({ antworten: [...liesRueckblick().antworten, { titel, antwort, gesehen }] });
    zeigeNaechsten();
  }

  function nimmLetzteZurueck() {
    const { antworten } = liesRueckblick();
    const letzte = antworten.at(-1);
    if (!letzte) return;
    merkeRueckblick({ antworten: antworten.slice(0, -1) });
    zeigeNaechsten({ ...letzte, grund: 'Nochmals' });
  }

  const ansicht = element('div', 'rueckblick',
    poster, name, grund, nochmals,
    element('div', 'stufen zehn', ...noten),
    element('div', 'knoepfe', nein, merken, zurueck),
    stand,
    netflixFeld({ suche, liste, fertig: () => zeigeNaechsten() }));

  return async function zeige(ort) {
    ort.replaceChildren(ansicht);
    ladeWeitere((treffer, art, text) => stapel.nimmAuf(treffer, FAKTOR[art], text));
    await zeigeNaechsten();
  };
}
