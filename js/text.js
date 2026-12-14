import { istSerie } from './sammlung.js?v=20261214142531';

// sv-SE schreibt das lokale Datum als JJJJ-MM-TT.
export const heute = () => new Date().toLocaleDateString('sv-SE');
export const alsDatum = (iso) => iso.split('-').map(Number).reverse().join('.');
export const typVon = (titel) => (istSerie(titel) ? 'serie' : 'film');
export const infoText = (titel) => [istSerie(titel) ? 'Serie' : 'Film', titel.jahr].filter(Boolean).join(', ');
