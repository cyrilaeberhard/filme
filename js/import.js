// Vom Text des Kurzbefehls bis zur Merkliste: erkennen, zwischenlagern, bestätigen oder verwerfen.
import { vergissText, wartenderText } from './importansicht.js?v=20261213181454';
import { alsFund, kennungVon, nimmAuf, nochOffen, verwirf } from './importiert.js?v=20261213181454';
import { merke } from './sammlung.js?v=20261213181454';
import { findeTitelImText } from './textimport.js?v=20261213181454';

const anzahlText = (n) => (n === 1 ? 'Ein Titel' : `${n} Titel`);

// stand(): { liste, importiert }. sichere: siehe app.js. speichereStill(aenderung, nachricht) ohne Meldung.
export function erstelleImport({ stand, sichere, speichereStill, neuerHinweis, suche, mitAngaben, heute, oeffneTab }) {
  let laeuft = false;

  async function verarbeite() {
    const text = wartenderText();
    if (!text || laeuft) return;
    laeuft = true;
    const hinweis = neuerHinweis();
    hinweis.zeige('Titel werden gesucht …');
    try {
      const gefunden = (await findeTitelImText(text, suche)).map((kandidaten) => alsFund(kandidaten, heute()));
      const { liste, importiert } = stand();
      const bekannt = importiert.map(kennungVon);
      const neue = nochOffen(gefunden, liste).filter((fund) => !bekannt.includes(kennungVon(fund)));
      if (neue.length) await speichereStill(nimmAuf(neue), `chore: ${anzahlText(neue.length)} importieren`);
      vergissText(text);
      hinweis.zeige(neue.length ? `${anzahlText(neue.length)} erkannt.` : 'Keine neuen Titel erkannt.', { dauer: 8000 });
      if (nochOffen(stand().importiert, liste).length) oeffneTab();
    } catch (fehler) {
      const grund = fehler instanceof TypeError ? 'Bist du online?' : fehler.message;
      hinweis.zeige(`Der Import hat nicht geklappt. ${grund}`, { aktionen: [['Nochmals', verarbeite]], schliessbar: true });
    } finally {
      laeuft = false;
    }
  }

  // Bestätigtes verschwindet sofort aus der Ansicht, weil es in der Sammlung steht. Hier wird es auch gelöscht.
  async function raeumeAuf() {
    const { liste, importiert } = stand();
    const offene = nochOffen(importiert, liste).map(kennungVon);
    const erledigte = importiert.map(kennungVon).filter((kennung) => !offene.includes(kennung));
    if (!erledigte.length) return;
    // Nebensache: Scheitert es, versucht es der nächste Besuch wieder.
    await speichereStill(verwirf(erledigte), 'chore: Bestätigte Importe aufräumen').catch(() => {});
  }

  function uebernimm(titel) {
    const ids = titel.map((t) => t.id);
    const name = titel.length === 1 ? titel[0].name : `${titel.length} Titel`;
    const alle = (liste, aenderung) => aenderung(liste);
    sichere({
      titel: { id: ids[0], name },
      text: titel.length === 1 ? `«${name}» ist auf der Merkliste.` : `${name} sind auf der Merkliste.`,
      nachricht: `chore: ${name} merken`,
      sofort: (liste) => titel.map(merke).reduce(alle, liste),
      baueAenderung: async () => {
        const volle = await Promise.all(titel.map(mitAngaben));
        return (liste) => volle.map(merke).reduce(alle, liste);
      },
      // Was inzwischen bewertet ist, bleibt.
      umkehr: (liste) => liste.filter((t) => t.note !== null || !ids.includes(t.id)),
    });
  }

  function verwirfFunde(funde) {
    const [{ name: erster, id }] = funde[0].kandidaten;
    const name = funde.length === 1 ? erster : anzahlText(funde.length);
    sichere({
      titel: { id, name },
      text: `${funde.length === 1 ? `«${name}»` : name} verworfen.`,
      nachricht: `chore: Import ${name} verwerfen`,
      sofort: verwirf(funde.map(kennungVon)),
      umkehr: nimmAuf(funde.map((fund) => alsFund(fund.kandidaten, fund.datum))),
      ziel: 'importiert',
    });
  }

  return { verarbeite, raeumeAuf, uebernimm, verwirfFunde };
}
