// Logica del fiore e del giardino: chi è collegato a chi, gesti del giorno, media della settimana,
// controllo dei petali grigi. Conta SOLO gesti dichiarati: nessuna valutazione della salute.
import type { Avviso, Id, PetaloId, Persona, Segno, Stato } from '../../core/model';
import { nuovoId, oggi } from '../../core/model';
import { PETALI, obiettivo, petalo, pienezza } from '../../core/petali';
import { consigliPer, type Consiglio, type Riferimento } from '../../data/fiore-consigli';

/** Orari di controllo dei petali grigi (HH:MM). */
export const ORARI_CONTROLLO = ['15:00', '19:30'];

export const giornoFa = (n: number, da = new Date()) => {
  const d = new Date(da);
  d.setDate(d.getDate() - n);
  return oggi(d);
};

/** Persone collegate direttamente da un filo. */
export function collegati(stato: Stato, id: Id): Id[] {
  const out = new Set<Id>();
  for (const f of Object.values(stato.fili)) {
    if (f.a === id) out.add(f.b);
    else if (f.b === id) out.add(f.a);
  }
  out.delete(id);
  return [...out].filter((p) => stato.persone[p]);
}

/** Tutto il network raggiungibile tramite fili, me compreso (visita in ampiezza). */
export function network(stato: Stato, id: Id): Id[] {
  const visti = new Set<Id>([id]);
  const coda = [id];
  while (coda.length) {
    const c = coda.shift()!;
    for (const n of collegati(stato, c)) if (!visti.has(n)) { visti.add(n); coda.push(n); }
  }
  return [...visti].filter((p) => stato.persone[p]);
}

/** Di chi posso curare il fiore: il mio e quello delle persone attenzionate collegate a me. */
export function fioriCurabili(stato: Stato, io: Id): Id[] {
  return [io, ...collegati(stato, io).filter((p) => stato.persone[p]?.attenzionata)];
}

/** Petali pertinenti (la terapia solo se il medico ha indicato degli orari). */
export function petaliDi(stato: Stato, persona: Id) {
  return PETALI.filter((p) => obiettivo(stato, persona, p.id) > 0);
}

/** 0..1: media dei petali pertinenti in un giorno. */
export function fioritura(stato: Stato, persona: Id, giorno = oggi()): number {
  const v = Object.values(pienezza(stato, persona, giorno)).filter((x) => x >= 0);
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0;
}

/** Media degli ultimi 7 giorni (oggi compreso). */
export function mediaSettimana(stato: Stato, persona: Id): number {
  let t = 0;
  for (let i = 0; i < 7; i++) t += fioritura(stato, persona, giornoFa(i));
  return t / 7;
}

/** Ultimi 7 giorni, dal più vecchio a oggi. */
export function striscia(stato: Stato, persona: Id) {
  return Array.from({ length: 7 }, (_, k) => {
    const giorno = giornoFa(6 - k);
    return { giorno, pien: pienezza(stato, persona, giorno), fior: fioritura(stato, persona, giorno) };
  });
}

/** Chi ha segnato oggi per questa persona, con quanti gesti. */
export function aiutantiOggi(stato: Stato, persona: Id) {
  const conta = new Map<Id, number>();
  for (const s of Object.values(stato.segni)) if (s.persona === persona && s.giorno === oggi()) conta.set(s.da, (conta.get(s.da) ?? 0) + 1);
  return [...conta.entries()].map(([id, n]) => ({ persona: stato.persone[id], n })).filter((x) => x.persona).sort((a, b) => b.n - a.n) as { persona: Persona; n: number }[];
}

export function gestiOggi(stato: Stato, persone: Id[]) {
  const set = new Set(persone);
  return Object.values(stato.segni).filter((s) => s.giorno === oggi() && set.has(s.persona)).length;
}

export function nuovoSegno(persona: Id, p: PetaloId, da: Id, quantita = petalo(p).passo): Segno {
  return { id: nuovoId('s-'), persona, petalo: p, quantita, giorno: oggi(), at: Date.now(), da };
}

