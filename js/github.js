import { liesSammlung, schreibeSammlung } from './sammlung.js?v=20261213180112';
import { liesAbgelehnt, schreibeAbgelehnt } from './abgelehnt.js?v=20261213180112';
import { liesImportiert, schreibeImportiert } from './importiert.js?v=20261213180112';
import { liesSchauspieler, schreibeSchauspieler } from './schauspieler.js?v=20261213180112';

// ponytail: Die Contents-API liefert Dateien bis 1 MB, das reicht für einige tausend Titel.
const ORDNER = 'https://api.github.com/repos/cyrilaeberhard/filme/contents/daten';
const SAMMLUNG = { url: `${ORDNER}/titel.json`, lies: liesSammlung, schreibe: schreibeSammlung };
const SCHAUSPIELER = { url: `${ORDNER}/schauspieler.json`, lies: liesSchauspieler, schreibe: schreibeSchauspieler };
const ABGELEHNT = { url: `${ORDNER}/abgelehnt.json`, lies: liesAbgelehnt, schreibe: schreibeAbgelehnt };
const IMPORTIERT = { url: `${ORDNER}/importiert.json`, lies: liesImportiert, schreibe: schreibeImportiert };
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

async function anfrage(token, url, optionen = {}) {
  let antwort;
  try {
    antwort = await fetch(url, {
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

async function ladeMitSha(token, datei) {
  const antwort = await anfrage(token, datei.url);
  if (!antwort.ok) throw new Error(`GitHub meldet Fehler ${antwort.status}.`);
  const { content, sha } = await antwort.json();
  return { liste: datei.lies(vonBase64(content)), sha };
}

export async function ladeAlsBesitzer(token) {
  const [titel, schauspieler, abgelehnt, importiert] = await Promise.all(
    [SAMMLUNG, SCHAUSPIELER, ABGELEHNT, IMPORTIERT].map((datei) => ladeMitSha(token, datei)));
  return {
    liste: titel.liste, schauspieler: schauspieler.liste, abgelehnt: abgelehnt.liste, importiert: importiert.liste,
  };
}

export async function ladeAlsBesucher() {
  const antwort = await fetch('daten/titel.json', { cache: 'no-cache' });
  if (!antwort.ok) throw new Error(`Die Sammlung lässt sich nicht laden (Fehler ${antwort.status}).`);
  return { liste: liesSammlung(await antwort.text()), schauspieler: [], abgelehnt: [], importiert: [] };
}

// Wendet die Änderung immer auf den neusten Stand an. Hat ein anderes Gerät
// dazwischen gespeichert, meldet GitHub 409 und wir beginnen von vorn.
async function speichereIn(datei, token, aenderung, nachricht) {
  for (let versuch = 0; versuch < VERSUCHE; versuch += 1) {
    const { liste, sha } = await ladeMitSha(token, datei);
    const neu = aenderung(liste);
    const inhalt = datei.schreibe(neu);
    if (inhalt === datei.schreibe(liste)) return liste;

    const antwort = await anfrage(token, datei.url, {
      method: 'PUT',
      body: JSON.stringify({ message: nachricht, content: zuBase64(inhalt), sha, committer: COMMITTER }),
    });
    if (antwort.ok) return neu;
    await warte(300 * (versuch + 1));
  }
  throw new Error('Ein anderes Gerät speichert gerade. Versuche es gleich nochmals.');
}

export const speichere = (...angaben) => speichereIn(SAMMLUNG, ...angaben);
export const speichereSchauspieler = (...angaben) => speichereIn(SCHAUSPIELER, ...angaben);
export const speichereAbgelehnt = (...angaben) => speichereIn(ABGELEHNT, ...angaben);
export const speichereImportiert = (...angaben) => speichereIn(IMPORTIERT, ...angaben);
