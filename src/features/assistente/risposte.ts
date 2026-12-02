// Costruisce le risposte dell'assistente a partire dall'intenzione e dallo stato condiviso.
// Funzioni pure (nessun DOM): si possono provare con vitest.
import type { Bisogno, Id, Persona, PetaloId, Promemoria, Stato } from '../../core/model';
import { oggi } from '../../core/model';
import { obiettivo, PETALI, segniDelGiorno } from '../../core/petali';
import { CONSIGLI, type Consiglio, type Fonte } from '../../data/assistente-consigli';
import { trovaPersona, type Intento } from './intenti';

export type Meta = 'fiore' | 'rete' | 'giardino' | 'quartiere' | 'terapia';

export type AzioneBottone =
  | { tipo: 'segna'; petalo: PetaloId; quantita: number }
  | { tipo: 'annulla' }
  | { tipo: 'annullaSegno'; id: Id }
  | { tipo: 'vai'; schermata: Meta; id?: Id }
  | { tipo: 'dici'; frase: string }
  | { tipo: 'tel112' }
  | { tipo: 'avvisaRete' };

export type Bottone = { etichetta: string; azione: AzioneBottone; tono?: 'si' | 'no' | 'rosso' | 'normale' };

export type Risposta = {
  testo: string;
  fonte?: Fonte;
  bottoni: Bottone[];
  emergenza?: { crisi: boolean };
  /** schermata da aprire quando l'assistente ha finito di parlare */
  naviga?: { schermata: Meta; id?: Id };
};

export const RIMANDO = 'Per ogni dubbio chiedi al tuo medico o al farmacista.';
export const NO_FARMACI = 'Su questo non posso aiutarti: chiedi al tuo medico o al farmacista.';
export const NON_CAPITO = 'Non ho capito. Puoi dirmi per esempio: cosa devo fare oggi?';

export const SUGGERIMENTI = [
  'Cosa devo fare oggi?',
  'Quando prendo la terapia?',
  'Ho bevuto un bicchiere d’acqua',
  'Ho camminato mezz’ora',
  'Voglio fare una passeggiata con qualcuno',
  'Dammi un consiglio per l’acqua',
];

const dici = (frase: string): Bottone => ({ etichetta: frase, azione: { tipo: 'dici', frase } });

/** Persone legate a me da un filo d'oro: prima la famiglia, poi i vicini e gli amici. */
export function collegati(stato: Stato, io: Id): Persona[] {
  const ordine: Record<string, number> = { familiare: 0, vicino: 1, amico: 2, volontario: 3, operatore: 4, persona: 5 };
  const ids = new Set<Id>();
  for (const f of Object.values(stato.fili)) {
    if (f.a === io) ids.add(f.b);
    else if (f.b === io) ids.add(f.a);
  }
  return [...ids].map((id) => stato.persone[id]).filter(Boolean).sort((a, b) => (ordine[a.ruolo] ?? 9) - (ordine[b.ruolo] ?? 9));
}

