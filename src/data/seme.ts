// Dati di partenza della demo: persone, luoghi e terapie INVENTATI. Nessun dato reale.
import type { Collezioni, Filo, Incontro, Persona, PetaloId, Promemoria, Segno, Terapia } from '../core/model';
import { oggi } from '../core/model';

const P = (p: Persona) => [p.id, p] as const;
const F = (a: string, b: string, forza: number, origine: Filo['origine'] = 'famiglia'): readonly [string, Filo] => [`f-${a}-${b}`, { id: `f-${a}-${b}`, a, b, forza, creato: 0, origine }];

// Gesti di esempio per far vedere il giardino: alcuni fiori pieni, altri a metà, uno ancora chiuso.
// Valori di oggi (in unità del petalo); i giorni precedenti ripetono una parte, così i gambi sono già cresciuti.
const PIENO = { fruttaVerdura: 5, acqua: 8, cerealiLegumi: 3, movimento: 30 } as const;
const GESTI: Record<string, Partial<Record<PetaloId, number>>> = {
  // completi (oltre un terzo del network): 4 petali, oppure 5 con la terapia fatta
  anna: { ...PIENO },
  sara: { ...PIENO },
  marco: { ...PIENO },
  leo: { ...PIENO },
  carla: { ...PIENO },
  ioana: { ...PIENO, terapia: 1 },
  dario: { ...PIENO, terapia: 1 },
  // a metà
  franco: { fruttaVerdura: 3, acqua: 5, terapia: 1 },
  rosa: { acqua: 8, movimento: 20, terapia: 1 },
  giulia: { movimento: 30, acqua: 4 },
  nino: { fruttaVerdura: 4, movimento: 10 },
  lucia: { acqua: 4, terapia: 1, movimento: 10 },
  // appena iniziati
  teresa: { fruttaVerdura: 2 },
  elena: { acqua: 3, fruttaVerdura: 1 },
  paolo: { acqua: 2 },
};
const CHI_AIUTA: Record<string, string> = { franco: 'anna', lucia: 'marco', teresa: 'rosa' };

function gestiDiEsempio(): Record<string, Segno> {
  const out: Record<string, Segno> = {};
  const adesso = Date.now();
  for (let giorniFa = 0; giorniFa < 6; giorniFa++) {
    const d = new Date(adesso - giorniFa * 86_400_000);
    const quota = giorniFa === 0 ? 1 : 0.5 + ((giorniFa * 37) % 5) / 10; // i giorni passati un po' meno pieni
    for (const [persona, petali] of Object.entries(GESTI)) {
      for (const [petalo, q] of Object.entries(petali) as [PetaloId, number][]) {
        const quantita = giorniFa === 0 ? q : Math.max(petalo === 'movimento' ? 10 : 1, Math.round(q * quota / (petalo === 'movimento' ? 10 : 1)) * (petalo === 'movimento' ? 10 : 1));
        const id = `es-${persona}-${petalo}-${giorniFa}`;
        out[id] = { id, persona, petalo, quantita, giorno: oggi(d), at: d.getTime() - 3_600_000, da: CHI_AIUTA[persona] ?? persona };
      }
    }
  }
  return out;
}

