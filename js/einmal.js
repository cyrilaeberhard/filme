// Diese Daten ändern sich kaum, darum fragt jeder Besuch der Seite sie nur einmal pro Titel oder Person ab.
export function einmalProId(hole) {
  const abfragen = new Map();
  return (id) => {
    if (!abfragen.has(id)) {
      const abfrage = hole(id);
      abfragen.set(id, abfrage);
      abfrage.catch(() => abfragen.delete(id));
    }
    return abfragen.get(id);
  };
}
