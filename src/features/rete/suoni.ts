// Squilli e toni sintetizzati con Web Audio: nessun file audio, nessuna suoneria di marca.
let ctx: AudioContext | null = null;
let timer: number | null = null;
let vibra = false;

function contesto(): AudioContext | null {
  try {
    if (!ctx) {
      const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!C) return null;
      ctx = new C();
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  } catch { return null; }
}

// Il primo tocco sblocca l'audio (regole dei browser sull'autoplay).
if (typeof window !== 'undefined') {
  const sblocca = () => { contesto(); window.removeEventListener('pointerdown', sblocca); window.removeEventListener('keydown', sblocca); };
  window.addEventListener('pointerdown', sblocca);
  window.addEventListener('keydown', sblocca);
}

function nota(freq: number, inizio: number, durata: number, volume = 0.18) {
  const c = contesto();
  if (!c) return;
  const t = c.currentTime + inizio;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = 'sine';
  o.frequency.value = freq;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(volume, t + 0.02);
  g.gain.setValueAtTime(volume, t + durata - 0.05);
  g.gain.linearRampToValueAtTime(0, t + durata);
  o.connect(g).connect(c.destination);
  o.start(t);
  o.stop(t + durata + 0.02);
}

/** Squillo ripetuto: 'arrivo' (melodia calda a tre note) o 'uscita' (tono di libero). */
export function squilla(tipo: 'arrivo' | 'uscita' = 'arrivo') {
  silenzio();
  const giro = () => {
    if (tipo === 'arrivo') {
      nota(659, 0, 0.22); nota(784, 0.25, 0.22); nota(988, 0.5, 0.42);
      nota(659, 1.1, 0.22); nota(784, 1.35, 0.22); nota(988, 1.6, 0.42);
      if (vibra) navigator.vibrate?.([400, 200, 400]);
    } else {
      nota(425, 0, 1.0, 0.08);
    }
  };
  vibra = tipo === 'arrivo';
  giro();
  timer = window.setInterval(giro, tipo === 'arrivo' ? 3200 : 4000);
}

export function silenzio() {
  if (timer !== null) { clearInterval(timer); timer = null; }
  if (vibra) { try { navigator.vibrate?.(0); } catch { /* */ } vibra = false; }
}

export function tono(tipo: 'fine' | 'fatto' | 'messaggio') {
  if (tipo === 'fine') { nota(480, 0, 0.18, 0.1); nota(380, 0.22, 0.3, 0.1); }
  if (tipo === 'fatto') { nota(523, 0, 0.14); nota(659, 0.14, 0.14); nota(784, 0.28, 0.3); }
  if (tipo === 'messaggio') { nota(880, 0, 0.12, 0.12); nota(1175, 0.14, 0.25, 0.12); }
}
