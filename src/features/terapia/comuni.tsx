// Pezzi comuni della funzione terapia: chi vedo, stato degli orari di oggi, lettura ad alta voce a karaoke.
// Nessuna logica clinica: si contano solo i «Fatto» dichiarati da chi usa l'app.
import { useEffect, useRef, useState } from 'react';
import { parla, zitto } from '../../core/voce';
import type { Id, Segno, Stato, Terapia } from '../../core/model';
import { oggi } from '../../core/model';

/** Segno di terapia con il riferimento all'orario (campi in più salvati nel documento). */
export type SegnoTerapia = Segno & { terapia?: Id; orario?: string };

/** Io + le persone «attenzionate» collegate a me da un filo. */
export function personeVisibili(stato: Stato, io: Id): Id[] {
  const out: Id[] = [io];
  for (const f of Object.values(stato.fili)) {
    const altro = f.a === io ? f.b : f.b === io ? f.a : null;
    if (altro && stato.persone[altro]?.attenzionata && !out.includes(altro)) out.push(altro);
  }
  return out;
}

export const terapieDi = (stato: Stato, persona: Id): Terapia[] =>
  Object.values(stato.terapie).filter((t) => t.persona === persona).sort((a, b) => (a.orari[0] ?? '').localeCompare(b.orari[0] ?? ''));

export type Presa = { terapia: Terapia; ora: string; segno?: SegnoTerapia };

/**
 * Le prese di oggi di una persona, in ordine di orario. Un «Fatto» segnato per un orario preciso va a
 * quell'orario; i segni di terapia generici (per esempio detti a voce nel fiore) riempiono i primi orari liberi.
 */
export function preseDiOggi(stato: Stato, persona: Id, giorno = oggi()): Presa[] {
  const prese: Presa[] = terapieDi(stato, persona)
    .flatMap((t) => [...t.orari].sort().map((ora) => ({ terapia: t, ora })))
    .sort((a, b) => a.ora.localeCompare(b.ora));
  const segni = (Object.values(stato.segni) as SegnoTerapia[])
    .filter((s) => s.persona === persona && s.petalo === 'terapia' && s.giorno === giorno)
    .sort((a, b) => a.at - b.at);
  const generici: SegnoTerapia[] = [];
  for (const s of segni) {
    const p = s.terapia && s.orario ? prese.find((x) => !x.segno && x.terapia.id === s.terapia && x.ora === s.orario) : undefined;
    if (p) p.segno = s;
    else if (!s.terapia) for (let i = 0; i < s.quantita; i++) generici.push(s);
  }
  for (const s of generici) {
    const p = prese.find((x) => !x.segno);
    if (p) p.segno = s;
  }
  return prese;
}

const minuti = (hhmm: string) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };

/** La prossima presa da segnare: la prima non fatta che non è passata da più di 3 ore, altrimenti la prima non fatta. */
export function prossimaPresa(prese: Presa[], adesso = new Date()): Presa | undefined {
  const ora = adesso.getHours() * 60 + adesso.getMinutes();
  const libere = prese.filter((p) => !p.segno);
  return libere.find((p) => minuti(p.ora) >= ora - 180) ?? libere[0];
}

export const momento = (hhmm: string) => {
  const m = minuti(hhmm);
  if (m < 12 * 60) return 'mattina';
  if (m < 15 * 60) return 'pranzo';
  if (m < 18 * 60) return 'pomeriggio';
  return 'sera';
};

export const oraDi = (at: number) => new Date(at).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });

/** Legge un testo con la voce sintetica e dà la posizione per i sottotitoli a karaoke. */
export function useLettore() {
  const [attivo, setAttivo] = useState(false);
  const [pos, setPos] = useState(0);
  const vivo = useRef(true);
  useEffect(() => () => { vivo.current = false; zitto(); }, []);
  const leggi = (testo: string) => {
    setPos(0);
    setAttivo(true);
    parla(testo, {
      onParola: (i) => vivo.current && setPos(i),
      onFine: () => { if (vivo.current) { setAttivo(false); setPos(0); } },
    });
  };
  const ferma = () => { zitto(); setAttivo(false); setPos(0); };
  return { attivo, pos, leggi, ferma };
}

/** Testo con la parte già letta in pieno e il resto attenuato (karaoke). */
export function Karaoke({ testo, pos, attivo, tenue = 'opacity-40' }: { testo: string; pos: number; attivo: boolean; tenue?: string }) {
  if (!attivo) return <>{testo}</>;
  const p = Math.max(0, Math.min(testo.length, pos));
  return (
    <>
      <span>{testo.slice(0, p)}</span>
      <span className={`${tenue} transition-opacity`}>{testo.slice(p)}</span>
    </>
  );
}

export function IconaAltoparlante({ size = 26, attivo = false }: { size?: number; attivo?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {attivo ? <path d="M6 6h4v12H6zM14 6h4v12h-4z" /> : <><path d="M4 9v6h4l5 4V5L8 9H4Z" /><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12" /></>}
    </svg>
  );
}

export function IconaSpunta({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </svg>
  );
}
