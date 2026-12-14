// Malt die Top 10 als quadratisches Bild zum Verschicken. Alles geschieht im Browser.
import { element, knopf } from './element.js?v=20261214125755';
import { posterUrl } from './tmdb.js?v=20261214125755';

const SEITE = 1080;
const RAND = 60;
const ABSTAND = 18;
const SCHRIFT = '"Avenir Next Condensed", "Roboto Condensed", "Arial Narrow", sans-serif';
const FARBEN = { grund: '#160d13', schein: '#3d1b2e', flaeche: '#26171f', text: '#f6ebe4', leise: '#bda3ad', licht: '#ffc145' };
const GROSSE = 3;
const KLEINE = 7;

// Ohne Poster bleibt eine Fläche mit dem Namen.
const ladePoster = ({ poster }) => new Promise((fertig) => {
  if (!poster) return fertig(null);
  const img = new Image();
  // Sonst liesse sich das fertige Bild nicht auslesen.
  img.crossOrigin = 'anonymous';
  img.onload = () => fertig(img);
  img.onerror = () => fertig(null);
  img.src = posterUrl(poster, 500);
});

function maleTitel(stift, { titel, img, platz }, x, y, breite) {
  const hoehe = breite * 1.5;
  stift.save();
  stift.beginPath();
  stift.roundRect(x, y, breite, hoehe, 10);
  stift.clip();
  stift.fillStyle = FARBEN.flaeche;
  stift.fillRect(x, y, breite, hoehe);
  if (img) {
    stift.drawImage(img, x, y, breite, hoehe);
  } else {
    stift.fillStyle = FARBEN.leise;
    stift.font = `700 ${breite / 8}px ${SCHRIFT}`;
    stift.fillText(titel.name, x + 10, y + hoehe / 2, breite - 20);
  }
  const schatten = stift.createLinearGradient(0, y + hoehe * 0.55, 0, y + hoehe);
  schatten.addColorStop(0, 'rgb(22 13 19 / 0)');
  schatten.addColorStop(1, 'rgb(22 13 19 / .95)');
  stift.fillStyle = schatten;
  stift.fillRect(x, y, breite, hoehe);
  stift.fillStyle = FARBEN.licht;
  stift.font = `700 ${breite * 0.42}px ${SCHRIFT}`;
  stift.fillText(String(platz), x + breite * 0.06, y + hoehe - breite * 0.06);
  stift.restore();
}

async function male(titel, ueberschrift) {
  const bilder = await Promise.all(titel.map(ladePoster));
  const eintraege = titel.map((t, i) => ({ titel: t, img: bilder[i], platz: i + 1 }));
  const flaeche = element('canvas');
  Object.assign(flaeche, { width: SEITE, height: SEITE });
  const stift = flaeche.getContext('2d');
  const grund = stift.createRadialGradient(200, 0, 0, 200, 0, SEITE);
  grund.addColorStop(0, FARBEN.schein);
  grund.addColorStop(1, FARBEN.grund);
  stift.fillStyle = grund;
  stift.fillRect(0, 0, SEITE, SEITE);
  stift.fillStyle = FARBEN.text;
  stift.font = `700 92px ${SCHRIFT}`;
  stift.fillText(ueberschrift, RAND, 140, SEITE - 2 * RAND);

  const breiteFuer = (anzahl) => (SEITE - 2 * RAND - (anzahl - 1) * ABSTAND) / anzahl;
  const reihe = (teil, anzahl, y) => teil.forEach((eintrag, i) =>
    maleTitel(stift, eintrag, RAND + i * (breiteFuer(anzahl) + ABSTAND), y, breiteFuer(anzahl)));
  const oben = 200;
  reihe(eintraege.slice(0, GROSSE), GROSSE, oben);
  reihe(eintraege.slice(GROSSE), KLEINE, oben + breiteFuer(GROSSE) * 1.5 + ABSTAND * 2);
  stift.fillStyle = FARBEN.leise;
  stift.font = `500 30px ${SCHRIFT}`;
  stift.fillText(`${location.host}${location.pathname}`.replace(/\/(index\.html)?$/, ''), RAND, SEITE - 45);
  return flaeche;
}

// Zuerst die Vorschau, dann teilen: Der Browser erlaubt das Teilen nur direkt nach einem Tipp.
export async function zeigeTopbild(ort, titel, ueberschrift, gilt) {
  const flaeche = await male(titel, ueberschrift);
  const daten = await new Promise((fertig) => flaeche.toBlob(fertig, 'image/jpeg', 0.9));
  if (!gilt() || !daten) return;
  const datei = new File([daten], 'top10.jpg', { type: 'image/jpeg' });
  const vorschau = element('img', 'topbild');
  Object.assign(vorschau, { src: flaeche.toDataURL('image/jpeg', 0.9), alt: `${ueberschrift}: ${titel.map((t) => t.name).join(', ')}` });
  const meldung = element('p', 'info');
  meldung.setAttribute('role', 'status');
  const teile = async () => {
    try {
      await navigator.share({ files: [datei] });
    } catch (fehler) {
      // Abbrechen ist kein Fehler.
      if (fehler.name !== 'AbortError') meldung.textContent = 'Das Teilen hat nicht geklappt. Halte das Bild gedrückt, um es zu sichern.';
    }
  };
  const speichern = element('a', '', 'Bild speichern');
  Object.assign(speichern, { href: vorschau.src, download: datei.name });
  ort.replaceChildren(element('div', 'rueckblick', vorschau,
    navigator.canShare?.({ files: [datei] }) ? knopf('haupt', teile, 'Teilen') : speichern, meldung));
}
