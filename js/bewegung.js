// Kopfzeile und Titelfenster am iPhone: Sie folgen dem Finger, statt im Weg zu stehen.

const SCHWELLE = 8;
const KOPF_AB = 120;
// Wie weit ein Schwung noch rollt, wie beim Scrollen.
const BREMSE = 0.99;
const SCHMAL = matchMedia('(max-width: 39.99rem)');

// Beim Herunterscrollen verschwindet die Kopfzeile, beim Hochscrollen ist sie sofort wieder da.
export function bewegeKopf(kopf) {
  let letzte = window.scrollY;
  window.addEventListener('scroll', () => {
    const hoehe = Math.max(0, window.scrollY);
    if (Math.abs(hoehe - letzte) < SCHWELLE) return;
    kopf.classList.toggle('weg', hoehe > letzte && hoehe > KOPF_AB);
    letzte = hoehe;
  }, { passive: true });
  kopf.addEventListener('focusin', () => kopf.classList.remove('weg'));
}

// Steht das Blatt ganz oben, zieht ein Wisch nach unten es weg. Ein kurzer Schwung genügt.
export function macheZiehbar(dialog) {
  let zug = null;

  const bewege = (strecke) => {
    dialog.classList.toggle('gezogen', strecke !== null);
    dialog.style.transform = strecke === null ? '' : `translateY(${strecke}px)`;
  };
  // Eine Liste im Blatt, die selbst noch nach oben rollen kann, hat Vorrang.
  const stehtOben = (ziel) => {
    for (let knoten = ziel; knoten && knoten !== dialog.parentElement; knoten = knoten.parentElement) {
      if (knoten.scrollTop > 0) return false;
    }
    return true;
  };
  dialog.addEventListener('touchstart', (e) => {
    const [finger] = e.touches;
    zug = e.touches.length === 1 && SCHMAL.matches && stehtOben(e.target)
      ? { x: finger.clientX, start: finger.clientY, y: finger.clientY, zeit: e.timeStamp, tempo: 0, aktiv: false } : null;
  }, { passive: true });
  dialog.addEventListener('touchmove', (e) => {
    if (!zug) return;
    const [finger] = e.touches;
    const strecke = finger.clientY - zug.start;
    if (!zug.aktiv) {
      // Seitwärts und nach oben gehört dem Browser.
      if (strecke <= Math.abs(finger.clientX - zug.x) || !e.cancelable) {
        zug = null;
        return;
      }
    }
    e.preventDefault();
    const dauer = Math.max(1, e.timeStamp - zug.zeit);
    zug = { ...zug, y: finger.clientY, zeit: e.timeStamp, tempo: (finger.clientY - zug.y) / dauer, aktiv: true };
    bewege(Math.max(0, strecke));
  }, { passive: false });
  const lasseLos = (e) => {
    const letzter = zug;
    zug = null;
    if (!letzter?.aktiv) return;
    const ziel = letzter.y - letzter.start + letzter.tempo * (BREMSE / (1 - BREMSE));
    bewege(null);
    if (e.type === 'touchend' && ziel > dialog.offsetHeight / 3) dialog.close();
  };
  dialog.addEventListener('touchend', lasseLos);
  dialog.addEventListener('touchcancel', lasseLos);
}
