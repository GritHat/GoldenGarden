// Riconoscimento vocale: Web Speech nel browser, dettatura di sistema nell'app Android.
// Resta in ascolto finché la persona non ha parlato e fatto una pausa (max 12 s).
// Se il microfono è bloccato spiega il perché invece di dire "non ho capito".
import { nativo, suNativo } from './nativo';

type Risultato = ArrayLike<{ transcript: string }> & { isFinal: boolean };
type SR = {
  lang: string; interimResults: boolean; continuous: boolean; maxAlternatives: number; start(): void; stop(): void; abort(): void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<Risultato> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null;
};

export function ascoltoDisponibile(): boolean {
  const w = window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown };
  return !!(nativo()?.ascolta || w.SpeechRecognition || w.webkitSpeechRecognition);
}

/** Messaggio grande e temporaneo, indipendente da React (usato per spiegare i problemi del microfono). */
function avvisa(testo: string) {
  const d = document.createElement('div');
  d.setAttribute('role', 'alert');
  d.textContent = testo;
  d.style.cssText = 'position:fixed;left:16px;right:16px;top:16px;z-index:9999;background:#FBF5E9;color:#0B1020;font:700 18px/1.35 system-ui;padding:16px 18px;border-radius:16px;box-shadow:0 8px 30px rgba(0,0,0,.4)';
  document.body.appendChild(d);
  setTimeout(() => d.remove(), 7000);
}

const spiegazione = (errore: string): string | undefined => ({
  'not-allowed': window.isSecureContext
    ? 'Il microfono è bloccato: consenti l’accesso al microfono per questa pagina nelle impostazioni del browser.'
    : 'Il browser blocca il microfono su questo indirizzo. Apri Giardino con https:// (npm run dev:https) oppure usa l’app Android.',
  'service-not-allowed': 'Il riconoscimento vocale non è disponibile in questo browser. Prova con Chrome o con l’app Android, oppure scrivi.',
  'audio-capture': 'Non trovo un microfono collegato.',
  // Chromium, Brave e altri browser senza i servizi vocali di Google rispondono "network" anche se Internet c'è
  network: navigator.onLine
    ? 'Questo browser non ha il riconoscimento vocale (succede con Chromium, Brave, Opera). Usa Google Chrome o Microsoft Edge, oppure l’app Android. Intanto puoi scrivere la frase.'
    : 'Il riconoscimento vocale ha bisogno di Internet. Intanto puoi scrivere la frase.',
  'language-not-supported': 'L’italiano non è disponibile per la voce in questo browser.',
} as Record<string, string>)[errore];

/** Ascolta una frase in italiano. Risolve con il testo, o '' se non ha sentito nulla. */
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
    if (!C) { avvisa(spiegazione('service-not-allowed')!); risolvi(''); return; }

    const r = new C();
    r.lang = 'it-IT'; r.interimResults = true; r.continuous = true; r.maxAlternatives = 1;
    let finale = '', provvisorio = '', chiuso = false, riavvii = 0;
    let silenzio: number | undefined;
    const chiudi = () => {
      if (chiuso) return;
      chiuso = true;
      clearTimeout(silenzio); clearTimeout(massimo);
      try { r.stop(); } catch { /* */ }
      risolvi((finale + ' ' + provvisorio).trim());
    };
    const massimo = window.setTimeout(chiudi, 12000);
    r.onresult = (e) => {
      provvisorio = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const t = e.results[i][0]?.transcript ?? '';
        if (e.results[i].isFinal) finale += ' ' + t; else provvisorio += t;
      }
      clearTimeout(silenzio);
      silenzio = window.setTimeout(chiudi, 1600); // pausa dopo aver parlato = frase finita
    };
    r.onerror = (e) => {
      if (e.error === 'no-speech' || e.error === 'aborted') return; // si riavvia in onend finché c'è tempo
      const s = spiegazione(e.error);
      if (s) avvisa(s);
      chiudi();
    };
    r.onend = () => {
      if (chiuso) return;
      if (finale.trim() || provvisorio.trim()) { chiudi(); return; }
      // il browser ha chiuso per silenzio: riascolta (entro i 12 s)
      if (riavvii++ < 4) { try { r.start(); return; } catch { /* */ } }
      chiudi();
    };
    try { r.start(); } catch { chiudi(); }
  });
}

/** Microfono per vocali e chiamate (getUserMedia): disponibile solo su pagine sicure (https o localhost). */
export function microfonoWebDisponibile(): boolean {
  return !!(window.isSecureContext && navigator.mediaDevices?.getUserMedia);
}
let spiegato = false;
export function spiegaMicrofonoBloccato() {
  if (spiegato || microfonoWebDisponibile()) return;
  spiegato = true;
  avvisa('Il microfono per vocali e chiamate funziona solo se Giardino è aperto con https://. Avvia il server con «npm run dev» (https) e collega il telefono a https://<indirizzo>:5190.');
}
