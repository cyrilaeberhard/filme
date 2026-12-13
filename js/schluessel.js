// Die Schlüssel des Besitzers bleiben im Browser und gehören nie ins Repo.
const SPEICHER = { github: 'filme.github', tmdb: 'filme.tmdb' };

export const liesSchluessel = () => ({
  github: localStorage.getItem(SPEICHER.github),
  tmdb: localStorage.getItem(SPEICHER.tmdb),
});

export function merkeSchluessel({ github, tmdb }) {
  localStorage.setItem(SPEICHER.github, github);
  localStorage.setItem(SPEICHER.tmdb, tmdb);
}

export const vergissSchluessel = () => Object.values(SPEICHER).forEach((name) => localStorage.removeItem(name));
