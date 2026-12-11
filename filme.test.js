import test from 'node:test';
import assert from 'node:assert/strict';
import { bewerte, merke, entferne, waehleAus, liesSammlung, schreibeSammlung } from './js/sammlung.js';
import { speichere } from './js/github.js';

const titel = (id, extra = {}) => ({
  id, name: id, jahr: '2021', poster: null, note: null, gesehen: null,
  kommentar: '', hinzugefuegt: '2026-01-01', ...extra,
});
const note = (n, gesehen = '2026-01-02') => ({ note: n, gesehen, kommentar: '' });

test('bewerten ersetzt, merken überschreibt keine Bewertung', () => {
  const dune = titel('movie-1');
  const gemerkt = merke(dune)([]);
  const bewertet = bewerte(dune, note(8))(gemerkt);
  assert.equal(bewertet.length, 1);
  assert.equal(bewertet[0].note, 8);
  assert.equal(gemerkt[0].note, null);
  assert.equal(merke(dune)(bewertet), bewertet);
  assert.equal(bewerte(dune, note(5))(bewertet)[0].note, 5);
  assert.deepEqual(entferne('movie-1')(bewertet), []);
});

test('ungültige Noten und Daten werden abgelehnt', () => {
  for (const n of [0, 11, 7.5, NaN]) assert.throws(() => bewerte(titel('movie-1'), note(n)));
  assert.throws(() => bewerte(titel('movie-1'), note(8, '')));
  assert.throws(() => liesSammlung('{"titel":[{"id":"x"}]}'));
  assert.throws(() => liesSammlung('kaputt'));
});

test('sortiert nach Note, bei Gleichstand zuletzt gesehen zuerst', () => {
  const liste = [
    titel('movie-1', note(8, '2026-01-01')), titel('movie-2', note(9, '2025-01-01')),
    titel('tv-3', note(8, '2026-02-01')), titel('movie-4'),
  ];
  const ids = (o) => waehleAus(liste, { ansicht: 'gesehen', sortierung: 'note', filter: '', ...o }).map((t) => t.id);
  assert.deepEqual(ids(), ['movie-2', 'tv-3', 'movie-1']);
  assert.deepEqual(ids({ sortierung: 'datum' }), ['tv-3', 'movie-1', 'movie-2']);
  assert.deepEqual(ids({ ansicht: 'merkliste', sortierung: 'datum' }), ['movie-4']);
  assert.deepEqual(ids({ filter: 'TV' }), ['tv-3']);
});

test('gleichzeitiges Speichern verliert nichts, Umlaute bleiben heil', async (t) => {
  let datei = schreibeSammlung([]);
  let sha = 1;
  let gestoert = false;
  const antwort = (status, daten) => ({ ok: status < 400, status, json: async () => daten });
  t.mock.method(globalThis, 'fetch', async (_url, { method, body }) => {
    if (method !== 'PUT') return antwort(200, { content: Buffer.from(datei).toString('base64'), sha });
    if (!gestoert) {
      gestoert = true;
      datei = schreibeSammlung([titel('movie-1', { name: 'Vom Handy' })]);
      sha += 1;
    }
    const anfrage = JSON.parse(body);
    if (anfrage.sha !== sha) return antwort(409);
    datei = Buffer.from(anfrage.content, 'base64').toString();
    sha += 1;
    return antwort(200, {});
  });
  await speichere('token', merke(titel('tv-2', { name: 'Für Elise 🎬' })), 'test');
  assert.deepEqual(liesSammlung(datei).map((x) => x.name), ['Vom Handy', 'Für Elise 🎬']);
});
