// Funzioni pure della rete: chi è collegato a chi, quando scatta un promemoria, testi in italiano.
import type { Filo, Id, Persona, Promemoria, Ricorrenza, Stato } from '../../core/model';
import { oggi } from '../../core/model';

export const GIORNI_BREVI = ['Dom', 'Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab'];
export const GIORNI = ['domenica', 'lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato'];

export const demoAttiva = () => {
  try { return new URLSearchParams(location.search).get('demo') === '1'; } catch { return false; }
};

/** Persone legate a `io` da un filo, con il filo. */
export function collegati(stato: Stato, io: Id): { persona: Persona; filo: Filo }[] {
  const out: { persona: Persona; filo: Filo }[] = [];
  for (const f of Object.values(stato.fili)) {
    const altro = f.a === io ? f.b : f.b === io ? f.a : null;
    if (!altro || altro === io) continue;
    const p = stato.persone[altro];
    if (p && !out.some((o) => o.persona.id === p.id)) out.push({ persona: p, filo: f });
  }
  return out.sort((x, y) => y.filo.forza - x.filo.forza);
}

export const iniziale = (nome: string) => (nome.trim()[0] ?? '?').toUpperCase();

/** Il promemoria vale per questa data? */
export function valeIl(r: Ricorrenza, d: Date): boolean {
  if (r.tipo === 'ogni-giorno') return true;
  if (r.tipo === 'giorni') return r.giorni.includes(d.getDay());
  return r.data === oggi(d);
}

const minuti = (hhmm: string) => { const [h, m] = hhmm.split(':').map(Number); return (h || 0) * 60 + (m || 0); };

/** Deve scattare adesso? Ora di oggi passata da meno di `finestra` minuti e non ancora scattato oggi. */
export function daFarScattare(p: Promemoria, adesso = new Date(), finestra = 10): boolean {
  if (!p.attivo || !valeIl(p.ricorrenza, adesso)) return false;
  if (p.scattato?.[oggi(adesso)]) return false;
  const diff = adesso.getHours() * 60 + adesso.getMinutes() - minuti(p.ora);
  return diff >= 0 && diff < finestra;
}

export function descriviRicorrenza(r: Ricorrenza): string {
  if (r.tipo === 'ogni-giorno') return 'ogni giorno';
  if (r.tipo === 'giorni') {
    if (r.giorni.length === 0) return 'nessun giorno';
    if (r.giorni.length === 7) return 'ogni giorno';
    return 'ogni ' + [...r.giorni].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map((g) => GIORNI[g]).join(', ');
  }
  return r.data === oggi() ? 'solo oggi' : `solo il ${r.data.split('-').reverse().join('/')}`;
}

export function quando(at: number): string {
  const d = new Date(at);
  const ora = d.toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' });
  if (oggi(d) === oggi()) return `oggi alle ${ora}`;
  const ieri = new Date(); ieri.setDate(ieri.getDate() - 1);
  if (oggi(d) === oggi(ieri)) return `ieri alle ${ora}`;
  return `${d.toLocaleDateString('it-IT', { day: 'numeric', month: 'long' })} alle ${ora}`;
}

export const oraTra = (minutiAvanti: number) => {
  const d = new Date(Date.now() + minutiAvanti * 60000);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

/** Giorni per l'allarme nativo: 1..7 = lunedì..domenica? Il contratto usa number[] | null (null = ogni giorno). Usiamo 0 = domenica come in Ricorrenza. */
export function giorniNativi(r: Ricorrenza): number[] | null {
  if (r.tipo === 'ogni-giorno') return null;
  if (r.tipo === 'giorni') return r.giorni.length === 7 ? null : r.giorni;
  return [new Date(r.data + 'T12:00').getDay()];
}
