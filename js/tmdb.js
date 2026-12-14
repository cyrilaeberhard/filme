const BASIS = 'https://api.themoviedb.org/3';

// TMDB gibt zwei Arten von Schlüsseln aus: kurzer API-Key oder langer Lese-Token (JWT).
const istLeseToken = (schluessel) => schluessel.startsWith('eyJ');

async function anfrage(schluessel, pfad, werte) {
  const parameter = new URLSearchParams(werte);
  if (!istLeseToken(schluessel)) parameter.set('api_key', schluessel);
  let antwort;
  try {
    antwort = await fetch(`${BASIS}${pfad}?${parameter}`, {
      headers: istLeseToken(schluessel) ? { Authorization: `Bearer ${schluessel}` } : {},
    });
  } catch {
    throw new Error('TMDB ist nicht erreichbar. Bist du online?');
  }
  if (antwort.status === 401) throw new Error('TMDB lehnt den Key ab. Prüfe ihn unter «Einrichten».');
  if (!antwort.ok) throw new Error(`TMDB meldet Fehler ${antwort.status}.`);
  return antwort.json();
}

const zuTitel = (treffer, heute) => ({
  id: `${treffer.media_type}-${treffer.id}`,
  name: treffer.title ?? treffer.name,
  jahr: (treffer.release_date ?? treffer.first_air_date ?? '').slice(0, 4) || null,
  poster: treffer.poster_path ?? null,
  note: null,
  gesehen: null,
  kommentar: '',
  hinzugefuegt: heute,
  genres: treffer.genre_ids ?? treffer.genres?.map((g) => g.id),
});

// Mit Originalnamen und Bekanntheit, um auch falsch geschriebene Titel zuzuordnen.
const zuKandidat = (t, heute) => ({
  titel: zuTitel(t, heute),
  namen: [t.title ?? t.name, t.original_title ?? t.original_name].filter(Boolean),
  stimmen: t.vote_count ?? 0,
});

export const sucheKandidaten = async (schluessel, begriff, heute, sprache) =>
  (await sucheTreffer(schluessel, begriff, sprache)).map((t) => zuKandidat(t, heute));

// Nur Filme (movie) oder nur Serien (tv). Bei häufigen Namen findet das mehr als die gemischte Suche.
export async function sucheNachArt(schluessel, begriff, heute, sprache, art) {
  const { results } = await anfrage(schluessel, `/search/${art}`, { query: begriff, language: sprache, include_adult: 'false' });
  return results.map((t) => zuKandidat({ ...t, media_type: art }, heute));
}

export const sucheTitel = async (schluessel, begriff, heute) =>
  (await sucheTreffer(schluessel, begriff)).map((t) => zuTitel(t, heute));

async function sucheTreffer(schluessel, begriff, sprache = 'de-DE') {
  const { results } = await anfrage(
    schluessel, '/search/multi', { query: begriff, language: sprache, include_adult: 'false' },
  );
  return results.filter((t) => t.media_type === 'movie' || t.media_type === 'tv');
}

// Offizielle zuerst, davon bevorzugt «Official Trailer» im Namen, sonst der älteste.
const heisstOffiziell = (video) => /official trailer/i.test(video.name ?? '');
export function waehleTrailer(videos) {
  const [bester] = videos
    .filter((v) => v.site === 'YouTube' && v.type === 'Trailer' && v.iso_639_1 === 'en' && /^[\w-]{11}$/.test(v.key))
    .sort((a, b) => Number(b.official) - Number(a.official)
      || Number(heisstOffiziell(b)) - Number(heisstOffiziell(a))
      || a.published_at.localeCompare(b.published_at));
  return bester?.key ?? null;
}

export async function holeTrailer(schluessel, id) {
  const pfad = `/${id.replace('-', '/')}`;
  const suche = async (ort) =>
    waehleTrailer((await anfrage(schluessel, `${ort}/videos`, { language: 'en-US' })).results);
  const trailer = await suche(pfad);
  if (trailer || !id.startsWith('tv-')) return trailer;
  // Bei vielen Serien hängt der Trailer nur an der ersten Staffel, die es nicht immer gibt.
  return suche(`${pfad}/season/1`).catch(() => null);
}

export async function holeStaffelnummern(schluessel, id) {
  const { seasons } = await anfrage(schluessel, `/${id.replace('-', '/')}`, { language: 'de-DE' });
  // Staffel 0 sind bei TMDB die Specials.
  return seasons.filter((s) => s.season_number > 0 && s.episode_count > 0).map((s) => s.season_number);
}

export async function sucheReihen(schluessel, begriff) {
  const { results } = await anfrage(
    schluessel, '/search/collection', { query: begriff, language: 'de-DE', include_adult: 'false' },
  );
  return results.map(({ id, name }) => ({ id, name }));
}

export const holeReihe = (schluessel, id) => anfrage(schluessel, `/collection/${id}`, { language: 'de-DE' });

export const filmAusInfos = (infos, heute) => zuTitel({ ...infos, media_type: 'movie' }, heute);

export const holeInfos = (schluessel, id) =>
  anfrage(schluessel, `/${id.replace('-', '/')}`, { language: 'de-DE', append_to_response: 'credits,watch/providers' });

// Was passung.js braucht.
export const holeMerkmale = (schluessel, id) =>
  anfrage(schluessel, `/${id.replace('-', '/')}`, { language: 'de-DE', append_to_response: 'credits,recommendations' });

