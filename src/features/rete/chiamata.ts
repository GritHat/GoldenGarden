import { spiegaMicrofonoBloccato } from '../../core/ascolto';
// Chiamata audio peer-to-peer (WebRTC). La segnalazione passa dai segnali effimeri di core/rete.ts:
// offerta, risposta e candidati ICE non vengono mai salvati. In rete locale bastano i candidati "host";
// se c'è Internet un server STUN pubblico aiuta ad attraversare i router.
import { useSyncExternalStore } from 'react';
import { segnala, suSegnale } from '../../core/rete';
import { ioCorrente } from '../../core/io';
import type { Id, Segnale } from '../../core/model';
import { squilla, silenzio, tono } from './suoni';

export type FaseChiamata = 'nessuna' | 'in-uscita' | 'in-arrivo' | 'in-corso' | 'finita';
export type StatoChiamata = { fase: FaseChiamata; con: Id | null; id: string | null; inizio?: number; nota?: string; microfono?: boolean };

let st: StatoChiamata = { fase: 'nessuna', con: null, id: null };
const asc = new Set<() => void>();
const set = (p: Partial<StatoChiamata>) => { st = { ...st, ...p }; asc.forEach((f) => f()); };

let pc: RTCPeerConnection | null = null;
let locale: MediaStream | null = null;
let remoto: HTMLAudioElement | null = null;
let offertaInAttesa: RTCSessionDescriptionInit | null = null;
let iceInAttesa: RTCIceCandidateInit[] = [];
let timerSenzaRisposta: number | null = null;
let timerChiusura: number | null = null;

const ICE: RTCIceServer[] = typeof navigator !== 'undefined' && navigator.onLine ? [{ urls: 'stun:stun.l.google.com:19302' }] : [];

export const useChiamata = () => useSyncExternalStore((f) => { asc.add(f); return () => { asc.delete(f); }; }, () => st);
export const chiamataCorrente = () => st;

async function microfono(): Promise<MediaStream | null> {
  try {
    if (!navigator.mediaDevices?.getUserMedia) { spiegaMicrofonoBloccato(); return null; }
    return await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true }, video: false });
  } catch { return null; }
}

function nuovaConnessione(con: Id, id: string) {
  const c = new RTCPeerConnection({ iceServers: ICE });
  (window as unknown as { __giardinoChiamata?: RTCPeerConnection }).__giardinoChiamata = c; // diagnostica (statistiche audio)
  c.onicecandidate = (e) => { if (e.candidate) segnala(con, 'rete:ice', { id, c: e.candidate.toJSON() }); };
  c.ontrack = (e) => {
    if (!remoto) { remoto = new Audio(); remoto.autoplay = true; }
    remoto.srcObject = e.streams[0] ?? new MediaStream([e.track]);
    remoto.play().catch(() => { /* il tocco su Rispondi di solito sblocca l'audio */ });
  };
  c.onconnectionstatechange = () => {
    document.body.dataset.reteConnessione = c.connectionState; // utile per i test e il debug
    if (c.connectionState === 'connected' && st.fase !== 'in-corso') set({ fase: 'in-corso', inizio: Date.now() });
    if (c.connectionState === 'failed') chiudi('La linea si è interrotta.');
  };
  return c;
}

async function aggiungiAudio(c: RTCPeerConnection) {
  locale = await microfono();
  if (locale) locale.getTracks().forEach((t) => c.addTrack(t, locale!));
  else c.addTransceiver('audio', { direction: 'recvonly' });
  set({ microfono: !!locale });
}

function pulisci() {
  silenzio();
  if (timerSenzaRisposta) { clearTimeout(timerSenzaRisposta); timerSenzaRisposta = null; }
  pc?.close(); pc = null;
  locale?.getTracks().forEach((t) => t.stop()); locale = null;
  if (remoto) { remoto.srcObject = null; remoto = null; }
  offertaInAttesa = null; iceInAttesa = [];
}

function concludi(nota: string) {
  pulisci();
  set({ fase: 'finita', nota });
  if (timerChiusura) clearTimeout(timerChiusura);
  timerChiusura = window.setTimeout(() => { if (st.fase === 'finita') set({ fase: 'nessuna', con: null, id: null, nota: undefined, inizio: undefined }); }, 2600);
}

