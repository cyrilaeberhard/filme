import { element, knopf } from './element.js?v=20261213155305';

// Eine Meldung am unteren Rand. Jede Änderung hat ihre eigene, damit kein Fehler überdeckt wird.
export function erstelleHinweis(ort) {
  const knoten = element('div', 'hinweis');
  let uhr;
  const schliesse = () => {
    clearTimeout(uhr);
    knoten.remove();
  };
  // aktion: [Beschriftung, Funktion]. Ohne dauer bleibt der Hinweis stehen.
  const zeige = (text, { aktion, dauer, schliessbar = false } = {}) => {
    clearTimeout(uhr);
    knoten.replaceChildren(
      element('p', '', text),
      ...(aktion ? [knopf('klein', () => { schliesse(); aktion[1](); }, aktion[0])] : []),
      ...(schliessbar ? [knopf('still', schliesse, 'Schliessen')] : []),
    );
    if (!knoten.isConnected) ort.append(knoten);
    if (dauer) uhr = setTimeout(schliesse, dauer);
  };
  return { zeige, schliesse };
}
