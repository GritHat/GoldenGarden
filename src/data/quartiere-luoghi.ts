// Luoghi e bisogni del quartiere di Giardino. Tutto INVENTATO: nessuna via, piazza o struttura reale.
import type { Bisogno } from '../core/model';

export type LuogoId = 'parco' | 'mercato' | 'cdc' | 'anziani' | 'orto';

/** Ogni luogo occupa un rettangolo di celle della griglia del quartiere (x 0-10, y 0-8). */
export const LUOGHI: Record<LuogoId, { nome: string; x: number; y: number; w: number; d: number; colore: string }> = {
  parco: { nome: 'Parco dei Tigli', x: 6, y: 3, w: 3, d: 2, colore: '#7FE0A8' },
  mercato: { nome: 'Mercato rionale', x: 4, y: 7, w: 2, d: 2, colore: '#FFB547' },
  cdc: { nome: 'Casa della Comunità', x: 9, y: 4, w: 2, d: 2, colore: '#7FF0BE' },
  anziani: { nome: 'Centro anziani', x: 2, y: 1, w: 2, d: 1, colore: '#FFD36E' },
  orto: { nome: 'Orto condiviso', x: 0, y: 4, w: 2, d: 2, colore: '#B6E36B' },
};

export type InfoBisogno = {
  nome: string; // sul bottone
  per: string; // "per una passeggiata al parco"
  invito: string; // "a una passeggiata al parco"
  breve: string; // "una passeggiata"
  luogo: LuogoId;
  icona: string; // path SVG 24x24
};

export const BISOGNI: Record<Bisogno, InfoBisogno> = {
  passeggiata: {
    nome: 'Passeggiata al parco', per: 'per una passeggiata al parco', invito: 'a una passeggiata al parco', breve: 'una passeggiata', luogo: 'parco',
    icona: 'M13 4a1.6 1.6 0 1 0 0 .01M10 21l2-6 2.5 2.5V21M9.5 11.5 11 8l3 1.5 2 3M11 8l-1.5 7M8 12.5l1.5-1',
  },
  pranzo: {
    nome: 'Pranzo insieme', per: 'per pranzare insieme', invito: 'a pranzo insieme', breve: 'un pranzo insieme', luogo: 'anziani',
    icona: 'M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 3c-2 2-2.5 5-2 8h3V3M17 11v10',
  },
  spesa: {
    nome: 'Spesa al mercato', per: 'per fare la spesa al mercato', invito: 'a fare la spesa al mercato', breve: 'la spesa al mercato', luogo: 'mercato',
    icona: 'M4 9h16l-1.5 11h-13L4 9ZM8 9l3-5M16 9l-3-5M9 13v3M15 13v3',
  },
  compagnia: {
    nome: 'Due chiacchiere', per: 'per due chiacchiere', invito: 'a fare due chiacchiere', breve: 'due chiacchiere', luogo: 'cdc',
    icona: 'M4 5h11v8H9l-3 3v-3H4zM15 9h5v7h-2v3l-3-3h-4v-3',
  },
  ginnastica: {
    nome: 'Ginnastica dolce', per: 'per la ginnastica dolce', invito: 'alla ginnastica dolce', breve: 'la ginnastica dolce', luogo: 'cdc',
    icona: 'M12 3.5a1.5 1.5 0 1 0 0 .01M4 9l8 1 8-1M12 10v5l-3 6M12 15l3 6',
  },
  orto: {
    nome: 'Lavorare nell’orto', per: 'per lavorare nell’orto', invito: 'a lavorare nell’orto', breve: 'l’orto', luogo: 'orto',
    icona: 'M12 21v-9M12 12c0-4-3-6-7-6 0 4 3 6 7 6Zm0-1c0-4 3-6 7-6 0 4-3 6-7 6ZM5 21h14',
  },
};

export const ORDINE_BISOGNI: Bisogno[] = ['passeggiata', 'pranzo', 'spesa', 'compagnia', 'ginnastica', 'orto'];
export const BISOGNI_SEMPLICI: Bisogno[] = ['passeggiata', 'pranzo', 'compagnia'];
export const QUANDO = ['oggi pomeriggio', 'domani mattina', 'giovedì mattina', 'sabato pomeriggio'];

/** Richieste di partenza della demo (id fissi: non si duplicano). */
export const RICHIESTE_DEMO = [
  { id: 'rq-demo-lucia-passeggiata', persona: 'lucia', bisogno: 'passeggiata' as Bisogno, quando: 'giovedì mattina' },
  { id: 'rq-demo-teresa-spesa', persona: 'teresa', bisogno: 'spesa' as Bisogno, quando: 'sabato pomeriggio' },
];
