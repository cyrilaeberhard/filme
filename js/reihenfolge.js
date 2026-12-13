// Was von der Merkliste kommt als Nächstes? Jeder Titel hat freiwillig eine Stufe und einen Vorrang.
// Einordnen löscht nie etwas, auch «Eher nicht» bleibt auf der Merkliste.
export const STUFEN = { bald: 'Bald', irgendwann: 'Irgendwann', kaum: 'Eher nicht' };
export const PLAETZE = 5;

const vorrangVon = (titel) => titel.vorrang ?? 0;
const istOffen = (titel) => titel.note === null;

// werte: { [id]: { stufe, vorrang } }. Ohne Stufe ist der Titel wieder nicht eingeordnet.
export const ordneEin = (werte) => (liste) =>
  liste.map((t) => (istOffen(t) && werte[t.id]
    ? { ...t, stufe: werte[t.id].stufe, vorrang: werte[t.id].vorrang || undefined }
    : t));
export const einordnungVon = (titel) => ({ stufe: titel.stufe, vorrang: titel.vorrang });

const vorraenge = (liste) => [0, ...liste.filter((t) => istOffen(t) && t.stufe === 'bald').map(vorrangVon)];
export const alsErstes = (id) => (liste) => ordneEin({ [id]: { stufe: 'bald', vorrang: Math.max(...vorraenge(liste)) + 1 } })(liste);
export const spaeter = (id) => (liste) => ordneEin({ [id]: { stufe: 'bald', vorrang: Math.min(...vorraenge(liste)) - 1 } })(liste);

// Von Hand Vorgezogenes zuerst, dann was am besten passt. Teile einer Reihe stehen zusammen, der älteste zuerst.
function sortiere(liste, passung, reiheVon) {
  const gruppe = (t) => `${vorrangVon(t)} ${reiheVon(t) ?? t.id}`;
  const beste = liste.reduce((bisher, t) => bisher.set(gruppe(t), Math.max(bisher.get(gruppe(t)) ?? 0, passung(t) ?? 0)), new Map());
  return liste.toSorted((a, b) => vorrangVon(b) - vorrangVon(a)
    || beste.get(gruppe(b)) - beste.get(gruppe(a))
    || gruppe(a).localeCompare(gruppe(b)) * Number(Boolean(reiheVon(a) ?? reiheVon(b)))
    || (reiheVon(a) && reiheVon(a) === reiheVon(b) ? (a.jahr ?? '9999').localeCompare(b.jahr ?? '9999') : 0)
    || b.hinzugefuegt.localeCompare(a.hinzugefuegt));
}

// merkliste: die gemerkten Titel eines Typs. Liefert [{ name, titel }], leere Abschnitte fehlen.
export function teileMerkliste(merkliste, { passung = () => null, reiheVon = () => null } = {}) {
  const mit = (stufe) => sortiere(merkliste.filter((t) => t.stufe === stufe), passung, reiheVon);
  const bald = mit('bald');
  return [
    { name: 'Als Nächstes', titel: bald.slice(0, PLAETZE), nummeriert: true },
    { name: 'Danach', titel: bald.slice(PLAETZE) },
    { name: 'Noch nicht eingeordnet', titel: mit(undefined) },
    { name: STUFEN.irgendwann, titel: mit('irgendwann') },
    { name: STUFEN.kaum, titel: mit('kaum') },
  ].filter(({ titel }) => titel.length);
}

// Für «Film für heute»: Was bald dran sein soll, kommt dort häufiger.
const GEWICHTE = { bald: 3, irgendwann: 1, kaum: 0.2 };
export const gewichtVon = (titel) => GEWICHTE[titel.stufe] ?? 1;
