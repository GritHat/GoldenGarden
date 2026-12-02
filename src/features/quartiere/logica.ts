// Regole del quartiere: richieste, abbinamenti, incontri e fili. Tutto passa da `invia` (stato condiviso).
import { invia, statoCorrente } from '../../core/rete';
import type { Avviso, Bisogno, Filo, Id, Incontro, Richiesta, Stato } from '../../core/model';
import { BISOGNI, RICHIESTE_DEMO } from '../../data/quartiere-luoghi';

/** Campi in più che il quartiere salva sui documenti comuni (ammessi dalle azioni generiche). */
export type RichiestaQ = Richiesta & { coppia?: Id };
export type IncontroQ = Incontro & { quando?: string; richieste?: Id[]; visto?: boolean; vistoAt?: number; annullato?: boolean; da?: Id };

export const EXTRA_RETE = 'quartiere-rete'; // chi ha aggiunto chi alla propria rete: id `${io}>${altro}`
export const EXTRA_CHIUSI = 'quartiere-momenti'; // momenti "stabile" già visti: id `${io}>${altro}`

export const chiaveCoppia = (a: Id, b: Id) => [a, b].sort().join('~');
const nome = (s: Stato, id: Id) => s.persone[id]?.nome ?? 'Un vicino';

export function filoQuartiere(s: Stato, a: Id, b: Id): Filo | undefined {
  return Object.values(s.fili).find((f) => f.origine === 'quartiere' && ((f.a === a && f.b === b) || (f.a === b && f.b === a)));
}
export function filoPersonale(s: Stato, a: Id, b: Id): Filo | undefined {
  return Object.values(s.fili).find((f) => f.origine !== 'quartiere' && ((f.a === a && f.b === b) || (f.a === b && f.b === a)));
}
export function incontriCoppia(s: Stato, a: Id, b: Id): IncontroQ[] {
  return (Object.values(s.incontri) as IncontroQ[]).filter((i) => i.persone.includes(a) && i.persone.includes(b));
}
export const incontriVisti = (s: Stato, a: Id, b: Id) => incontriCoppia(s, a, b).filter((i) => i.visto).length;
/** Connessione stabile: almeno 2 incontri confermati da entrambi, oppure filo di quartiere con forza ≥ 0.6. */
export function stabile(s: Stato, a: Id, b: Id) {
  return incontriVisti(s, a, b) >= 2 || (filoQuartiere(s, a, b)?.forza ?? 0) >= 0.6;
}

function avvisa(per: Id, su: Id, titolo: string, testo: string) {
  const av: Avviso = { id: `av-q-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`, per, su, tipo: 'quartiere', titolo, testo, at: Date.now() };
  invia({ t: 'metti', c: 'avvisi', doc: av });
}

/** Crea le richieste di partenza della demo, solo se non ci sono già. */
export function seminaDemo() {
  const s = statoCorrente();
  for (const r of RICHIESTE_DEMO) {
    if (s.richieste[r.id] || !s.persone[r.persona]) continue;
    const doc: RichiestaQ = { ...r, at: Date.now() - 3600_000, stato: 'aperta' };
    invia({ t: 'metti', c: 'richieste', doc });
  }
}

export type EsitoTocco = { abbinata: false } | { abbinata: true; altro: Id; quando: string };

/** Un tocco: «Cerco compagnia per…». L'abbinamento parte subito. */
export function cercaCompagnia(io: Id, bisogno: Bisogno, quando: string): EsitoTocco {
  const s = statoCorrente();
  const aperte = (Object.values(s.richieste) as RichiestaQ[])
    .filter((r) => r.stato === 'aperta' && r.bisogno === bisogno && r.persona !== io)
    .sort((a, b) => Number(b.quando === quando) - Number(a.quando === quando) || a.at - b.at);
  // se ho già una richiesta aperta uguale, non la duplico
  const mia = (Object.values(s.richieste) as RichiestaQ[]).find((r) => r.persona === io && r.bisogno === bisogno && r.stato === 'aperta');
  const id = mia?.id ?? `rq-${io}-${bisogno}-${Date.now().toString(36)}`;
  const altra = aperte[0];
  if (!altra) {
    const doc: RichiestaQ = { id, persona: io, bisogno, quando, at: Date.now(), stato: 'aperta' };
    invia({ t: 'metti', c: 'richieste', doc });
    return { abbinata: false };
  }
  const q = altra.quando || quando;
  const doc: RichiestaQ = { id, persona: io, bisogno, quando: q, at: Date.now(), stato: 'abbinata', con: [altra.persona], coppia: altra.id };
  invia({ t: 'metti', c: 'richieste', doc });
  invia({ t: 'aggiorna', c: 'richieste', id: altra.id, patch: { stato: 'abbinata', con: [io], coppia: id } });
  avvisa(altra.persona, io, 'Qualcuno cerca compagnia', `${nome(s, io)} cerca compagnia ${BISOGNI[bisogno].per} ${q}: ci sei?`);
  return { abbinata: true, altro: altra.persona, quando: q };
}