// ---- Parole ----
/** Pronomi semplici dal nome (euristica per la demo: nomi in -a al femminile). */
export function riferimento(p: Persona): Riferimento {
  const f = /a$/i.test(p.nome.trim()) && !/^(andrea|luca|nicola|mattia|elia|tobia|enea)$/i.test(p.nome.trim());
  return { nome: p.nome, gli: f ? 'le' : 'gli', lo: f ? 'la' : 'lo' };
}
export const luiLei = (p: Persona) => (riferimento(p).lo === 'la' ? 'lei' : 'lui');

/** "1 porzione di frutta e verdura", "10 minuti di movimento", "2 bicchieri d'acqua". */
export function descriviGesto(p: PetaloId, q: number): string {
  switch (p) {
    case 'fruttaVerdura': return `${q} ${q === 1 ? 'porzione' : 'porzioni'} di frutta e verdura`;
    case 'acqua': return `${q} ${q === 1 ? 'bicchiere' : 'bicchieri'} d’acqua`;
    case 'cerealiLegumi': return `${q} ${q === 1 ? 'porzione' : 'porzioni'} di cereali e legumi`;
    case 'movimento': return `${q} minuti di movimento`;
    case 'terapia': return 'la terapia, come scritto dal medico';
  }
}

export function frasePetalo(p: PetaloId): string {
  return { fruttaVerdura: 'della frutta e verdura', acqua: 'dell’acqua', cerealiLegumi: 'dei cereali e legumi', movimento: 'del movimento', terapia: 'della terapia' }[p];
}

export function nonAncora(p: PetaloId): string {
  return { fruttaVerdura: 'non ha ancora segnato frutta e verdura', acqua: 'non ha ancora segnato l’acqua', cerealiLegumi: 'non ha ancora segnato cereali e legumi', movimento: 'non ha ancora segnato movimento', terapia: 'non ha ancora segnato la terapia' }[p];
}

// ---- Petali grigi ----
const hash = (s: string) => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); };
export function scegliConsiglio(p: PetaloId, chiave: string): Consiglio {
  const lista = consigliPer(p);
  return lista[hash(chiave) % lista.length];
}

export const idGrigio = (persona: Id, p: PetaloId, giorno: string, per: Id) => `grigio-${persona}-${p}-${giorno}-${per}`;

/** Avvisi da creare ora: per ogni persona attenzionata e petalo pertinente ancora a 0. Esclude quelli già presenti. */
export function avvisiPetaliGrigi(stato: Stato, giorno = oggi()): Avviso[] {
  const out: Avviso[] = [];
  for (const persona of Object.values(stato.persone)) {
    if (!persona.attenzionata) continue;
    const pien = pienezza(stato, persona.id, giorno);
    const destinatari = [persona.id, ...collegati(stato, persona.id)];
    const r = riferimento(persona);
    for (const p of PETALI) {
      if (pien[p.id] !== 0) continue; // -1 non pertinente, >0 già segnato
      const c = scegliConsiglio(p.id, `${persona.id}-${giorno}`);
      for (const per of destinatari) {
        const id = idGrigio(persona.id, p.id, giorno, per);
        if (stato.avvisi[id]) continue;
        const sua = per === persona.id;
        out.push({
          id, per, su: persona.id, tipo: 'petalo-grigio',
          titolo: sua ? `Il petalo ${frasePetalo(p.id)} è ancora chiuso` : `Il petalo ${frasePetalo(p.id)} di ${persona.nome} è ancora grigio`,
          testo: sua ? c.perSe : `${persona.nome} oggi ${nonAncora(p.id)}. ${c.perAltri(r)}`,
          fonte: { nome: `${c.fonte.nome}: «${c.citazione}»`, url: c.fonte.url },
          at: Date.now(),
        });
      }
    }
  }
  return out;
}
