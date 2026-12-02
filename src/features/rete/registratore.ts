import { spiegaMicrofonoBloccato } from '../../core/ascolto';
// Registrazione di un messaggio vocale con MediaRecorder (max 60 s), restituito come data URL.
import { useEffect, useRef, useState } from 'react';

export type FaseReg = 'pronto' | 'registra' | 'fatto' | 'errore';
export const MAX_SECONDI = 60;

export const registrazionePossibile = () =>
  typeof window !== 'undefined' && typeof MediaRecorder !== 'undefined' && !!navigator.mediaDevices?.getUserMedia;

function formato(): string | undefined {
  const tipi = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg;codecs=opus'];
  return tipi.find((t) => { try { return MediaRecorder.isTypeSupported(t); } catch { return false; } });
}

export function useRegistratore() {
  const [fase, setFase] = useState<FaseReg>(registrazionePossibile() ? 'pronto' : 'errore');
  const [secondi, setSecondi] = useState(0);
  const [audio, setAudio] = useState<string | null>(null);
  const [livello, setLivello] = useState(0);
  const rec = useRef<MediaRecorder | null>(null);
  const flusso = useRef<MediaStream | null>(null);
  const timer = useRef<number | null>(null);
  const t0 = useRef(0);
  const raf = useRef(0);

  const spegni = () => {
    if (timer.current) { clearInterval(timer.current); timer.current = null; }
    cancelAnimationFrame(raf.current);
    flusso.current?.getTracks().forEach((t) => t.stop());
    flusso.current = null;
  };
  useEffect(() => () => { try { rec.current?.state === 'recording' && rec.current.stop(); } catch { /* */ } spegni(); }, []);

  const avvia = async () => {
    if (!registrazionePossibile()) { spiegaMicrofonoBloccato(); setFase('errore'); return; }
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
      flusso.current = s;
      const tipo = formato();
      const r = new MediaRecorder(s, tipo ? { mimeType: tipo, audioBitsPerSecond: 32000 } : undefined);
      const pezzi: Blob[] = [];
      r.ondataavailable = (e) => { if (e.data.size) pezzi.push(e.data); };
      r.onstop = () => {
        spegni();
        const blob = new Blob(pezzi, { type: r.mimeType || tipo || 'audio/webm' });
        const fr = new FileReader();
        fr.onload = () => { setAudio(String(fr.result)); setFase('fatto'); };
        fr.readAsDataURL(blob);
      };
      rec.current = r;
      r.start(250);
      t0.current = Date.now();
      setSecondi(0);
      setAudio(null);
      setFase('registra');
      timer.current = window.setInterval(() => {
        const sec = Math.floor((Date.now() - t0.current) / 1000);
        setSecondi(sec);
        if (sec >= MAX_SECONDI) ferma();
      }, 250);
      // livello del microfono per l'onda animata
      try {
        const ctx = new AudioContext();
        const an = ctx.createAnalyser();
        an.fftSize = 256;
        ctx.createMediaStreamSource(s).connect(an);
        const buf = new Uint8Array(an.frequencyBinCount);
        const tick = () => {
          an.getByteTimeDomainData(buf);
          let m = 0;
          for (const v of buf) m = Math.max(m, Math.abs(v - 128));
          setLivello(m / 128);
          if (flusso.current) raf.current = requestAnimationFrame(tick); else ctx.close().catch(() => {});
        };
        tick();
      } catch { /* l'onda è solo decorativa */ }
    } catch {
      spegni();
      setFase('errore');
    }
  };

  const ferma = () => {
    const r = rec.current;
    if (r && r.state === 'recording') {
      setSecondi(Math.max(1, Math.round((Date.now() - t0.current) / 1000)));
      r.stop();
    }
  };

  const rifai = () => { setAudio(null); setSecondi(0); setFase(registrazionePossibile() ? 'pronto' : 'errore'); };

  return { fase, secondi, audio, livello, avvia, ferma, rifai, durata: secondi };
}
