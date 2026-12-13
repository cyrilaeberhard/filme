import { findeTitel, liesEingabe } from './schnelleingabe.js?v=20261213162635';

const ANLEITUNG = 'Schreib den Titel und am Schluss die Note von 1 bis 10, z. B. «Breaking Bad 8».';
const beschrifte = (titel) => [titel.name, titel.jahr].filter(Boolean).join(', ');

// Das Eingabefeld am unteren Rand: «breaking bad 8» bewertet ohne weiteren Klick.
// Jede Eingabe hat ihre eigene Antwort, man muss also nicht auf die vorherige warten.
export function starteChat({ formular, neueAntwort, liste, suche, bewerte }) {
  const feld = formular.elements.eingabe;

  async function beantworte(text, { name, note }) {
    const antwort = neueAntwort();
    antwort.zeige(`«${name}» wird gesucht …`);
    try {
      const { titel, auswahl } = await findeTitel(name, liste(), suche);
      if (titel) {
        antwort.schliesse();
        return bewerte(titel, note);
      }
      if (!auswahl.length) return antwort.zeige(`«${name}» nicht gefunden. Prüfe die Schreibweise.`, { schliessbar: true });
      antwort.zeige(`Welchen Titel meinst du mit «${name}»?`, {
        aktionen: auswahl.map((t) => [beschrifte(t), () => bewerte(t, note)]), schliessbar: true,
      });
    } catch (fehler) {
      const grund = fehler instanceof TypeError ? 'TMDB ist nicht erreichbar. Bist du online?' : fehler.message;
      antwort.zeige(`«${text}» ist nicht bewertet. ${grund}`, {
        aktionen: [['Nochmals', () => beantworte(text, { name, note })]], schliessbar: true,
      });
    }
  }

  formular.addEventListener('submit', (ereignis) => {
    ereignis.preventDefault();
    const text = feld.value.trim();
    if (!text) return;
    const eingabe = liesEingabe(text);
    feld.setCustomValidity(eingabe ? '' : ANLEITUNG);
    if (!eingabe) return feld.reportValidity();
    feld.value = '';
    beantworte(text, eingabe);
  });
  feld.addEventListener('input', () => feld.setCustomValidity(''));
}
