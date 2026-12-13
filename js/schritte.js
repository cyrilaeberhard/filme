// Verbindet einen Dialog mit der Zurück-Taste: Jede Ansicht darin ist ein Schritt im Browserverlauf.
// Zurück zeigt die vorherige Ansicht, beim ersten Schritt schliesst es den Dialog.
export function erstelleSchritte(dialog, beiWechsel) {
  let schritte = [];
  // Der Browser geht verzögert zurück. Bis dahin warten neue Schritte auf ihren Eintrag im Verlauf,
  // sonst würde das Aufräumen den eben geöffneten Titel wieder schliessen.
  let raeumtAuf = false;

  const trageEin = ({ kennung }) => history.pushState({ schritt: kennung }, '');

  function verlasse() {
    const anzahl = schritte.length;
    schritte = [];
    if (!anzahl || raeumtAuf) return;
    raeumtAuf = true;
    history.go(-anzahl);
  }

  window.addEventListener('popstate', ({ state }) => {
    if (raeumtAuf) {
      raeumtAuf = false;
      schritte.forEach(trageEin);
      return;
    }
    // Unbekannte Schritte stammen von vor dem Neuladen oder aus einem schon geschlossenen Dialog.
    schritte = schritte.slice(0, schritte.findIndex((s) => s.kennung === state?.schritt) + 1);
    beiWechsel(schritte.length);
    if (schritte.length) schritte.at(-1).zeige();
    else dialog.close();
  });
  // Das Ereignis kommt verzögert: Vielleicht ist schon der nächste Titel offen.
  dialog.addEventListener('close', () => { if (!dialog.open) verlasse(); });

  return function betrete(zeige) {
    if (!dialog.open) verlasse();
    const schritt = { kennung: crypto.randomUUID(), zeige };
    schritte = [...schritte, schritt];
    if (!raeumtAuf) trageEin(schritt);
    beiWechsel(schritte.length);
    zeige();
  };
}
