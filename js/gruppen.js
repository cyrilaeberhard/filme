// Mehrere Abfragen gleichzeitig, aber nicht alle auf einmal.
export async function inGruppen(eintraege, groesse, tue) {
  const gruppen = Array.from({ length: Math.ceil(eintraege.length / groesse) }, (_, i) => eintraege.slice(i * groesse, (i + 1) * groesse));
  return gruppen.reduce(async (bisher, gruppe) => [...await bisher, ...await Promise.all(gruppe.map(tue))], Promise.resolve([]));
}
