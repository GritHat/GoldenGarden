// Chi usa questo dispositivo. Scelto una volta (o con ?io=<id>) e ricordato nel browser.
import { useSyncExternalStore } from 'react';
import { presentati } from './rete';
import type { Id } from './model';

const CHIAVE = 'giardino:io';
let io: Id | null = (() => {
  const q = new URLSearchParams(location.search).get('io');
  if (q) { try { localStorage.setItem(CHIAVE, q); } catch { /* */ } return q; }
  try { return localStorage.getItem(CHIAVE); } catch { return null; }
})();
const asc = new Set<() => void>();
if (io) presentati(io);

export function impostaIo(id: Id | null) {
  io = id;
  try { if (id) localStorage.setItem(CHIAVE, id); else localStorage.removeItem(CHIAVE); } catch { /* */ }
  if (id) presentati(id);
  asc.forEach((f) => f());
}
export const ioCorrente = () => io;
export function useIo(): Id | null {
  return useSyncExternalStore((f) => { asc.add(f); return () => { asc.delete(f); }; }, () => io);
}