/** Chiama una persona. */
export async function chiama(a: Id) {
  if (st.fase === 'in-corso' || st.fase === 'in-uscita' || st.fase === 'in-arrivo') return;
  const id = Math.random().toString(36).slice(2, 10);
  set({ fase: 'in-uscita', con: a, id, nota: undefined, inizio: undefined });
  squilla('uscita');
  pc = nuovaConnessione(a, id);
  await aggiungiAudio(pc);
  if (st.id !== id || !pc) return;
  const offerta = await pc.createOffer();
  await pc.setLocalDescription(offerta);
  segnala(a, 'rete:offerta', { id, sdp: pc.localDescription?.toJSON() ?? offerta });
  timerSenzaRisposta = window.setTimeout(() => {
    if (st.id === id && st.fase === 'in-uscita') { segnala(a, 'rete:chiudi', { id }); concludi('Non risponde. Riprova più tardi o lascia un vocale.'); }
  }, 45000);
}

export async function rispondi() {
  if (st.fase !== 'in-arrivo' || !st.con || !st.id || !offertaInAttesa) return;
  const { con, id } = st;
  silenzio();
  set({ fase: 'in-corso', inizio: Date.now() });
  pc = nuovaConnessione(con, id);
  await pc.setRemoteDescription(offertaInAttesa);
  await aggiungiAudio(pc);
  for (const c of iceInAttesa) await pc.addIceCandidate(c).catch(() => {});
  iceInAttesa = [];
  const risposta = await pc.createAnswer();
  await pc.setLocalDescription(risposta);
  segnala(con, 'rete:risposta', { id, sdp: pc.localDescription?.toJSON() ?? risposta });
}

export function rifiuta() {
  if (st.fase !== 'in-arrivo' || !st.con) return;
  segnala(st.con, 'rete:rifiuta', { id: st.id });
  concludi('Chiamata rifiutata.');
}

export function chiudi(nota = 'Chiamata terminata.') {
  if (st.con && st.fase !== 'nessuna' && st.fase !== 'finita') segnala(st.con, 'rete:chiudi', { id: st.id });
  tono('fine');
  concludi(nota);
}

/** Ascolta i segnali di chiamata. Va chiamato una volta sola (da ServiziRete). */
export function avviaChiamate(): () => void {
  return suSegnale(async (s: Segnale) => {
    const io = ioCorrente();
    if (!io || (s.a !== io && s.a !== '*') || s.da === io) return;
    if (!s.tipoSegnale.startsWith('rete:')) return;
    const d = (s.dati ?? {}) as { id?: string; sdp?: RTCSessionDescriptionInit; c?: RTCIceCandidateInit };
    switch (s.tipoSegnale) {
      case 'rete:offerta': {
        if (st.fase === 'in-corso' || st.fase === 'in-uscita' || st.fase === 'in-arrivo') { segnala(s.da, 'rete:occupato', { id: d.id }); return; }
        offertaInAttesa = d.sdp ?? null; iceInAttesa = [];
        set({ fase: 'in-arrivo', con: s.da, id: d.id ?? null, nota: undefined, inizio: undefined });
        squilla('arrivo');
        return;
      }
      case 'rete:risposta': {
        if (st.id !== d.id || !pc || st.fase !== 'in-uscita' || !d.sdp) return;
        silenzio();
        if (timerSenzaRisposta) { clearTimeout(timerSenzaRisposta); timerSenzaRisposta = null; }
        await pc.setRemoteDescription(d.sdp);
        for (const c of iceInAttesa) await pc.addIceCandidate(c).catch(() => {});
        iceInAttesa = [];
        set({ fase: 'in-corso', inizio: Date.now() });
        segnala(s.da, 'rete:presa', { id: d.id }); // gli altri dispositivi della stessa persona smettono di squillare
        return;
      }
      case 'rete:ice': {
        if (st.id !== d.id || !d.c) return;
        if (pc && pc.remoteDescription) await pc.addIceCandidate(d.c).catch(() => {});
        else iceInAttesa.push(d.c);
        return;
      }
      case 'rete:presa': {
        if (st.id === d.id && st.fase === 'in-arrivo') { pulisci(); set({ fase: 'nessuna', con: null, id: null }); }
        return;
      }
      case 'rete:rifiuta': if (st.id === d.id) concludi('Ora non può rispondere. Lascia un vocale?'); return;
      case 'rete:occupato': if (st.id === d.id) concludi('È già al telefono. Riprova tra poco.'); return;
      case 'rete:chiudi': if (st.id === d.id && st.fase !== 'finita') { tono('fine'); concludi(st.fase === 'in-arrivo' ? 'Chiamata persa.' : 'Chiamata terminata.'); } return;
    }
  });
}
