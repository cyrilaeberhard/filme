// Vor jeder Veröffentlichung: node stempel.js
// GitHub Pages lässt Browser jede Datei 10 Minuten behalten. Eine neue Versionsnummer an
// allen Verweisen sorgt dafür, dass nie alte und neue Dateien gemischt laufen.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

const version = new Date().toISOString().replace(/\D/g, '').slice(0, 14);
const dateien = ['index.html', 'filme.test.js', ...readdirSync('js').map((name) => `js/${name}`)];

for (const datei of dateien) {
  const alt = readFileSync(datei, 'utf8');
  writeFileSync(datei, alt.replace(/((?:\.\/|js\/|")[\w./-]+\.(?:js|css))(?:\?v=\d+)?(?=['"])/g, `$1?v=${version}`));
}
