import { element } from './element.js?v=20261213165509';
import { posterUrl } from './tmdb.js?v=20261213165509';

// Poster, oder der Name als Ersatz, wenn es keines gibt oder es nicht lädt.
export function bild({ name, poster }, breite) {
  const ersatz = () => element('span', 'ohne', name);
  if (!poster) return element('span', 'bild', ersatz());
  const img = element('img');
  img.alt = '';
  img.loading = 'lazy';
  img.addEventListener('error', () => img.replaceWith(ersatz()), { once: true });
  img.src = posterUrl(poster, breite);
  return element('span', 'bild', img);
}
