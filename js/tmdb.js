const BASIS = 'https://api.themoviedb.org/3/search/multi';

// TMDB gibt zwei Arten von Schlüsseln aus: kurzer API-Key oder langer Lese-Token (JWT).
const istLeseToken = (schluessel) => schluessel.startsWith('eyJ');

const zuTitel = (treffer, heute) => ({
  id: `${treffer.media_type}-${treffer.id}`,
  name: treffer.title ?? treffer.name,
  jahr: (treffer.release_date ?? treffer.first_air_date ?? '').slice(0, 4) || null,
  poster: treffer.poster_path ?? null,
  note: null,
  gesehen: null,
  kommentar: '',
  hinzugefuegt: heute,
});

export async function sucheTitel(schluessel, begriff, heute, signal) {
  const parameter = new URLSearchParams({ query: begriff, language: 'de-DE', include_adult: 'false' });
  if (!istLeseToken(schluessel)) parameter.set('api_key', schluessel);
  const antwort = await fetch(`${BASIS}?${parameter}`, {
    signal,
    headers: istLeseToken(schluessel) ? { Authorization: `Bearer ${schluessel}` } : {},
  });
  if (antwort.status === 401) throw new Error('TMDB lehnt den Key ab. Prüfe ihn unter «Einrichten».');
  if (!antwort.ok) throw new Error(`TMDB meldet Fehler ${antwort.status}.`);
  const { results } = await antwort.json();
  return results
    .filter((t) => t.media_type === 'movie' || t.media_type === 'tv')
    .map((t) => zuTitel(t, heute));
}

export const posterUrl = (pfad, breite = 342) => `https://image.tmdb.org/t/p/w${breite}${pfad}`;
