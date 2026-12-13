// Macht aus der TMDB-Antwort die Angaben, die unter dem Trailer stehen.

const BESETZUNG_MAX = 8;
const STATUS = { Ended: 'abgeschlossen', Canceled: 'abgesetzt', 'Returning Series': 'läuft noch' };

export function alsDauer(minuten) {
  if (!minuten) return '';
  const stunden = Math.floor(minuten / 60);
  const rest = minuten % 60;
  return [stunden && `${stunden} Std.`, rest && `${rest} Min.`].filter(Boolean).join(' ');
}

const namen = (personen = [], anzahl = 4) => personen.slice(0, anzahl).map((p) => p.name).join(', ');
const anzahl = (n, einzahl, mehrzahl) => (n ? `${n} ${n === 1 ? einzahl : mehrzahl}` : '');

// Anbieter in der Schweiz, im Abo oder gratis. Leihen und Kaufen zählen nicht.
// Das günstigere Abo mit Werbung ist derselbe Anbieter.
export function anbieterIn(daten) {
  const { flatrate = [], free = [] } = daten?.['watch/providers']?.results?.CH ?? {};
  return [...new Set([...flatrate, ...free].map((a) => a.provider_name.replace(/ (Standard |Basic )?with Ads$/i, '')))];
}

const laeuftBei = (daten) =>
  (daten['watch/providers'] ? anbieterIn(daten).join(', ') || 'Kein Abo in der Schweiz bekannt' : '');

const filmAngaben = (d) => [
  ['Länge', alsDauer(d.runtime)],
  ['Regie', namen(d.credits?.crew?.filter((p) => p.job === 'Director'))],
];

const serienAngaben = (d) => [
  ['Umfang', [
    anzahl(d.number_of_seasons, 'Staffel', 'Staffeln'),
    anzahl(d.number_of_episodes, 'Folge', 'Folgen'),
    STATUS[d.status],
  ].filter(Boolean).join(', ')],
  ['Folgenlänge', alsDauer(d.episode_run_time?.[0] ?? d.last_episode_to_air?.runtime)],
  ['Idee', namen(d.created_by)],
];

// Was davon in der Sammlung gespeichert wird. Unbekanntes bleibt undefined und wird später wieder gesucht.
export const filterAngaben = (daten, serie) => ({
  laenge: !serie && daten.runtime > 0 ? daten.runtime : undefined,
  genres: daten.genres?.map((g) => g.id),
});

// Leere Angaben fallen weg, TMDB kennt nicht zu jedem Titel alles.
export const bereiteInfosAuf = (daten, serie) => ({
  angaben: [
    ['Läuft bei', laeuftBei(daten)],
    ...(serie ? serienAngaben(daten) : filmAngaben(daten)),
    ['Genre', namen(daten.genres)],
    ['TMDB-Wertung', daten.vote_count ? `${daten.vote_average.toFixed(1)} von 10` : ''],
  ].filter(([, wert]) => wert),
  besetzung: (daten.credits?.cast ?? []).slice(0, BESETZUNG_MAX).map(({ id, name }) => ({ id, name })),
  beschreibung: daten.overview ?? '',
});