export function semeIniziale(): Partial<Collezioni> {
  const persone = Object.fromEntries([
    P({ id: 'franco', nome: 'Franco', ruolo: 'persona', attenzionata: true, eta: 79, descrizione: 'vive da solo, ama l’orto', colore: '#F5B942', casa: { x: 4, y: 3 }, semplice: true }),
    P({ id: 'anna', nome: 'Anna', ruolo: 'familiare', eta: 52, descrizione: 'la figlia', colore: '#E76F51', casa: { x: 9, y: 1 } }),
    P({ id: 'leo', nome: 'Leo', ruolo: 'familiare', eta: 16, descrizione: 'il nipote', colore: '#4FB3E8', casa: { x: 9, y: 2 } }),
    P({ id: 'rosa', nome: 'Rosa', ruolo: 'vicino', eta: 63, descrizione: 'vicina, stesso pianerottolo', colore: '#D46A9A', casa: { x: 5, y: 3 } }),
    P({ id: 'ioana', nome: 'Ioana', ruolo: 'amico', eta: 45, descrizione: 'assistente familiare', colore: '#9B7BE0', casa: { x: 2, y: 5 } }),
    P({ id: 'lucia', nome: 'Lucia', ruolo: 'persona', attenzionata: true, eta: 84, descrizione: 'vive sola, ama camminare', colore: '#FFD36E', casa: { x: 7, y: 6 }, semplice: true }),
    P({ id: 'giovanni', nome: 'Giovanni', ruolo: 'persona', attenzionata: true, eta: 88, descrizione: 'vive solo, terzo piano', colore: '#C9A86A', casa: { x: 1, y: 2 }, semplice: true }),
    P({ id: 'marco', nome: 'Marco', ruolo: 'volontario', eta: 17, descrizione: 'volontario di quartiere', colore: '#5BC27A', casa: { x: 6, y: 1 } }),
    // la rete allargata: amici, parenti e colleghi (senza casa nel quartiere)
    P({ id: 'giulia', nome: 'Giulia', ruolo: 'amico', eta: 16, descrizione: 'amica di Leo', colore: '#7FC8F8' }),
    P({ id: 'dario', nome: 'Dario', ruolo: 'amico', eta: 38, descrizione: 'allenatore di Leo', colore: '#6BCB77' }),
    P({ id: 'carla', nome: 'Carla', ruolo: 'familiare', eta: 49, descrizione: 'sorella di Anna', colore: '#FF8FA3' }),
    P({ id: 'paolo', nome: 'Paolo', ruolo: 'amico', eta: 55, descrizione: 'collega di Anna', colore: '#A0C4FF' }),
    P({ id: 'nino', nome: 'Nino', ruolo: 'familiare', eta: 30, descrizione: 'nipote di Rosa', colore: '#FFC6FF' }),
    P({ id: 'sara', nome: 'Sara', ruolo: 'volontario', eta: 27, descrizione: 'volontaria della parrocchia', colore: '#CDB4DB' }),
    P({ id: 'elena', nome: 'Elena', ruolo: 'amico', eta: 70, descrizione: 'amica di Teresa', colore: '#FFD6A5' }),
    P({ id: 'teresa', nome: 'Teresa', ruolo: 'vicino', eta: 67, descrizione: 'vive sola, va al mercato', colore: '#F08A5D', casa: { x: 3, y: 7 } }),
  ]);
  const fili = Object.fromEntries([
    F('franco', 'anna', 1), F('franco', 'leo', 0.9), F('franco', 'rosa', 0.6, 'quartiere'), F('franco', 'ioana', 0.8),
    F('anna', 'leo', 1), F('lucia', 'marco', 0.4, 'quartiere'), F('teresa', 'rosa', 0.3, 'quartiere'),
    F('leo', 'giulia', 0.7, 'quartiere'), F('leo', 'dario', 0.5), F('leo', 'marco', 0.5, 'quartiere'), F('anna', 'carla', 0.9), F('anna', 'paolo', 0.4),
    F('rosa', 'nino', 0.8), F('ioana', 'sara', 0.5), F('teresa', 'elena', 0.6),
  ]);
  const terapie: Record<string, Terapia> = {
    't-franco': {
      id: 't-franco', persona: 'franco', medico: 'Dott.ssa Bianchi, medico di famiglia (nome inventato)',
      testoMedico: 'Una compressa al mattino dopo colazione e una la sera dopo cena. Non saltare i pasti. Per qualsiasi dubbio chiamami in ambulatorio.',
      principioAttivo: 'metformina', orari: ['08:30', '20:30'], dal: '2026-10-01',
    },
    't-lucia': {
      id: 't-lucia', persona: 'lucia', medico: 'Dott. Rinaldi, medico di famiglia (nome inventato)',
      testoMedico: 'Una compressa ogni mattina alla stessa ora. Misura la pressione come ti ho mostrato e porta il quaderno alla prossima visita.',
      principioAttivo: 'ramipril', orari: ['09:00'], dal: '2026-09-15',
    },
  };
  // terapie generiche (testo inventato, senza nomi di farmaci): danno il quinto petalo a chi le segue
  const generica = (persona: string, ora: string): Terapia => ({
    id: `t-${persona}`, persona, medico: 'Medico di famiglia (nome inventato)', orari: [ora],
    testoMedico: 'Una compressa al giorno, come indicato nel piano terapeutico. Per ogni dubbio chiedi a me o al farmacista.',
  });
  for (const [persona, ora] of [['rosa', '08:00'], ['ioana', '09:00'], ['dario', '07:30'], ['teresa', '08:30'], ['elena', '10:00']] as const) terapie[`t-${persona}`] = generica(persona, ora);

  const promemoria: Record<string, Promemoria> = {
    'p-leo-franco': {
      id: 'p-leo-franco', da: 'leo', per: 'franco', tipo: 'chiamata-programmata', titolo: 'Buongiorno nonno!',
      testo: 'Buongiorno nonno! È l’ora della compressa del mattino, come ha scritto la dottoressa. Dopo, un bel bicchiere d’acqua. Ti voglio bene!',
      ora: '08:30', ricorrenza: { tipo: 'ogni-giorno' }, petalo: 'terapia', attivo: true, creato: 0,
    },
    'p-anna-franco': {
      id: 'p-anna-franco', da: 'anna', per: 'franco', tipo: 'promemoria', titolo: 'Verdura a pranzo',
      testo: 'Papà, a pranzo ci sono gli spinaci che ti ho lasciato in frigo.', ora: '12:30', ricorrenza: { tipo: 'ogni-giorno' }, petalo: 'fruttaVerdura', attivo: true, creato: 0,
    },
  };
  // Quartiere: Franco e Giovanni si sono visti una volta all'orto condiviso. Il filo è a metà strada:
  // un altro incontro e diventa stabile (entrano l'uno nella rete dell'altro).
  fili['fq-franco-giovanni'] = { id: 'fq-franco-giovanni', a: 'franco', b: 'giovanni', forza: 0.3, creato: 1, origine: 'quartiere' };
  const incontri: Record<string, Incontro> = {
    'inc-franco~giovanni-seme': Object.assign(
      { id: 'inc-franco~giovanni-seme', persone: ['franco', 'giovanni'], bisogno: 'orto' as const, at: Date.now() - 2 * 86_400_000, confermato: ['franco', 'giovanni'] },
      { quando: 'sabato mattina', visto: true, vistoAt: Date.now() - 2 * 86_400_000 },
    ),
  };
  return { persone, fili, terapie, promemoria, incontri, segni: gestiDiEsempio() };
}
