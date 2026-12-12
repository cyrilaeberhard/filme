import { element, knopf } from './element.js?v=20261212144155';
import { mitStand } from './reihen.js?v=20261212144155';

const ORDNUNGEN = { erscheinung: 'Nach Erscheinung (empfohlen)', handlung: 'Nach Handlung' };

function standText(film) {
  if (film.note !== null) return `Note ${film.note}`;
  if (!film.erschienen) return film.jahr === 'angekündigt' ? '' : 'noch nicht erschienen';
  return film.gemerkt ? 'gemerkt' : '';
}

function zeile(film, { aktuell, naechster, oeffne }) {
  const angaben = [film.jahr, standText(film)].filter(Boolean).join(', ');
  const inhalt = [element('span', 'name', film.name), element('span', 'info', angaben)];
  const eintrag = element('li', film.note === null ? '' : 'gesehen');
  if (film.id === aktuell) {
    eintrag.append(element('div', 'folge', ...inhalt));
    eintrag.setAttribute('aria-current', 'true');
  } else {
    eintrag.append(knopf('folge', () => oeffne(film), ...inhalt));
  }
  if (film.id === naechster?.id) eintrag.classList.add('naechster');
  return eintrag;
}

export function erstelleReihenansicht({ reihe, liste, aktuell, heute, oeffne }) {
  const wurzel = element('section', 'reihe');
  const zeichne = (ordnung) => {
    const { eintraege, gesehen, naechster } = mitStand(reihe[ordnung], liste, heute);
    const filme = element('ol', '', ...eintraege.map((film) => zeile(film, { aktuell, naechster, oeffne })));
    const wahl = element('div', 'knoepfe', ...Object.entries(ORDNUNGEN).map(([name, text]) => {
      const schalter = knopf('klein', () => {
        zeichne(name);
        wurzel.querySelector('.klein[aria-pressed="true"]').focus();
      }, text);
      schalter.setAttribute('aria-pressed', String(name === ordnung));
      return schalter;
    }));
    wurzel.replaceChildren(
      element('h3', '', `Reihe: ${reihe.name}`),
      element('p', '', `${gesehen} von ${eintraege.length} gesehen. `,
        naechster ? element('b', '', `Als Nächstes: ${naechster.name}`) : 'Du bist auf dem neusten Stand.'),
      ...(reihe.handlung ? [wahl] : []),
      filme,
    );
    const hier = filme.querySelector('[aria-current]') ?? filme.querySelector('.naechster');
    if (hier) filme.scrollTop = hier.offsetTop - filme.clientHeight / 3;
  };
  // Scrollen geht erst, wenn die Liste auf der Seite steht.
  queueMicrotask(() => zeichne('erscheinung'));
  return wurzel;
}
