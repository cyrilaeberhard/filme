import { findeTitel } from './schnelleingabe.js?v=20261213173823';

const beschrifte = (titel) => [titel.name, titel.jahr].filter(Boolean).join(', ');

// Bewertet einen getippten Titel, z. B. «breaking bad 8», ohne ihn zu öffnen.
// Jede Eingabe hat ihre eigene Antwort, man muss also nicht auf die vorherige warten.
export function erstelleChat({ neueAntwort, liste, suche, bewerte }) {
  async function beantworte({ name, note }) {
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
      antwort.zeige(`«${name}» ist nicht bewertet. ${grund}`, {
        aktionen: [['Nochmals', () => beantworte({ name, note })]], schliessbar: true,
      });
    }
  }

  return beantworte;
}
