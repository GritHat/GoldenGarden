// I 5 pilastri quotidiani del fiore. Obiettivi tratti dalle linee guida ufficiali citate in `fonte`.
// Giardino non valuta la salute di nessuno: conta solo gesti quotidiani dichiarati dalle persone.
import type { PetaloId, Segno, Stato, Id } from './model';
import { oggi } from './model';

export type DefPetalo = {
  id: PetaloId;
  nome: string;
  breve: string;
  unita: string; // "porzioni", "bicchieri"...
  passo: number; // quanto aggiunge un tocco
  obiettivo: number; // per giorno (per la terapia: calcolato dagli orari del medico)
  colore: string;
  icona: string; // emoji semplice usata solo come segnaposto accessibile
  fonte: { nome: string; url: string };
  /** frasi per il riconoscimento vocale ("ho bevuto un bicchiere d'acqua") */
  parole: RegExp[];
};

export const PETALI: DefPetalo[] = [
  {
    id: 'fruttaVerdura', nome: 'Frutta e verdura', breve: 'Frutta e verdura', unita: 'porzioni', passo: 1, obiettivo: 5, colore: '#5BC27A', icona: '🥕',
    fonte: { nome: 'CREA, Linee guida per una sana alimentazione 2018', url: 'https://www.crea.gov.it/web/alimenti-e-nutrizione/-/linee-guida-per-una-sana-alimentazione-2018' },
    parole: [/frutt/, /verdur/, /insalat/, /mela|pera|arancia|banana|carot|pomodor|zucchin|spinac|broccol|finocch/],
  },
  {
    id: 'acqua', nome: 'Acqua', breve: 'Acqua', unita: 'bicchieri', passo: 1, obiettivo: 8, colore: '#4FB3E8', icona: '💧',
    fonte: { nome: 'CREA, Linee guida 2018 — «Bevi ogni giorno acqua in abbondanza»', url: 'https://www.crea.gov.it/web/alimenti-e-nutrizione/-/linee-guida-per-una-sana-alimentazione-2018' },
    parole: [/acqua/, /bevut|bere|bicchier/],
  },
  {
    id: 'cerealiLegumi', nome: 'Cereali e legumi', breve: 'Cereali, legumi', unita: 'porzioni', passo: 1, obiettivo: 3, colore: '#E0B25A', icona: '🌾',
    fonte: { nome: 'CREA, Linee guida 2018 — cereali integrali e legumi', url: 'https://www.crea.gov.it/web/alimenti-e-nutrizione/-/linee-guida-per-una-sana-alimentazione-2018' },
    parole: [/legum|fagiol|ceci|lenticch|pisell/, /pane|pasta|riso|cereal|orzo|farro|integral/],
  },
  {
    id: 'movimento', nome: 'Movimento', breve: 'Movimento', unita: 'minuti', passo: 10, obiettivo: 30, colore: '#F08A5D', icona: '🚶',
    fonte: { nome: 'OMS, Linee guida su attività fisica 2020 (Ministero della Salute)', url: 'https://www.salute.gov.it/new/it/tema/attivita-fisica/' },
    parole: [/cammin|passeggi|movimento|ginnastic|ballat|bicicl|scale|esercizi/],
  },
  {
    id: 'terapia', nome: 'Terapia', breve: 'Terapia', unita: 'volte', passo: 1, obiettivo: 1, colore: '#B48CF2', icona: '💊',
    fonte: { nome: 'Indicazioni del proprio medico (testo del medico)', url: '' },
    parole: [/terapi|medicin|pastigl|compress|pillol/],
  },
];

export const petalo = (id: PetaloId) => PETALI.find((p) => p.id === id)!;

/** Obiettivo del giorno per una persona: per la terapia sono le prese indicate dal medico. */
export function obiettivo(stato: Stato, persona: Id, p: PetaloId): number {
  if (p !== 'terapia') return petalo(p).obiettivo;
  return Object.values(stato.terapie).filter((t) => t.persona === persona).reduce((n, t) => n + t.orari.length, 0);
}

export function segniDelGiorno(stato: Stato, persona: Id, giorno = oggi()): Segno[] {
  return Object.values(stato.segni).filter((s) => s.persona === persona && s.giorno === giorno);
}

/** 0..1 per petalo: quanto è "pieno" oggi. */
export function pienezza(stato: Stato, persona: Id, giorno = oggi()): Record<PetaloId, number> {
  const out = {} as Record<PetaloId, number>;
  const segni = segniDelGiorno(stato, persona, giorno);
  for (const p of PETALI) {
    const ob = obiettivo(stato, persona, p.id);
    const fatto = segni.filter((s) => s.petalo === p.id).reduce((n, s) => n + s.quantita, 0);
    out[p.id] = ob <= 0 ? -1 : Math.min(1, fatto / ob); // -1 = petalo non pertinente (nessuna terapia)
  }
  return out;
}

/** Riconosce un petalo da una frase detta a voce. Non interpreta nulla di clinico. */
export function petaloDaFrase(frase: string): PetaloId | null {
  const n = frase.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  for (const p of PETALI) if (p.parole.some((r) => r.test(n))) return p.id;
  return null;
}
