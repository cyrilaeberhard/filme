export function element(name, klasse, ...kinder) {
  const knoten = document.createElement(name);
  if (klasse) knoten.className = klasse;
  knoten.append(...kinder);
  return knoten;
}

export function knopf(klasse, beiKlick, ...kinder) {
  const neu = element('button', klasse, ...kinder);
  neu.type = 'button';
  neu.addEventListener('click', beiKlick);
  return neu;
}

// Ein Feld der Noten- und Skalenauswahl.
export function stufe(name, wert, text, required = false) {
  const feld = element('input');
  Object.assign(feld, { type: 'radio', name, value: wert, required });
  return element('label', '', feld, text);
}

export const zahlen = (bis) => Array.from({ length: bis }, (_, i) => String(i + 1));

// Ein Bindestrich bleibt am Ende der Zeile, statt die nächste zu beginnen.
export const schoenerUmbruch = (name) => name.replaceAll(' - ', '\u00a0- ');
