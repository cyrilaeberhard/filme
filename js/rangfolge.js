// Ordnet Titel mit gleicher Note durch Vergleiche: «Welcher ist besser?»
// Jeder neue Titel wird per Halbieren einsortiert. Das braucht wenige Fragen und kann sich nie widersprechen.

// werte: { [id]: { note, rang } }. Höherer Rang ist besser. Gilt nur, solange die Note noch dieselbe ist.
export const setzeRaenge = (werte) => (liste) =>
  liste.map((t) => (werte[t.id] && werte[t.id].note === t.note ? { ...t, rang: werte[t.id].rang } : t));

// titel: bewertete Titel eines Typs, die besten zuerst.
export function beginneDuelle(titel) {
  const noten = [...new Set(titel.map((t) => t.note))].sort((a, b) => b - a);
  const gruppen = noten.map((note) => {
    const gleiche = titel.filter((t) => t.note === note);
    const geordnet = gleiche.filter((t) => t.rang).sort((a, b) => b.rang - a.rang);
    const offen = gleiche.filter((t) => !t.rang);
    // Der erste Titel braucht keinen Vergleich.
    return geordnet.length ? { note, geordnet, offen } : { note, geordnet: offen.slice(0, 1), offen: offen.slice(1) };
  });
  return { gruppen, von: 0, bis: null, raenge: {} };
}

const offeneGruppe = ({ gruppen }) => gruppen.find((g) => g.offen.length);
const mitte = ({ von, bis }, { geordnet }) => Math.floor((von + (bis ?? geordnet.length)) / 2);

// Liefert { note, paar: [neuer, vorhandener], noch } oder null, wenn alles geordnet ist.
export function naechstesDuell(stand) {
  const gruppe = offeneGruppe(stand);
  if (!gruppe) return null;
  const noch = gruppe.offen.reduce((summe, _, i) => summe + Math.ceil(Math.log2(gruppe.geordnet.length + i + 1)), 0);
  return { note: gruppe.note, paar: [gruppe.offen[0], gruppe.geordnet[mitte(stand, gruppe)]], noch };
}

// neuerGewinnt: Ist der erste Titel des Paars der bessere?
export function entscheide(stand, neuerGewinnt) {
  const gruppe = offeneGruppe(stand);
  const stelle = mitte(stand, gruppe);
  const von = neuerGewinnt ? stand.von : stelle + 1;
  const bis = neuerGewinnt ? stelle : stand.bis ?? gruppe.geordnet.length;
  if (von < bis) return { ...stand, von, bis };
  const [neuer, ...offen] = gruppe.offen;
  const geordnet = gruppe.geordnet.toSpliced(von, 0, neuer);
  const raenge = Object.fromEntries(geordnet.map((t, i) => [t.id, { note: gruppe.note, rang: geordnet.length - i }]));
  return {
    gruppen: stand.gruppen.map((g) => (g === gruppe ? { ...g, geordnet, offen } : g)),
    von: 0,
    bis: null,
    raenge: { ...stand.raenge, ...raenge },
  };
}
