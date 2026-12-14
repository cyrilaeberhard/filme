// YouTube-Player, der seine Bedienung nur zeigt, wenn der Trailer steht.
// Während er läuft, bekommt er keine Mausereignisse, also blendet YouTube nichts ein.
// Ein Klick hält an und gibt die normale Bedienung frei.
// Meldet YouTube seinen Zustand nicht, bleibt es einfach beim gewöhnlichen Player.

import { element, knopf } from './element.js?v=20261214142531';

const YOUTUBE = 'https://www.youtube-nocookie.com';
const LAEUFT = 1;

function liesZustand(text) {
  try {
    return JSON.parse(text).info?.playerState;
  } catch {
    return undefined;
  }
}

function erstellePlayer(kennung, titel) {
  const film = document.createElement('iframe');
  const huelle = document.createElement('div');
  const sende = (nachricht) => film.contentWindow?.postMessage(JSON.stringify(nachricht), YOUTUBE);
  const parameter = new URLSearchParams({
    autoplay: 1, playsinline: 1, rel: 0, iv_load_policy: 3, enablejsapi: 1, origin: location.origin,
  });

  film.title = `Trailer zu ${titel}`;
  film.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
  // Ohne Referrer verweigert YouTube die Wiedergabe (Fehler 153).
  film.referrerPolicy = 'strict-origin-when-cross-origin';
  film.src = `${YOUTUBE}/embed/${kennung}?${parameter}`;
  film.addEventListener('load', () => sende({ event: 'listening', id: kennung, channel: 'widget' }));

  huelle.className = 'player';
  huelle.append(film);
  huelle.addEventListener('click', () => sende({ event: 'command', func: 'pauseVideo', args: [] }));

  const hoere = (ereignis) => {
    if (!huelle.isConnected) return window.removeEventListener('message', hoere);
    if (ereignis.origin !== YOUTUBE || ereignis.source !== film.contentWindow) return;
    const zustand = liesZustand(ereignis.data);
    if (zustand !== undefined) huelle.classList.toggle('laeuft', zustand === LAEUFT);
  };
  window.addEventListener('message', hoere);
  return huelle;
}

// Das grösste Standbild, das es gibt. Ältere Trailer haben nur ein kleines.
export function standbild(kennung) {
  const bild = element('img');
  const adressen = ['maxresdefault', 'hqdefault'].map((name) => `https://i.ytimg.com/vi/${kennung}/${name}.jpg`);
  const versuche = ([adresse, ...weitere]) => {
    if (!adresse) return bild.remove();
    bild.onerror = () => versuche(weitere);
    bild.src = adresse;
  };
  bild.alt = '';
  versuche(adressen);
  return bild;
}

// Standbild mit Abspielknopf. Der Player lädt erst auf Tipp, das spart Zeit und Daten.
function erstelleVorschau(kennung, titel) {
  const vorschau = knopf('vorschau', () => {
    const player = erstellePlayer(kennung, titel);
    vorschau.replaceWith(player);
    player.firstChild.focus();
  }, standbild(kennung), element('span', '', '▶ Trailer'));
  vorschau.setAttribute('aria-label', `Trailer zu ${titel} abspielen`);
  return vorschau;
}

// Vorschau und Link, oder eine YouTube-Suche, wenn es keinen Trailer gibt.
export function trailerInhalt(titel) {
  const link = element('a');
  link.target = '_blank';
  link.rel = 'noopener';
  if (!titel.trailer) {
    const begriff = [titel.name, titel.jahr, 'official trailer'].filter(Boolean).join(' ');
    link.href = `https://www.youtube.com/results?${new URLSearchParams({ search_query: begriff })}`;
    link.append('Auf YouTube suchen');
    return [element('p', '', 'Kein englischer Trailer gefunden. ', link)];
  }
  link.href = `https://www.youtube.com/watch?v=${titel.trailer}`;
  link.append('Auf YouTube öffnen');
  return [erstelleVorschau(titel.trailer, titel.name), element('p', '', link)];
}