/** Ritira la propria richiesta aperta. */
export function ritira(r: RichiestaQ) {
  invia({ t: 'aggiorna', c: 'richieste', id: r.id, patch: { stato: 'chiusa' } });
}

export const idIncontro = (r: RichiestaQ) => `inc-${[r.id, r.coppia ?? ''].sort().join('~')}`;

/** «Ci sono!» su un abbinamento (richiesta) o su un invito (incontro). */
export function ciSono(io: Id, da: { richiesta?: RichiestaQ; incontro?: IncontroQ }) {
  const s = statoCorrente();
  if (da.incontro) {
    const inc = s.incontri[da.incontro.id] as IncontroQ | undefined;
    if (!inc || inc.confermato.includes(io)) return;
    invia({ t: 'aggiorna', c: 'incontri', id: inc.id, patch: { confermato: [...inc.confermato, io] } });
    const altro = inc.persone.find((p) => p !== io)!;
    avvisa(altro, io, `${nome(s, io)} ha detto: ci sono!`, `${nome(s, io)} ci sarà ${BISOGNI[inc.bisogno].invito} ${inc.quando ?? ''}.`.replace(' .', '.'));
    return;
  }
  const r = da.richiesta;
  if (!r || !r.con?.[0]) return;
  const altro = r.con[0];
  const id = idIncontro(r);
  const inc = s.incontri[id] as IncontroQ | undefined;
  if (inc) {
    if (!inc.confermato.includes(io)) invia({ t: 'aggiorna', c: 'incontri', id, patch: { confermato: [...inc.confermato, io] } });
  } else {
    const doc: IncontroQ = { id, persone: [io, altro], bisogno: r.bisogno, at: Date.now(), confermato: [io], quando: r.quando, richieste: [r.id, r.coppia ?? ''], da: io };
    invia({ t: 'metti', c: 'incontri', doc });
  }
  avvisa(altro, io, `${nome(s, io)} ha detto: ci sono!`, `${nome(s, io)} ci sarà ${BISOGNI[r.bisogno].invito} ${r.quando}.`);
}

/** «Non posso»: la richiesta dell'altro torna aperta nel quartiere. */
export function nonPosso(io: Id, da: { richiesta?: RichiestaQ; incontro?: IncontroQ }) {
  const s = statoCorrente();
  const r = da.richiesta;
  const inc = da.incontro ?? (r ? (s.incontri[idIncontro(r)] as IncontroQ | undefined) : undefined);
  const altro = inc?.persone.find((p) => p !== io) ?? r?.con?.[0];
  if (inc) invia({ t: 'aggiorna', c: 'incontri', id: inc.id, patch: { annullato: true } });
  const mie = r ? [r] : (Object.values(s.richieste) as RichiestaQ[]).filter((x) => inc?.richieste?.includes(x.id) && x.persona === io);
  for (const m of mie) {
    invia({ t: 'aggiorna', c: 'richieste', id: m.id, patch: { stato: 'chiusa' } });
    if (m.coppia && s.richieste[m.coppia]?.stato === 'abbinata') invia({ t: 'aggiorna', c: 'richieste', id: m.coppia, patch: { stato: 'aperta', con: [], coppia: '' } });
  }
  if (altro) avvisa(altro, io, `${nome(s, io)} questa volta non può`, `Nessun problema: la tua richiesta resta nel quartiere. Appena qualcun altro cerca la stessa cosa, vi colleghiamo.`);
}

/** «Ci siamo visti ✓»: il filo di quartiere tra i due nasce o si rafforza. */
export function ciSiamoVisti(io: Id, inc: IncontroQ) {
  const s = statoCorrente();
  const altro = inc.persone.find((p) => p !== io)!;
  invia({ t: 'aggiorna', c: 'incontri', id: inc.id, patch: { visto: true, vistoAt: Date.now(), confermato: Array.from(new Set([...inc.confermato, ...inc.persone])) } });
  for (const rid of inc.richieste ?? []) if (rid && s.richieste[rid]) invia({ t: 'aggiorna', c: 'richieste', id: rid, patch: { stato: 'chiusa' } });
  rafforza(io, altro, 0.32);
  avvisa(altro, io, 'Il vostro filo è più forte', `${nome(s, io)} ha segnato che vi siete visti ${BISOGNI[inc.bisogno].invito}. Il filo d’oro tra voi si è rafforzato.`);
}

function rafforza(a: Id, b: Id, quanto: number) {
  const s = statoCorrente();
  const f = filoQuartiere(s, a, b);
  if (f) invia({ t: 'aggiorna', c: 'fili', id: f.id, patch: { forza: Math.min(1, +(f.forza + quanto).toFixed(2)) } });
  else {
    const [x, y] = [a, b].sort();
    const doc: Filo = { id: `fq-${x}-${y}`, a: x, b: y, forza: Math.min(1, quanto), creato: Date.now(), origine: 'quartiere' };
    invia({ t: 'metti', c: 'fili', doc });
  }
}

