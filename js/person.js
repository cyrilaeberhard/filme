import { element, knopf } from './element.js?v=20261213173823';
import { istSerie } from './sammlung.js?v=20261213173823';

function standVon(titel) {
  if (!titel) return '';
  return titel.note === null ? 'auf der Merkliste' : 'schon bewertet';
}

// Alle Filme und Serien einer Person, mit dem Stand aus der eigenen Sammlung.
export function erstelleFilmografie({ titel, liste, karte }) {
  const abschnitt = (name, auswahl) => (auswahl.length ? [
    element('h3', '', `${name} (${auswahl.length})`),
    element('ul', '', ...auswahl.map((t) => {
      const vorhanden = liste.find((eigener) => eigener.id === t.id);
      return karte(vorhanden ?? t, standVon(vorhanden));
    })),
  ] : []);
  return element('div', 'filmografie',
    ...abschnitt('Filme', titel.filter((t) => !istSerie(t))),
    ...abschnitt('Serien', titel.filter(istSerie)));
}

// schalte() speichert und liefert nichts zurück; danach sagt istMarkiert() den neuen Stand.
export function markierKnopf({ istMarkiert, schalte }) {
  const neu = knopf('klein', async () => {
    neu.disabled = true;
    await schalte();
    neu.disabled = false;
    zeige();
  });
  const zeige = () => {
    neu.textContent = istMarkiert() ? '★ Lieblingsschauspieler' : '☆ Als Liebling markieren';
    neu.setAttribute('aria-pressed', String(istMarkiert()));
  };
  zeige();
  return neu;
}
