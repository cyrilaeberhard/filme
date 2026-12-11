import { liesSammlung, schreibeSammlung } from './sammlung.js';

// ponytail: Die Contents-API liefert Dateien bis 1 MB, das reicht für einige tausend Titel.
const DATEI = 'https://api.github.com/repos/cyrilaeberhard/filme/contents/daten/titel.json';
const COMMITTER = {
  name: 'cyrilaeberhard',
  email: '153180967+cyrilaeberhard@users.noreply.github.com',
};
const VERSUCHE = 5;

const FEHLER = {
  401: 'GitHub lehnt den Token ab. Er ist falsch oder abgelaufen.',
  403: 'Der Token darf nicht schreiben, oder das GitHub-Limit ist erreicht. Nötig: «Contents: Read and write» für das Repo filme.',
  404: 'GitHub findet das Repo filme nicht. Prüfe, ob der Token dafür freigegeben ist.',
};

const zuBase64 = (text) =>
  btoa(Array.from(new TextEncoder().encode(text), (byte) => String.fromCharCode(byte)).join(''));
const vonBase64 = (base64) =>
  new TextDecoder().decode(Uint8Array.from(atob(base64.replace(/\s/g, '')), (z) => z.charCodeAt(0)));

const warte = (ms) => new Promise((fertig) => setTimeout(fertig, ms));

async function anfrage(token, optionen = {}) {
  let antwort;
  try {
    antwort = await fetch(DATEI, {
      cache: 'no-store',
      ...optionen,
      headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${token}` },
    });
  } catch {
    throw new Error('GitHub ist nicht erreichbar. Bist du online?');
  }
  if (!antwort.ok && antwort.status !== 409) {
    throw new Error(FEHLER[antwort.status] ?? `GitHub meldet Fehler ${antwort.status}.`);
  }
  return antwort;
}

async function ladeMitSha(token) {
  const antwort = await anfrage(token);
  if (!antwort.ok) throw new Error(`GitHub meldet Fehler ${antwort.status}.`);
  const { content, sha } = await antwort.json();
  return { liste: liesSammlung(vonBase64(content)), sha };
}

export const ladeAlsBesitzer = async (token) => (await ladeMitSha(token)).liste;

export async function ladeAlsBesucher() {
  const antwort = await fetch('daten/titel.json', { cache: 'no-cache' });
  if (!antwort.ok) throw new Error(`Die Sammlung lässt sich nicht laden (Fehler ${antwort.status}).`);
  return liesSammlung(await antwort.text());
}

// Wendet die Änderung immer auf den neusten Stand an. Hat ein anderes Gerät
// dazwischen gespeichert, meldet GitHub 409 und wir beginnen von vorn.
export async function speichere(token, aenderung, nachricht) {
  for (let versuch = 0; versuch < VERSUCHE; versuch += 1) {
    const { liste, sha } = await ladeMitSha(token);
    const neu = aenderung(liste);
    const inhalt = schreibeSammlung(neu);
    if (inhalt === schreibeSammlung(liste)) return liste;

    const antwort = await anfrage(token, {
      method: 'PUT',
      body: JSON.stringify({ message: nachricht, content: zuBase64(inhalt), sha, committer: COMMITTER }),
    });
    if (antwort.ok) return neu;
    await warte(300 * (versuch + 1));
  }
  throw new Error('Ein anderes Gerät speichert gerade. Versuche es gleich nochmals.');
}