/** «Ci rivediamo?»: nuovo invito per la stessa attività. */
export function rivediamoci(io: Id, altro: Id, bisogno: Bisogno, quando: string) {
  const s = statoCorrente();
  const doc: IncontroQ = { id: `inc-${chiaveCoppia(io, altro)}-${Date.now().toString(36)}`, persone: [io, altro], bisogno, at: Date.now(), confermato: [io], quando, da: io };
  invia({ t: 'metti', c: 'incontri', doc });
  avvisa(altro, io, `${nome(s, io)} vuole rivederti`, `${nome(s, io)} ti invita di nuovo ${BISOGNI[bisogno].invito} ${quando}: ci sei?`);
}

/** Solo demo: «Avanti veloce: si sono visti» — gli incontri aperti diventano visti, fino ad averne 2. */
export function avantiVeloce(io: Id, altro: Id, bisogno: Bisogno, quando: string) {
  const s = statoCorrente();
  const aperti = incontriCoppia(s, io, altro).filter((i) => !i.visto && !i.annullato);
  for (const i of aperti) {
    invia({ t: 'aggiorna', c: 'incontri', id: i.id, patch: { visto: true, vistoAt: Date.now(), confermato: [...i.persone] } });
    for (const rid of i.richieste ?? []) if (rid && s.richieste[rid]) invia({ t: 'aggiorna', c: 'richieste', id: rid, patch: { stato: 'chiusa' } });
  }
  for (const r of Object.values(s.richieste) as RichiestaQ[]) {
    if (r.stato === 'abbinata' && ((r.persona === io && r.con?.includes(altro)) || (r.persona === altro && r.con?.includes(io)))) invia({ t: 'aggiorna', c: 'richieste', id: r.id, patch: { stato: 'chiusa' } });
  }
  let visti = incontriVisti(s, io, altro) + aperti.length;
  const nuovi = Math.max(0, 2 - visti);
  for (let k = 0; k < nuovi; k++, visti++) {
    const doc: IncontroQ = { id: `inc-${chiaveCoppia(io, altro)}-veloce-${k}-${Date.now().toString(36)}`, persone: [io, altro], bisogno, at: Date.now(), confermato: [io, altro], quando, visto: true, vistoAt: Date.now(), da: io };
    invia({ t: 'metti', c: 'incontri', doc });
  }
  const f = filoQuartiere(s, io, altro);
  const forza = Math.min(1, Math.max(0.72, (f?.forza ?? 0) + 0.32 * (aperti.length + nuovi)));
  if (f) invia({ t: 'aggiorna', c: 'fili', id: f.id, patch: { forza } });
  else {
    const [x, y] = [io, altro].sort();
    invia({ t: 'metti', c: 'fili', doc: { id: `fq-${x}-${y}`, a: x, b: y, forza, creato: Date.now(), origine: 'quartiere' } });
  }
}

/** «Aggiungi alla mia rete»: nasce il filo personale (come quelli di famiglia e amici). */
export function aggiungiAllaRete(io: Id, altro: Id) {
  const s = statoCorrente();
  invia({ t: 'mettiExtra', c: EXTRA_RETE, doc: { id: `${io}>${altro}`, da: io, a: altro, at: Date.now() } });
  if (!filoPersonale(s, io, altro)) {
    const [x, y] = [io, altro].sort();
    const doc: Filo = { id: `f-${x}-${y}`, a: x, b: y, forza: Math.max(0.6, filoQuartiere(s, io, altro)?.forza ?? 0.6), creato: Date.now(), origine: 'famiglia' };
    invia({ t: 'metti', c: 'fili', doc });
  }
  avvisa(altro, io, `${nome(s, io)} ti ha aggiunto alla sua rete`, `Ora ${nome(s, io)} fa parte della tua rete, e tu della sua. Non siete soli.`);
}

export function chiudiMomento(io: Id, altro: Id) {
  invia({ t: 'mettiExtra', c: EXTRA_CHIUSI, doc: { id: `${io}>${altro}`, at: Date.now() } });
}

/** Solo demo: ricomincia il quartiere (richieste, incontri, fili nati qui) senza toccare il resto. */
export function ricominciaDemo() {
  const s = statoCorrente();
  for (const id of Object.keys(s.richieste)) invia({ t: 'togli', c: 'richieste', id });
  for (const id of Object.keys(s.incontri)) invia({ t: 'togli', c: 'incontri', id });
  for (const f of Object.values(s.fili)) if (f.id.startsWith('fq-') || (f.creato > 0 && s.extra[EXTRA_RETE] && Object.values(s.extra[EXTRA_RETE]).some((d) => { const x = d as { da: Id; a: Id }; return chiaveCoppia(x.da, x.a) === chiaveCoppia(f.a, f.b); }))) invia({ t: 'togli', c: 'fili', id: f.id });
  for (const a of Object.values(s.avvisi)) if (a.tipo === 'quartiere') invia({ t: 'togli', c: 'avvisi', id: a.id });
  for (const c of [EXTRA_RETE, EXTRA_CHIUSI]) for (const id of Object.keys(s.extra[c] ?? {})) invia({ t: 'togliExtra', c, id });
  setTimeout(seminaDemo, 300);
}
