// Riconoscimento vocale: Web Speech nel browser, SpeechRecognizer nativo nell'app Android.
import { nativo, suNativo } from './nativo';

type SR = { lang: string; interimResults: boolean; maxAlternatives: number; start(): void; stop(): void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onerror: (() => void) | null; onend: (() => void) | null };

export function ascoltoDisponibile(): boolean {
  const w = window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown };
  return !!(nativo()?.ascolta || w.SpeechRecognition || w.webkitSpeechRecognition);
}

/** Ascolta una frase in italiano. Risolve con il testo, o '' se non ha capito. */
export function ascolta(): Promise<string> {
  return new Promise((risolvi) => {
    const n = nativo();
    if (n?.ascolta) {
      const via = suNativo((e) => {
        if (e.tipo === 'voce') { via(); risolvi(e.testo); }
        else if (e.tipo === 'voce-errore') { via(); risolvi(''); }
      });
      n.ascolta();
      return;
    }
    const w = window as unknown as { SpeechRecognition?: new () => SR; webkitSpeechRecognition?: new () => SR };
    const C = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!C) { risolvi(''); return; }
    const r = new C();
    r.lang = 'it-IT'; r.interimResults = false; r.maxAlternatives = 1;
    let fatto = false;
    r.onresult = (e) => { fatto = true; risolvi(e.results[0]?.[0]?.transcript ?? ''); };
    r.onerror = () => { if (!fatto) { fatto = true; risolvi(''); } };
    r.onend = () => { if (!fatto) risolvi(''); };
    r.start();
  });
}
