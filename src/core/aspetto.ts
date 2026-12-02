// Aspetto dell'app per questo dispositivo: tema (chiaro/scuro), dimensione del testo, animazioni.
// Predefinito: tema chiaro per chi usa l'interfaccia semplice, scuro per gli altri.
import { useSyncExternalStore } from 'react';

export type Tema = 'auto' | 'chiaro' | 'scuro';
export type Aspetto = { tema: Tema; testo: 1 | 1.15 | 1.3 | 1.5; animazioni: boolean; contrasto: boolean };

const CHIAVE = 'giardino:aspetto';
const PREDEFINITO: Aspetto = { tema: 'auto', testo: 1, animazioni: true, contrasto: false };

let aspetto: Aspetto = (() => {
  let salvato: Partial<Aspetto> | null = null;
  try { salvato = JSON.parse(localStorage.getItem(CHIAVE) ?? 'null'); } catch { /* */ }
  if (salvato) return { ...PREDEFINITO, ...salvato };
  // primo avvio: l'app Android passa la grandezza del testo del telefono (?testo=1.3)
  const t = Number(new URLSearchParams(location.search).get('testo'));
  return [1, 1.15, 1.3, 1.5].includes(t) ? { ...PREDEFINITO, testo: t as Aspetto['testo'] } : PREDEFINITO;
})();
let semplice = false;
const asc = new Set<() => void>();

export const temaEffettivo = (): 'chiaro' | 'scuro' => (aspetto.tema === 'auto' ? (semplice ? 'chiaro' : 'scuro') : aspetto.tema);

function applica() {
  const h = document.documentElement;
  const chiaro = temaEffettivo() === 'chiaro';
  h.classList.toggle('chiaro', chiaro);
  h.classList.toggle('contrasto', aspetto.contrasto);
  h.classList.toggle('senza-animazioni', !aspetto.animazioni);
  // ingrandimento di intestazione e contenuto (classe .zoomabile); la barra in basso e le finestre restano fuori,
  // così rimangono ancorate allo schermo anche nelle WebView Android
  h.style.setProperty('--zoom', String(aspetto.testo));
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', chiaro ? '#FFFBF5' : '#0B1020');
  h.style.colorScheme = chiaro ? 'light' : 'dark';
}
applica();

export function impostaAspetto(patch: Partial<Aspetto>) {
  aspetto = { ...aspetto, ...patch };
  try { localStorage.setItem(CHIAVE, JSON.stringify(aspetto)); } catch { /* */ }
  applica();
  asc.forEach((f) => f());
}

/** Il guscio dice se la persona usa l'interfaccia semplice (decide il tema "automatico"). */
export function impostaSemplice(s: boolean) {
  if (s === semplice) return;
  semplice = s;
  applica();
  asc.forEach((f) => f());
}

const iscrivi = (f: () => void) => { asc.add(f); return () => { asc.delete(f); }; };
let fotografia = { aspetto, tema: temaEffettivo() };
export function useAspetto() {
  return useSyncExternalStore(iscrivi, () => {
    const t = temaEffettivo();
    if (fotografia.aspetto !== aspetto || fotografia.tema !== t) fotografia = { aspetto, tema: t };
    return fotografia;
  });
}
