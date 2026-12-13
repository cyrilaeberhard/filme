// Die festen Genre-Nummern von TMDB. Besucher haben keinen Key und könnten die Namen nicht abfragen.
export const GENRES = {
  28: 'Action', 12: 'Abenteuer', 16: 'Animation', 35: 'Komödie', 80: 'Krimi', 99: 'Dokumentarfilm', 18: 'Drama',
  10751: 'Familie', 14: 'Fantasy', 36: 'Historie', 27: 'Horror', 10402: 'Musik', 9648: 'Mystery', 10749: 'Liebesfilm',
  878: 'Science Fiction', 10770: 'TV-Film', 53: 'Thriller', 10752: 'Kriegsfilm', 37: 'Western',
  10759: 'Action & Abenteuer', 10762: 'Kinder', 10763: 'Nachrichten', 10764: 'Reality', 10765: 'Sci-Fi & Fantasy',
  10766: 'Soap', 10767: 'Talkshow', 10768: 'Krieg & Politik',
};

export const hatGenre = (titel, genre) => !genre || (titel.genres ?? []).includes(Number(genre));

// Genres, die in der Liste vorkommen, als [Nummer, Name] nach Namen sortiert.
export const vorhandeneGenres = (liste) =>
  [...new Set(liste.flatMap((t) => t.genres ?? []))]
    .filter((nummer) => nummer in GENRES)
    .map((nummer) => [nummer, GENRES[nummer]])
    .sort(([, a], [, b]) => a.localeCompare(b, 'de'));
