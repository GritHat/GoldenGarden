// Collegamento allo stato condiviso (adattato da Cartolina Viva).
// 1) WebSocket /rete sullo stesso host dell'app.
// 2) Senza server passa in modalità locale: riduttore nel browser + BroadcastChannel tra schede.
// Espone anche i segnali effimeri (chiamate, squilli) e la presenza online.
import { useSyncExternalStore } from 'react';
import { riduci, statoIniziale } from './stato';
import type { Azione, Id, Segnale, Stato } from './model';

type Modo = 'connessione' | 'rete' | 'locale';

let stato: Stato = statoIniziale();
let modo: Modo = 'connessione';
let online: Id[] = [];
let ws: WebSocket | null = null;
let canale: BroadcastChannel | null = null;
let avviato = false;
let io: Id | null = null;
let codaUscita: Azione[] = [];
const ascoltatori = new Set<() => void>();
const ascoltatoriSegnali = new Set<(s: Segnale) => void>();

const notifica = () => ascoltatori.forEach((f) => f());
const imposta = (s: Stato) => { stato = s; notifica(); };

/** Indirizzo del server: lo stesso host, oppure ?server=host:porta (usato dall'app Android). */
function hostServer(): string {
  const q = new URLSearchParams(location.search).get('server');
  if (q) { try { localStorage.setItem('giardino:server', q); } catch { /* */ } return q; }
  try { const s = localStorage.getItem('giardino:server'); if (s && location.protocol !== 'http:' && location.protocol !== 'https:') return s; } catch { /* */ }
  return location.host;
}

function apriCanale() {
  if (canale || typeof BroadcastChannel === 'undefined') return;
  canale = new BroadcastChannel('giardino');
  canale.onmessage = (e) => {
    const m = e.data;
    if (m?.tipo === 'segnale') { ascoltatoriSegnali.forEach((f) => f(m)); return; }
    if (modo !== 'locale') return;
    if (m?.tipo === 'azione') imposta(riduci(stato, m.azione));
    else if (m?.tipo === 'chiedi') canale?.postMessage({ tipo: 'stato', stato });
    else if (m?.tipo === 'stato' && m.stato.versione > stato.versione) imposta(m.stato);
  };
}

function passaLocale() {
  if (modo === 'locale') return;
  modo = 'locale';
  apriCanale();
  canale?.postMessage({ tipo: 'chiedi' });
  const coda = codaUscita;
  codaUscita = [];
  coda.forEach(invia);
  notifica();
}

function connetti() {
  const proto = location.protocol === 'https:' ? 'wss' : 'ws';
  let aperto = false;
  try { ws = new WebSocket(`${proto}://${hostServer()}/rete`); } catch { passaLocale(); return; }
  const timer = setTimeout(() => { if (!aperto) { ws?.close(); passaLocale(); } }, 2500);
  ws.onopen = () => {
    aperto = true;
    clearTimeout(timer);
    modo = 'rete';
    if (io) ws?.send(JSON.stringify({ tipo: 'ciao', io }));
    codaUscita.forEach((a) => ws?.send(JSON.stringify({ tipo: 'azione', azione: a })));
    codaUscita = [];
    notifica();
  };
  ws.onmessage = (e) => {
    try {
      const m = JSON.parse(e.data);
      if (m.tipo === 'stato') imposta(m.stato);
      else if (m.tipo === 'presenza') { online = m.online; notifica(); }
      else if (m.tipo === 'segnale') ascoltatoriSegnali.forEach((f) => f(m));
    } catch { /* */ }
  };
  ws.onclose = () => {
    clearTimeout(timer);
    if (modo === 'rete') {
      modo = 'locale';
      apriCanale();
      notifica();
      setTimeout(() => { modo = 'connessione'; connetti(); }, 2500);
    } else if (!aperto) passaLocale();
  };
}

export function avviaRete() {
  if (avviato) return;
  avviato = true;
  apriCanale();
  connetti();
}

export function invia(a: Azione) {
  if (modo === 'rete' && ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ tipo: 'azione', azione: a }));
  else if (modo === 'locale') { imposta(riduci(stato, a)); canale?.postMessage({ tipo: 'azione', azione: a }); }
  else codaUscita.push(a);
}

/** Segnale effimero a una persona ('*' = tutti). Non viene salvato. */
export function segnala(a: Id | '*', tipoSegnale: string, dati?: unknown) {
  if (!io) return;
  const m: Segnale = { tipo: 'segnale', da: io, a, tipoSegnale, dati };
  if (modo === 'rete' && ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ ...m }));
  else canale?.postMessage(m); // modalità locale: tra schede dello stesso browser
}

export function suSegnale(f: (s: Segnale) => void) {
  ascoltatoriSegnali.add(f);
  return () => { ascoltatoriSegnali.delete(f); };
}

/** Annuncia chi usa questo dispositivo (presenza e instradamento dei segnali). */
export function presentati(id: Id) {
  io = id;
  if (modo === 'rete' && ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ tipo: 'ciao', io: id }));
}

export const statoCorrente = () => stato;

const iscrivi = (f: () => void) => { ascoltatori.add(f); return () => { ascoltatori.delete(f); }; };

export function useRete() {
  avviaRete();
  const s = useSyncExternalStore(iscrivi, () => stato);
  const m = useSyncExternalStore(iscrivi, () => modo);
  const o = useSyncExternalStore(iscrivi, () => online);
  return { stato: s, modo: m, online: o, invia };
}
