// Hält den bestätigten Stand von GitHub und legt Änderungen darüber, die noch gespeichert werden.
// So erscheint jede Änderung sofort. Scheitert das Speichern, fällt nur sie wieder weg.
// Laden und Speichern laufen nacheinander, damit kein älterer Stand einen neueren ersetzt.
// ponytail: Offene Änderungen leben nur im Speicher der Seite; wer sie vorher schliesst, verliert sie.
export function erstelleAblage() {
  let bestaetigt = [];
  let offene = [];
  let kette = Promise.resolve();

  const reiheEin = (hole) => {
    const lauf = kette.then(hole).then((liste) => { bestaetigt = liste; });
    kette = lauf.catch(() => {});
    return lauf;
  };

  return {
    bestaetigt: () => bestaetigt,
    stand: () => offene.reduce((liste, { sofort }) => sofort(liste), bestaetigt),
    wartet: () => offene.length > 0,
    setze: (liste) => { bestaetigt = liste; },
    lade: reiheEin,
    // sofort: Änderung für die Anzeige. speichere: liefert die gespeicherte Liste.
    sichere: (sofort, speichere) => {
      const eintrag = { sofort };
      offene = [...offene, eintrag];
      return reiheEin(speichere).finally(() => { offene = offene.filter((e) => e !== eintrag); });
    },
  };
}

// Lädt mehrere Listen auf einmal. ablagen: { feld: ablage }, hole() liefert { feld: liste }.
// Verschachtelt, damit währenddessen keine der Listen gespeichert wird.
export async function ladeAlle(ablagen, hole) {
  let daten;
  const holeZuerst = async () => { daten = await hole(); };
  await Object.entries(ablagen).reduce((innen, [feld, ablage]) => () => ablage.lade(async () => {
    await innen();
    return daten[feld];
  }), holeZuerst)();
  return daten;
}
