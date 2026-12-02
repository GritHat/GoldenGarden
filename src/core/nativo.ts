// Ponte verso l'app Android (WebView). Nel browser non esiste: ogni funzione ha un ripiego web.
// L'app Android espone window.GiardinoNativo e richiama window.giardinoDaNativo(evento, datiJson).
export type EventoNativo =
  | { tipo: 'voce'; testo: string } // risultato del riconoscimento vocale
  | { tipo: 'voce-errore' }
  | { tipo: 'apri'; schermata: string; id?: string }; // tocco su una notifica

type Ponte = {
  notifica?: (titolo: string, testo: string) => void;
  /** programma un allarme ricorrente: json = { id, titolo, testo, ora:'HH:MM', giorni:number[] | null } */
  programma?: (json: string) => void;
  annulla?: (id: string) => void;
  ascolta?: () => void;
  parla?: (testo: string) => void;
  chiama?: (numero: string) => void;
  /** vivavoce durante le chiamate (altoparlante del telefono) */
  vivavoce?: (attivo: boolean) => void;
  versione?: () => string;
};

declare global {
  interface Window {
    GiardinoNativo?: Ponte;
    giardinoDaNativo?: (tipo: string, json: string) => void;
  }
}

export const nativo = (): Ponte | null => (typeof window !== 'undefined' && window.GiardinoNativo) || null;
export const eNativo = () => !!nativo();

const asc = new Set<(e: EventoNativo) => void>();
if (typeof window !== 'undefined') {
  window.giardinoDaNativo = (tipo, json) => {
    let dati: Record<string, unknown> = {};
    try { dati = json ? JSON.parse(json) : {}; } catch { /* */ }
    asc.forEach((f) => f({ tipo, ...dati } as EventoNativo));
  };
}
export function suNativo(f: (e: EventoNativo) => void) { asc.add(f); return () => { asc.delete(f); }; }
