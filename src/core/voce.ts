// Voce sintetica (Web Speech API), dichiarata come tale. Nessuna clonazione di voci reali.
import { nativo } from './nativo';

let voceIt: SpeechSynthesisVoice | null = null;

function scegliVoce() {
  if (typeof speechSynthesis === 'undefined') return;
  const voci = speechSynthesis.getVoices().filter((v) => v.lang?.toLowerCase().startsWith('it'));
  voceIt = voci.find((v) => /female|donna|alice|elsa|federica|paola/i.test(v.name)) ?? voci[0] ?? null;
}
if (typeof speechSynthesis !== 'undefined') {
  scegliVoce();
  speechSynthesis.onvoiceschanged = scegliVoce;
}

let avvisato = false;
/** Browser senza voci installate (es. Chromium/Thorium su Linux senza speech-dispatcher): lo diciamo una volta. */
function avvisaSenzaVoci() {
  if (avvisato) return;
  avvisato = true;
  const d = document.createElement('div');
  d.setAttribute('role', 'alert');
  d.textContent = 'Questo browser non ha una voce installata, quindi non posso leggere ad alta voce. Usa Google Chrome o Microsoft Edge, oppure l’app Android. I testi restano sempre scritti in grande sullo schermo.';
  d.style.cssText = 'position:fixed;left:16px;right:16px;top:16px;z-index:9999;background:#FBF5E9;color:#0B1020;font:700 18px/1.35 system-ui;padding:16px 18px;border-radius:16px;box-shadow:0 8px 30px rgba(0,0,0,.4)';
  document.body.appendChild(d);
  setTimeout(() => d.remove(), 9000);
}

export const voceDisponibile = () => typeof speechSynthesis !== 'undefined';

let stimatore: number | null = null;

// onParola(indice del carattere): per i sottotitoli a karaoke. Usa gli eventi "boundary" della sintesi;
// se il motore non li manda (alcune voci locali), stima l'avanzamento dal tempo.
export function parla(testo: string, { rate = 0.85, onFine, onParola }: { rate?: number; onFine?: () => void; onParola?: (i: number) => void } = {}) {
  if (stimatore !== null) { clearInterval(stimatore); stimatore = null; }
  const n = nativo();
  // nell'app Android la voce del telefono è la più affidabile: la usiamo sempre
  if (n?.parla) { n.parla(testo); onParola?.(testo.length); setTimeout(() => onFine?.(), Math.max(1500, testo.length * 70)); return; }
  if (typeof speechSynthesis === 'undefined') {
    onParola?.(testo.length);
    onFine?.();
    return;
  }
  speechSynthesis.cancel();
  if (speechSynthesis.getVoices().length === 0) avvisaSenzaVoci();
  const u = new SpeechSynthesisUtterance(testo);
  u.lang = 'it-IT';
  u.rate = rate;
  u.pitch = 1;
  if (voceIt) u.voice = voceIt;
  let confini = false;
  let finito = false;
  const fine = () => {
    if (finito) return;
    finito = true;
    if (stimatore !== null) { clearInterval(stimatore); stimatore = null; }
    onParola?.(testo.length);
    onFine?.();
  };
  u.onboundary = (e) => { confini = true; onParola?.(e.charIndex + (e.charLength || 1)); };
  u.onstart = () => {
    const t0 = performance.now();
    const cps = 13.5 * rate; // caratteri al secondo, stima
    stimatore = window.setInterval(() => {
      if (confini) return;
      onParola?.(Math.min(testo.length, Math.round(((performance.now() - t0) / 1000) * cps)));
    }, 120);
  };
  u.onend = fine;
  u.onerror = fine;
  // alcuni motori perdono la frase se speak() arriva subito dopo cancel()
  setTimeout(() => speechSynthesis.speak(u), 60);
}

export const zitto = () => {
  if (stimatore !== null) { clearInterval(stimatore); stimatore = null; }
  if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel();
};