const zuTreffer = (t, art, heute) => ({
  titel: zuTitel({ ...t, media_type: art }, heute),
  schnitt: t.vote_average,
  stimmen: t.vote_count,
});

// Seitenweise die Titel mit den meisten Stimmen, also die bekanntesten. Ohne Nachrichten und Talkshows.
export async function holeBekannte(schluessel, typ, seite, heute) {
  const art = typ === 'serie' ? 'tv' : 'movie';
  const { results } = await anfrage(schluessel, `/discover/${art}`, {
    language: 'de-DE', sort_by: 'vote_count.desc', page: seite, include_adult: 'false',
    ...(art === 'tv' && { without_genres: GAST_GENRES.join(',') }),
  });
  return results.map((t) => zuTreffer(t, art, heute));
}

// Was gerade viel geschaut wird: diese Woche, im Kino und bei Streaming-Anbietern in der Schweiz.
const LAND = 'CH';
const artVon = (typ) => (typ === 'serie' ? 'tv' : 'movie');
async function holeListe(schluessel, pfad, typ, heute, werte = {}) {
  const { results } = await anfrage(schluessel, pfad, { language: 'de-DE', ...werte });
  return results
    .filter((t) => (t.release_date || t.first_air_date) && (t.release_date || t.first_air_date) <= heute)
    .map((t) => zuTreffer(t, artVon(typ), heute));
}
export const holeWochentrend = (schluessel, typ, heute) =>
  holeListe(schluessel, `/trending/${artVon(typ)}/week`, typ, heute);
export const holeImKino = (schluessel, heute) =>
  holeListe(schluessel, '/movie/now_playing', 'film', heute, { region: LAND });
export const holeBeliebtBei = (schluessel, typ, anbieter, heute) =>
  holeListe(schluessel, `/discover/${artVon(typ)}`, typ, heute, {
    sort_by: 'popularity.desc', include_adult: 'false', watch_region: LAND,
    with_watch_providers: anbieter, with_watch_monetization_types: 'flatrate',
    ...(typ === 'serie' && { without_genres: GAST_GENRES.join(',') }),
  });

// Streaming-Anbieter in der Schweiz als [{ id, name }], die wichtigsten zuerst.
export async function holeAnbieter(schluessel, typ) {
  const { results } = await anfrage(schluessel, `/watch/providers/${artVon(typ)}`, { language: 'de-DE', watch_region: LAND });
  const rang = (a) => a.display_priorities?.[LAND] ?? a.display_priority ?? Infinity;
  return results.toSorted((a, b) => rang(a) - rang(b)).map((a) => ({ id: a.provider_id, name: a.provider_name }));
}

// Alle schon erschienenen Teile einer Filmreihe.
export async function holeTeile(schluessel, id, heute) {
  const { parts } = await holeReihe(schluessel, id);
  return parts.filter((t) => t.release_date && t.release_date <= heute).map((t) => zuTreffer(t, 'movie', heute));
}

export async function holeEmpfehlungen(schluessel, id, heute) {
  const [art] = id.split('-');
  const { results } = await anfrage(schluessel, `/${id.replace('-', '/')}/recommendations`, { language: 'de-DE' });
  return results.map((t) => zuTreffer(t, art, heute));
}

// Talkshows und Nachrichten: Dort tritt die Person nur als Gast auf.
const GAST_GENRES = [10767, 10763];
const ROLLEN_MAX = 10;
const FOLGEN_MIN = 3;

const istRichtigeRolle = (rolle, art) =>
  art === 'movie'
    ? rolle.order < ROLLEN_MAX
    : rolle.episode_count >= FOLGEN_MIN && !rolle.genre_ids.some((g) => GAST_GENRES.includes(g));

// Die bekanntesten Filme oder Serien, in denen die Person eine grössere Rolle spielt.
export async function holeRollen(schluessel, person, typ, heute) {
  const art = typ === 'serie' ? 'tv' : 'movie';
  const { cast } = await anfrage(schluessel, `/person/${person}/${art}_credits`, { language: 'de-DE' });
  return cast
    .filter((rolle) => istRichtigeRolle(rolle, art))
    .sort((a, b) => b.vote_count - a.vote_count)
    .map((rolle) => zuTreffer(rolle, art, heute));
}

export const posterUrl = (pfad, breite = 342) => `https://image.tmdb.org/t/p/w${breite}${pfad}`;

// Alle Filme und Serien einer Person, die bekanntesten zuerst. Auftritte als Gast in Serien und Talkshows fehlen.
export function ordneFilmografie(rollen, heute) {
  const passende = rollen.filter((rolle) => rolle.media_type === 'movie'
    || (rolle.media_type === 'tv' && istRichtigeRolle(rolle, 'tv')));
  // Wer in einem Film zwei Rollen spielt, steht bei TMDB zweimal.
  const einzelne = [...new Map(passende.map((rolle) => [`${rolle.media_type}-${rolle.id}`, rolle])).values()];
  return einzelne.sort((a, b) => b.vote_count - a.vote_count).map((rolle) => zuTitel(rolle, heute));
}

export async function holeFilmografie(schluessel, person, heute) {
  const { cast } = await anfrage(schluessel, `/person/${person}/combined_credits`, { language: 'de-DE' });
  return ordneFilmografie(cast, heute);
}
