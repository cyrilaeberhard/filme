// In welcher Reihenfolge man zusammengehörige Filme schaut.
// Kleinere Reihen kennt TMDB selbst. Marvel und Star Wars sind dort auf viele kleine Reihen
// verteilt, darum stehen sie hier von Hand, in der Reihenfolge, in der sie erschienen sind.
// ponytail: Neue Filme dieser zwei Reihen müssen hier ergänzt werden. Kennungen: Wikidata, P4947.

const MARVEL = {
  name: 'Marvel Cinematic Universe',
  filme: [
    [1726, 'Iron Man', '2008'],
    [1724, 'Der unglaubliche Hulk', '2008'],
    [10138, 'Iron Man 2', '2010'],
    [10195, 'Thor', '2011'],
    [1771, 'Captain America: The First Avenger', '2011'],
    [24428, 'Marvel’s The Avengers', '2012'],
    [68721, 'Iron Man 3', '2013'],
    [76338, 'Thor: The Dark Kingdom', '2013'],
    [100402, 'The Return of the First Avenger', '2014'],
    [118340, 'Guardians of the Galaxy', '2014'],
    [99861, 'Avengers: Age of Ultron', '2015'],
    [102899, 'Ant-Man', '2015'],
    [271110, 'The First Avenger: Civil War', '2016'],
    [284052, 'Doctor Strange', '2016'],
    [283995, 'Guardians of the Galaxy Vol. 2', '2017'],
    [315635, 'Spider-Man: Homecoming', '2017'],
    [284053, 'Thor: Tag der Entscheidung', '2017'],
    [284054, 'Black Panther', '2018'],
    [299536, 'Avengers: Infinity War', '2018'],
    [363088, 'Ant-Man and the Wasp', '2018'],
    [299537, 'Captain Marvel', '2019'],
    [299534, 'Avengers: Endgame', '2019'],
    [429617, 'Spider-Man: Far From Home', '2019'],
    [497698, 'Black Widow', '2021'],
    [566525, 'Shang-Chi and the Legend of the Ten Rings', '2021'],
    [524434, 'Eternals', '2021'],
    [634649, 'Spider-Man: No Way Home', '2021'],
    [453395, 'Doctor Strange in the Multiverse of Madness', '2022'],
    [616037, 'Thor: Love and Thunder', '2022'],
    [505642, 'Black Panther: Wakanda Forever', '2022'],
    [640146, 'Ant-Man and the Wasp: Quantumania', '2023'],
    [447365, 'Guardians of the Galaxy Vol. 3', '2023'],
    [609681, 'The Marvels', '2023'],
    [533535, 'Deadpool & Wolverine', '2024'],
    [822119, 'Captain America: Brave New World', '2025'],
    [986056, 'Thunderbolts*', '2025'],
    [617126, 'The Fantastic Four: First Steps', '2025'],
    [969681, 'Spider-Man: Brand New Day', '2026-07-29'],
    [1003596, 'Avengers: Doomsday', '2026-12-18'],
    [1003598, 'Avengers: Secret Wars', '2027-12-17'],
  ],
  handlung: [
    1771, 299537, 1726, 10138, 1724, 10195, 24428, 68721, 76338, 100402, 118340, 283995, 99861, 102899,
    271110, 497698, 284054, 315635, 284052, 284053, 363088, 299536, 299534, 429617, 566525, 524434, 634649,
    453395, 505642, 616037, 640146, 447365, 609681, 533535, 822119, 986056, 617126, 969681, 1003596, 1003598,
  ],
};

const STAR_WARS = {
  name: 'Star Wars',
  filme: [
    [11, 'Episode IV: Eine neue Hoffnung', '1977'],
    [1891, 'Episode V: Das Imperium schlägt zurück', '1980'],
    [1892, 'Episode VI: Die Rückkehr der Jedi-Ritter', '1983'],
    [1893, 'Episode I: Die dunkle Bedrohung', '1999'],
    [1894, 'Episode II: Angriff der Klonkrieger', '2002'],
    [1895, 'Episode III: Die Rache der Sith', '2005'],
    [12180, 'The Clone Wars (Animation)', '2008'],
    [140607, 'Episode VII: Das Erwachen der Macht', '2015'],
    [330459, 'Rogue One', '2016'],
    [181808, 'Episode VIII: Die letzten Jedi', '2017'],
    [348350, 'Solo', '2018'],
    [181812, 'Episode IX: Der Aufstieg Skywalkers', '2019'],
    [1228710, 'The Mandalorian & Grogu', '2026-05-20'],
    [1417668, 'Starfighter', '2027-05-28'],
  ],
  handlung: [
    1893, 1894, 12180, 1895, 348350, 330459, 11, 1891, 1892, 1228710, 140607, 181808, 181812, 1417668,
  ],
};

const zuReihe = ({ name, filme, handlung }) => {
  const erscheinung = filme.map(([id, titel, datum]) => ({ id: `movie-${id}`, name: titel, datum }));
  return { name, erscheinung, handlung: handlung.map((id) => erscheinung.find((f) => f.id === `movie-${id}`)) };
};
export const UNIVERSEN = [MARVEL, STAR_WARS].map(zuReihe);

export const findeUniversum = (id) => UNIVERSEN.find((r) => r.erscheinung.some((f) => f.id === id)) ?? null;

// Filme ohne Datum sind erst angekündigt und stehen am Schluss.
const UNBEKANNT = '9999';

export const reiheAusTmdb = ({ name, parts }) => ({
  name,
  erscheinung: parts
    .map((p) => ({ id: `movie-${p.id}`, name: p.title, datum: p.release_date || UNBEKANNT }))
    .sort((a, b) => a.datum.localeCompare(b.datum)),
  handlung: null,
});

export function mitStand(filme, liste, heute) {
  const eintraege = filme.map((film) => ({
    ...film,
    note: liste.find((t) => t.id === film.id)?.note ?? null,
    gemerkt: liste.some((t) => t.id === film.id && t.note === null),
    erschienen: film.datum <= heute,
    jahr: film.datum === UNBEKANNT ? 'angekündigt' : film.datum.slice(0, 4),
  }));
  return {
    eintraege,
    gesehen: eintraege.filter((f) => f.note !== null).length,
    naechster: eintraege.find((f) => f.note === null && f.erschienen) ?? null,
  };
}
