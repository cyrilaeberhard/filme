# Filme

Meine Filme und Serien, bewertet von 1 bis 10: https://cyrilaeberhard.github.io/filme/

## Einrichten

Nur nötig, um selbst zu bewerten. Auf jedem Gerät einmal.

1. **GitHub-Token** erstellen: [github.com/settings/personal-access-tokens/new](https://github.com/settings/personal-access-tokens/new)
   - Repository access: *Only select repositories*, dann `filme`
   - Permissions, Repositories: *Contents* auf *Read and write*
   - Alles andere leer lassen
2. **TMDB-Key** erstellen: kostenloses Konto auf [themoviedb.org](https://www.themoviedb.org/signup), dann [Einstellungen, API](https://www.themoviedb.org/settings/api)
3. Auf der Seite ganz unten *Einrichten* öffnen und beide eintragen.

Die Schlüssel bleiben im Browser und gehören nie ins Repo. Gerät verloren? Token auf GitHub löschen.

## Entwickeln

```bash
python3 -m http.server 8123
```

```bash
npm test
```

Vor jeder Veröffentlichung neue Versionsnummern setzen, sonst mischen Browser bis zu 10 Minuten lang alte und neue Dateien:

```bash
node stempel.js
```

Die Begriffe stehen in [GLOSSARY.md](GLOSSARY.md), die Entscheidungen in [docs/adr](docs/adr).
