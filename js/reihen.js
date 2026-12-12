// In welcher Reihenfolge man zusammengehörige Filme schaut.
// Die meisten Reihen kennt TMDB selbst. Grosse Filmwelten sind dort auf mehrere Reihen
// verteilt, darum stehen sie hier von Hand, in der Reihenfolge, in der sie erschienen sind.
// ponytail: Neue Filme dieser Welten müssen hier ergänzt werden. Kennungen: Wikidata, P4947.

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

const X_MEN = {
  name: 'X-Men',
  filme: [
    [36657, 'X-Men', '2000'],
    [36658, 'X-Men 2', '2003'],
    [36668, 'X-Men: Der letzte Widerstand', '2006'],
    [2080, 'X-Men Origins: Wolverine', '2009'],
    [49538, 'X-Men: Erste Entscheidung', '2011'],
    [76170, 'Wolverine: Weg des Kriegers', '2013'],
    [127585, 'X-Men: Zukunft ist Vergangenheit', '2014'],
    [293660, 'Deadpool', '2016'],
    [246655, 'X-Men: Apocalypse', '2016'],
    [263115, 'Logan – The Wolverine', '2017'],
    [383498, 'Deadpool 2', '2018'],
    [320288, 'X-Men: Dark Phoenix', '2019'],
    [340102, 'The New Mutants', '2020'],
    [533535, 'Deadpool & Wolverine', '2024'],
  ],
  handlung: null,
};

const DC = {
  name: 'DC Extended Universe',
  filme: [
    [49521, 'Man of Steel', '2013'],
    [209112, 'Batman v Superman: Dawn of Justice', '2016'],
    [297761, 'Suicide Squad', '2016'],
    [297762, 'Wonder Woman', '2017'],
    [141052, 'Justice League', '2017'],
    [297802, 'Aquaman', '2018'],
    [287947, 'Shazam!', '2019'],
    [495764, 'Birds of Prey: The Emancipation of Harley Quinn', '2020'],
    [464052, 'Wonder Woman 1984', '2020'],
    [791373, 'Zack Snyder’s Justice League', '2021'],
    [436969, 'The Suicide Squad', '2021'],
    [436270, 'Black Adam', '2022'],
    [594767, 'Shazam! Fury of the Gods', '2023'],
    [298618, 'The Flash', '2023'],
    [565770, 'Blue Beetle', '2023'],
    [572802, 'Aquaman: Lost Kingdom', '2023'],
  ],
  handlung: null,
};

const CONJURING = {
  name: 'Conjuring-Universum',
  filme: [
    [138843, 'Conjuring: Die Heimsuchung', '2013'],
    [250546, 'Annabelle', '2014'],
    [259693, 'Conjuring 2', '2016'],
    [396422, 'Annabelle 2', '2017'],
    [439079, 'The Nun', '2018'],
    [521029, 'Annabelle 3', '2019'],
    [423108, 'Conjuring 3: Im Bann des Teufels', '2021'],
    [968051, 'The Nun II', '2023'],
    [1038392, 'Conjuring 4: Das letzte Kapitel', '2025'],
  ],
  handlung: [
    439079, 396422, 968051, 250546, 138843, 521029, 259693, 423108, 1038392,
  ],
};

const MONSTER = {
  name: 'MonsterVerse (Godzilla und Kong)',
  filme: [
    [124905, 'Godzilla', '2014'],
    [293167, 'Kong: Skull Island', '2017'],
    [373571, 'Godzilla II: King of the Monsters', '2019'],
    [399566, 'Godzilla vs. Kong', '2021'],
    [823464, 'Godzilla x Kong: The New Empire', '2024'],
  ],
  handlung: [
    293167, 124905, 373571, 399566, 823464,
  ],
};

const MITTELERDE = {
  name: 'Mittelerde (Der Herr der Ringe und Der Hobbit)',
  filme: [
    [120, 'Der Herr der Ringe: Die Gefährten', '2001'],
    [121, 'Der Herr der Ringe: Die zwei Türme', '2002'],
    [122, 'Der Herr der Ringe: Die Rückkehr des Königs', '2003'],
    [49051, 'Der Hobbit: Eine unerwartete Reise', '2012'],
    [57158, 'Der Hobbit: Smaugs Einöde', '2013'],
    [122917, 'Der Hobbit: Die Schlacht der Fünf Heere', '2014'],
    [839033, 'Der Herr der Ringe: Die Schlacht der Rohirrim', '2024'],
  ],
  handlung: [
    839033, 49051, 57158, 122917, 120, 121, 122,
  ],
};

const ZAUBERWELT = {
  name: 'Wizarding World (Harry Potter)',
  filme: [
    [671, 'Harry Potter und der Stein der Weisen', '2001'],
    [672, 'Harry Potter und die Kammer des Schreckens', '2002'],
    [673, 'Harry Potter und der Gefangene von Askaban', '2004'],
    [674, 'Harry Potter und der Feuerkelch', '2005'],
    [675, 'Harry Potter und der Orden des Phönix', '2007'],
    [767, 'Harry Potter und der Halbblutprinz', '2009'],
    [12444, 'Harry Potter und die Heiligtümer des Todes: Teil 1', '2010'],
    [12445, 'Harry Potter und die Heiligtümer des Todes: Teil 2', '2011'],
    [259316, 'Phantastische Tierwesen und wo sie zu finden sind', '2016'],
    [338952, 'Phantastische Tierwesen: Grindelwalds Verbrechen', '2018'],
    [338953, 'Phantastische Tierwesen: Dumbledores Geheimnisse', '2022'],
  ],
  handlung: [
    259316, 338952, 338953, 671, 672, 673, 674, 675, 767, 12444, 12445,
  ],
};

const FAST = {
  name: 'Fast & Furious',
  filme: [
    [9799, 'The Fast and the Furious', '2001'],
    [584, '2 Fast 2 Furious', '2003'],
    [9615, 'The Fast and the Furious: Tokyo Drift', '2006'],
    [13804, 'Fast & Furious: Neues Modell. Originalteile.', '2009'],
    [51497, 'Fast & Furious Five', '2011'],
    [82992, 'Fast & Furious 6', '2013'],
    [168259, 'Fast & Furious 7', '2015'],
    [337339, 'Fast & Furious 8', '2017'],
    [384018, 'Fast & Furious: Hobbs & Shaw', '2019'],
    [385128, 'Fast & Furious 9', '2021'],
    [385687, 'Fast & Furious 10', '2023'],
    [755679, 'Fast & Furious 11', '2028-03-17'],
  ],
  handlung: [
    9799, 584, 13804, 51497, 82992, 9615, 168259, 337339, 384018, 385128, 385687, 755679,
  ],
};

const zuReihe = ({ name, filme, handlung }) => {
  const erscheinung = filme.map(([id, titel, datum]) => ({ id: `movie-${id}`, name: titel, datum }));
  return {
    name,
    erscheinung,
    handlung: handlung && handlung.map((id) => erscheinung.find((f) => f.id === `movie-${id}`)),
  };
};
export const UNIVERSEN = [MARVEL, STAR_WARS, X_MEN, DC, CONJURING, MONSTER, MITTELERDE, ZAUBERWELT, FAST].map(zuReihe);

export const findeUniversum = (id) => UNIVERSEN.find((r) => r.erscheinung.some((f) => f.id === id)) ?? null;

// Filme ohne Datum sind erst angekündigt und stehen am Schluss.
const UNBEKANNT = '9999';

export const reiheAusTmdb = ({ name, parts, poster_path: poster = null }) => ({
  name,
  poster,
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
