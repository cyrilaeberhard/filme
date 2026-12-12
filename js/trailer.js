// YouTube-Player, der seine Bedienung nur zeigt, wenn der Trailer steht.
// Während er läuft, bekommt er keine Mausereignisse, also blendet YouTube nichts ein.
// Ein Klick hält an und gibt die normale Bedienung frei.
// Meldet YouTube seinen Zustand nicht, bleibt es einfach beim gewöhnlichen Player.

const YOUTUBE = 'https://www.youtube-nocookie.com';
const LAEUFT = 1;

function liesZustand(text) {
  try {
    return JSON.parse(text).info?.playerState;
  } catch {
    return undefined;
  }
}

export function erstellePlayer(kennung, titel) {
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
