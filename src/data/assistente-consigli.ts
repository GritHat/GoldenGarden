// Consigli brevi e generici dell'assistente, ripresi da fonti ufficiali. Valgono per tutti:
// non sono personalizzati, non valutano la salute e non parlano di farmaci.
import type { PetaloId } from '../core/model';

export type Fonte = { nome: string; url: string };
export type Consiglio = { petalo: PetaloId; testo: string; fonte: Fonte };

const CREA: Fonte = { nome: 'CREA, Linee guida per una sana alimentazione 2018', url: 'https://www.crea.gov.it/web/alimenti-e-nutrizione/-/linee-guida-per-una-sana-alimentazione-2018' };
const OMS: Fonte = { nome: 'OMS, Linee guida su attività fisica e sedentarietà 2020', url: 'https://www.who.int/publications/i/item/9789240015128' };
const MINSAL_MOV: Fonte = { nome: 'Ministero della Salute, Attività fisica', url: 'https://www.salute.gov.it/new/it/tema/attivita-fisica/' };
const MINSAL: Fonte = { nome: 'Ministero della Salute', url: 'https://www.salute.gov.it' };

export const CONSIGLI: Consiglio[] = [
  { petalo: 'fruttaVerdura', testo: 'Ogni giorno prova a mangiare 5 porzioni tra frutta e verdura, di colori diversi.', fonte: CREA },
  { petalo: 'fruttaVerdura', testo: 'Un frutto è anche una buona merenda, a metà mattina o a metà pomeriggio.', fonte: CREA },
  { petalo: 'fruttaVerdura', testo: 'Scegli frutta e verdura di stagione: hanno più gusto.', fonte: CREA },

  { petalo: 'acqua', testo: 'Bevi acqua spesso durante la giornata, anche se non hai sete.', fonte: CREA },
  { petalo: 'acqua', testo: 'Con l’età la sete si sente meno: tieni un bicchiere d’acqua sempre a portata di mano.', fonte: CREA },
  { petalo: 'acqua', testo: 'Quando fa caldo bevi ancora di più, a piccoli sorsi.', fonte: CREA },

  { petalo: 'cerealiLegumi', testo: 'Quando puoi, scegli pane, pasta e riso integrali.', fonte: CREA },
  { petalo: 'cerealiLegumi', testo: 'Porta in tavola i legumi, come fagioli, ceci e lenticchie, più volte alla settimana.', fonte: CREA },

  { petalo: 'movimento', testo: 'Ogni movimento conta: anche pochi minuti di cammino fanno bene.', fonte: OMS },
  { petalo: 'movimento', testo: 'Per le persone adulte e anziane l’OMS indica almeno 150 minuti di attività moderata alla settimana, come camminare.', fonte: OMS },
  { petalo: 'movimento', testo: 'Alzati dalla sedia ogni tanto e fai due passi in casa.', fonte: MINSAL_MOV },
  { petalo: 'movimento', testo: 'Camminare in compagnia è più bello: chiedi a un vicino di venire con te.', fonte: MINSAL_MOV },

  { petalo: 'terapia', testo: 'Segui solo quello che ha scritto il tuo medico. Per ogni dubbio chiedi a lui o al farmacista.', fonte: MINSAL },
  { petalo: 'terapia', testo: 'Un promemoria di un familiare può aiutarti a ricordare gli orari scritti dal medico.', fonte: MINSAL },
];
