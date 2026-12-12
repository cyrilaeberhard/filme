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
