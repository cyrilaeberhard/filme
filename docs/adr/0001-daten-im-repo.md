# Sammlung als JSON-Datei im Repo

Die Sammlung muss auf mehreren Geräten denselben Stand haben, GitHub Pages hat aber keinen Server. Sie liegt deshalb in `daten/titel.json`, und die Seite schreibt über die GitHub-API direkt ins Repo, statt eine Datenbank wie Supabase zu nutzen. So gibt es keinen zweiten Dienst, und jede Änderung ist als Commit gesichert.

## Consequences

- Der Besitzer braucht auf jedem Gerät einen GitHub-Token. Er liegt im `localStorage` und gilt nur für dieses Repo.
- Alle Seiten unter `cyrilaeberhard.github.io` teilen sich diesen `localStorage`. Fremder Code auf einer davon könnte den Token lesen.
- Besucher sehen Änderungen erst, wenn GitHub Pages neu veröffentlicht hat.
- Gelöschte Titel und Kommentare bleiben im öffentlichen Git-Verlauf sichtbar.