const elenco = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} e ${xs[xs.length - 1]}`);
const chi = (p: Persona) => (p.descrizione ? `${p.nome} (${p.descrizione})` : p.nome);

export function promemoriaDiOggi(stato: Stato, io: Id, d = new Date()): Promemoria[] {
  const g = oggi(d);
  return Object.values(stato.promemoria)
    .filter((p) => p.per === io && p.attivo)
    .filter((p) => p.ricorrenza.tipo === 'ogni-giorno' || (p.ricorrenza.tipo === 'una-volta' && p.ricorrenza.data === g) || (p.ricorrenza.tipo === 'giorni' && p.ricorrenza.giorni.includes(d.getDay())))
    .sort((a, b) => a.ora.localeCompare(b.ora));
}

function rispostaOggi(stato: Stato, io: Id, d: Date): Risposta {
  const parti: string[] = [];
  const prom = promemoriaDiOggi(stato, io, d);
  if (prom.length) {
    parti.push('Oggi hai questi promemoria.');
    for (const p of prom) {
      const da = stato.persone[p.da];
      parti.push(`Alle ${p.ora}: ${p.titolo}${da && p.da !== io ? `, da ${da.nome}` : ''}.`);
    }
  } else parti.push('Oggi non hai promemoria.');

  const segni = segniDelGiorno(stato, io, oggi(d));
  const mancano: string[] = [];
  for (const p of PETALI) {
    const ob = obiettivo(stato, io, p.id);
    if (ob <= 0) continue;
    const fatto = segni.filter((s) => s.petalo === p.id).reduce((n, s) => n + s.quantita, 0);
    if (fatto >= ob) continue;
    const resto = ob - fatto;
    mancano.push(p.id === 'terapia' ? `la terapia scritta dal medico` : `${p.nome.toLowerCase()}: ancora ${resto} ${p.unita}`);
  }
  if (mancano.length) parti.push(`Nel tuo fiore mancano ${elenco(mancano)}.`);
  else parti.push('Il tuo fiore oggi è pieno. Brava, bravo!');
  return { testo: parti.join(' '), bottoni: [dici('Ho bevuto un bicchiere d’acqua'), dici('Ho mangiato una mela'), { etichetta: 'Apri il mio fiore', azione: { tipo: 'vai', schermata: 'fiore' } }] };
}

function rispostaTerapia(stato: Stato, io: Id): Risposta {
  const terapie = Object.values(stato.terapie).filter((t) => t.persona === io);
  if (!terapie.length) return { testo: `Non vedo una terapia scritta dal medico per te. ${RIMANDO}`, bottoni: [] };
  const parti = terapie.map((t) => `${t.medico} ha scritto: «${t.testoMedico}» Orari: ${elenco(t.orari.map((o) => `alle ${o}`))}.`);
  return {
    testo: `${parti.join(' ')} ${RIMANDO}`,
    bottoni: [{ etichetta: 'Apri la terapia', azione: { tipo: 'vai', schermata: 'terapia' } }],
  };
}

const SINGOLARE: Record<string, string> = { bicchieri: 'bicchiere', porzioni: 'porzione', minuti: 'minuto', volte: 'volta' };

function rispostaSegno(petalo: PetaloId, quantita: number): Risposta {
  const p = PETALI.find((x) => x.id === petalo)!;
  const cosa = petalo === 'terapia' ? 'una presa della terapia' : `${quantita} ${quantita === 1 ? SINGOLARE[p.unita] ?? p.unita : p.unita} di ${p.nome.toLowerCase()}`;
  return {
    testo: `Vuoi che segni ${cosa} nel tuo fiore?`,
    bottoni: [
      { etichetta: 'Sì', azione: { tipo: 'segna', petalo, quantita }, tono: 'si' },
      { etichetta: 'No', azione: { tipo: 'annulla' }, tono: 'no' },
    ],
  };
}

function rispostaContatto(stato: Stato, io: Id, i: Extract<Intento, { tipo: 'contatto' }>): Risposta {
  const amici = collegati(stato, io);
  const p = trovaPersona(i.parole, amici);
  if (p) {
    return {
      testo: i.modo === 'chiama' ? `Apro la scheda di ${p.nome}: da lì puoi chiamarla con un tocco.` : `Apro la scheda di ${p.nome}: da lì puoi lasciarle un messaggio.`,
      bottoni: [{ etichetta: `Vai da ${p.nome}`, azione: { tipo: 'vai', schermata: 'rete', id: p.id } }],
      naviga: { schermata: 'rete', id: p.id },
    };
  }
  if (!amici.length) return { testo: 'Non hai ancora fili d’oro con altre persone. Apri la tua rete per aggiungerne.', bottoni: [{ etichetta: 'Apri la mia rete', azione: { tipo: 'vai', schermata: 'rete' } }] };
  return {
    testo: `Non ho trovato questo nome tra le persone legate a te. Puoi scegliere tra ${elenco(amici.map((a) => a.nome))}.`,
    bottoni: amici.slice(0, 4).map((a) => ({ etichetta: chi(a), azione: { tipo: 'vai', schermata: 'rete', id: a.id } })),
  };
}

const NOMI_BISOGNO: Record<Bisogno, string> = {
  passeggiata: 'una passeggiata', pranzo: 'un pranzo in compagnia', spesa: 'la spesa insieme', compagnia: 'un po’ di compagnia', ginnastica: 'la ginnastica insieme', orto: 'un pomeriggio nell’orto',
};

/** Consigli da usare: quelli del fiore se disponibili, altrimenti i miei. */
export function sceltaConsiglio(petalo: PetaloId | null, extra: Consiglio[] = [], n = 0): Consiglio {
  const tutti = [...extra, ...CONSIGLI];
  const adatti = petalo ? tutti.filter((c) => c.petalo === petalo) : tutti.filter((c) => c.petalo !== 'terapia');
  return adatti[n % adatti.length];
}

export type Contesto = { stato: Stato; io: Id; ora?: Date; consigliExtra?: Consiglio[]; giro?: number };

export function rispondi(intento: Intento, { stato, io, ora = new Date(), consigliExtra = [], giro = 0 }: Contesto): Risposta {
  switch (intento.tipo) {
    case 'emergenza':
      return {
        testo: intento.crisi
          ? 'Non sei sola, non sei solo. Chiama subito il 112: rispondono sempre. Puoi anche avvisare la tua rete.'
          : 'Chiama subito il 112. Puoi anche avvisare la tua rete.',
        emergenza: { crisi: intento.crisi },
        bottoni: [{ etichetta: 'Chiama il 112', azione: { tipo: 'tel112' }, tono: 'rosso' }, { etichetta: 'Avvisa la mia rete', azione: { tipo: 'avvisaRete' } }],
      };
    case 'farmaci':
      return {
        testo: NO_FARMACI,
        bottoni: collegati(stato, io).filter((p) => p.ruolo !== 'persona').slice(0, 3).map((p) => ({ etichetta: `Chiama ${chi(p)}`, azione: { tipo: 'vai', schermata: 'rete', id: p.id } })),
      };
    case 'oggi':
      return rispostaOggi(stato, io, ora);
    case 'terapia':
      return rispostaTerapia(stato, io);
    case 'apri': {
      const nomi = { fiore: 'il tuo fiore', rete: 'le tue persone', giardino: 'il giardino', quartiere: 'il quartiere', terapia: 'la terapia' } as const;
      return { testo: `Ecco ${nomi[intento.schermata]}.`, bottoni: [], naviga: { schermata: intento.schermata } };
    }
    case 'segno':
      return rispostaSegno(intento.petalo, intento.quantita);
    case 'contatto':
      return rispostaContatto(stato, io, intento);
    case 'compagnia':
      return {
        testo: `Apro il quartiere: lì puoi chiedere ${NOMI_BISOGNO[intento.bisogno]}. I vicini e i volontari vedono la tua richiesta e possono unirsi a te.`,
        bottoni: [{ etichetta: 'Apri il quartiere', azione: { tipo: 'vai', schermata: 'quartiere' } }],
        naviga: { schermata: 'quartiere' },
      };
    case 'consiglio': {
      const c = sceltaConsiglio(intento.petalo, consigliExtra, giro);
      const altri = intento.petalo ? [] : [dici('Dammi un consiglio per l’acqua'), dici('Dammi un consiglio per il movimento'), dici('Dammi un consiglio per la verdura')];
      return { testo: `${c.testo} ${RIMANDO}`, fonte: c.fonte, bottoni: altri };
    }
    case 'aiuto':
      return { testo: 'Posso dirti cosa fare oggi, leggerti cosa ha scritto il medico, segnare nel fiore quello che hai fatto, chiamare chi ti vuole bene e trovare compagnia nel quartiere.', bottoni: SUGGERIMENTI.slice(0, 4).map(dici) };
    case 'nonCapito':
    default:
      return { testo: NON_CAPITO, bottoni: SUGGERIMENTI.slice(0, 4).map(dici) };
  }
}
