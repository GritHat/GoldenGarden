// Navigazione con l'hash (#fiore, #rete, #giardino, #quartiere, #terapia, #avvisi).
// Le funzioni e l'app Android possono aprire una schermata con vai('terapia').
import { useSyncExternalStore } from 'react';

export type Schermata = 'fiore' | 'rete' | 'giardino' | 'quartiere' | 'terapia' | 'avvisi';
export const SCHERMATE: Schermata[] = ['fiore', 'rete', 'giardino', 'quartiere', 'terapia', 'avvisi'];

const leggi = (): Schermata => {
  const h = location.hash.replace('#', '').split('/')[0] as Schermata;
  return SCHERMATE.includes(h) ? h : 'fiore';
};
let corrente = leggi();
const asc = new Set<() => void>();
window.addEventListener('hashchange', () => { corrente = leggi(); asc.forEach((f) => f()); });

/** Apre una schermata; `dettaglio` finisce dopo la barra: #rete/franco */
export function vai(s: Schermata, dettaglio?: string) { location.hash = dettaglio ? `${s}/${dettaglio}` : s; }
export const dettaglio = () => location.hash.replace('#', '').split('/')[1] ?? '';
export function useSchermata(): Schermata {
  return useSyncExternalStore((f) => { asc.add(f); return () => { asc.delete(f); }; }, () => corrente);
}
