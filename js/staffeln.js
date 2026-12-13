// Die Auswahlfelder für Staffelnoten im Formular.
import { element } from './element.js?v=20261213173823';

function staffelFeld(nummer, note) {
  const wahl = element('select', '', new Option('keine Note', ''), ...Array.from({ length: 10 }, (_, i) => new Option(i + 1)));
  wahl.dataset.staffel = nummer;
  wahl.value = note ?? '';
  return element('label', '', `Staffel ${nummer}`, wahl);
}

export const liesStaffeln = () =>
  [...document.querySelectorAll('[data-staffel]')]
    .filter((wahl) => wahl.value)
    .map((wahl) => ({ nummer: Number(wahl.dataset.staffel), note: Number(wahl.value) }));

export function zeichneStaffeln(nummern, noten) {
  const alle = [...new Set([...nummern, ...noten.map((s) => s.nummer)])].sort((a, b) => a - b);
  document.querySelector('#staffelliste').replaceChildren(
    ...alle.map((nummer) => staffelFeld(nummer, noten.find((s) => s.nummer === nummer)?.note)));
}
