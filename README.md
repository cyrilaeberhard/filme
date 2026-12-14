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

## Filme aus Reels importieren

Zwei Kurzbefehle auf dem iPhone, kein Zugriff auf Instagram:

- **Film merken**: macht ein Bildschirmfoto, liest den Text und hängt ihn an `filme-import.txt` im Ordner *Kurzbefehle* an. Am schnellsten über *Einstellungen, Bedienungshilfen, Tippen, Auf Rückseite tippen*.
- **Filme importieren**: öffnet die Seite mit dem gesammelten Text hinter `#import=` und löscht die Datei.

Die Seite gleicht den Text mit TMDB ab. Erkannte Titel warten im Tab *Importiert*, bis sie bestätigt sind. Ins Repo kommen nur Titel und Datum (`daten/importiert.json`), nie der gelesene Text.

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

## Schon gesehen?

Der Knopf im Bereich *Gesehen* zeigt bekannte Titel einzeln zum Bewerten. Er nimmt auch den Titelverlauf von Netflix als CSV-Datei. Der Verlauf und «Nicht gesehen» bleiben im Browser, ins Repo kommen nur Noten und Gemerktes.

## Merkliste einordnen

Gemerkte Titel bekommen die Stufe *Bald*, *Irgendwann* oder *Eher nicht*. Die ersten fünf aus *Bald* stehen als *Als Nächstes* zuoberst. Einordnen löscht nichts. Stufe und Reihenfolge stehen in `daten/titel.json` (`stufe`, `vorrang`).

## Top

Mit Schlüsseln stehen zuoberst die Trends von TMDB: die Top 10 der Woche, Passendes dazu, das Kino und Beliebtes bei den eigenen Abos (gewählt in *Film für heute*, sonst die drei wichtigsten Anbieter der Schweiz).

Der Rest des Tabs *Top* ist für alle sichtbar: die eigene Top 10, Zahlen und Bestenlisten nach Jahr, Genre und Jahrzehnt, alle aus den Noten berechnet. *Besser als ihr Ruf* und *Überschätzt* vergleichen mit TMDB und brauchen darum die Schlüssel. Im *Duell* klärt der Besitzer die Reihenfolge bei gleicher Note, sie steht als `rang` in `daten/titel.json`. *Als Bild* malt die Top 10 zum Verschicken.

Dazu kommen die *Film-Story* (das eigene Profil in wenigen Bildern), das *Quiz* für Besucher und *Abzeichen*. Der Rekord im Quiz bleibt im Browser. Werden an einem Tag mehr als vier Titel bewertet, gelten sie als nachgetragen und zählen nicht zu «Das Beste aus meinem Jahr».
