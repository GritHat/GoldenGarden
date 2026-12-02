// Modello dati condiviso di Giardino. Tutti i dati sono sintetici o inseriti dagli utenti della demo.
// Lo stato vive sul server (WebSocket /rete) e arriva identico a ogni dispositivo.
// Le funzioni aggiungono le proprie collezioni con le azioni generiche `metti`, `aggiorna`, `togli`:
// nessuna funzione deve modificare questo file per salvare i propri dati.

export type Id = string;

export type Ruolo = 'persona' | 'familiare' | 'amico' | 'vicino' | 'volontario' | 'operatore';

export type Persona = {
  id: Id;
  nome: string;
  ruolo: Ruolo;
  /** chi riceve le attenzioni del network (anziano, persona fragile o sola) */
  attenzionata?: boolean;
  eta?: number;
  /** descrizione breve: "la figlia", "vicina, 2° piano" */
  descrizione?: string;
  colore: string;
  /** posizione nel quartiere isometrico (celle) */
  casa?: { x: number; y: number };
  /** interfaccia semplificata: un bottone grande e la voce */
  semplice?: boolean;
};

/** Il filo d'oro tra due persone. forza 0..1: cresce con gli incontri e le cure scambiate. */
export type Filo = { id: Id; a: Id; b: Id; forza: number; creato: number; origine?: 'famiglia' | 'quartiere' };

// ---- Fiore: i 5 pilastri quotidiani (linee guida CREA 2018, ISS, OMS) ----
export type PetaloId = 'fruttaVerdura' | 'acqua' | 'cerealiLegumi' | 'movimento' | 'terapia';

export type Segno = {
  id: Id;
  persona: Id; // di chi è il fiore
  petalo: PetaloId;
  quantita: number; // porzioni, bicchieri, minuti, prese...
  giorno: string; // AAAA-MM-GG locale
  at: number;
  da: Id; // chi l'ha segnato (anche un familiare o un vicino)
};

export type Messaggio = {
  id: Id;
  da: Id;
  a: Id;
  tipo: 'vocale' | 'testo';
  testo?: string;
  /** audio registrato (data URL, max ~60 s) */
  audio?: string;
  durata?: number;
  at: number;
  letto?: boolean;
};

export type Ricorrenza = { tipo: 'una-volta'; data: string } | { tipo: 'ogni-giorno' } | { tipo: 'giorni'; giorni: number[] }; // 0 = domenica

export type Promemoria = {
  id: Id;
  da: Id;
  per: Id;
  tipo: 'promemoria' | 'chiamata-programmata';
  titolo: string;
  testo?: string;
  /** messaggio pre-registrato riprodotto alla chiamata programmata */
  audio?: string;
  ora: string; // HH:MM
  ricorrenza: Ricorrenza;
  petalo?: PetaloId;
  attivo: boolean;
  creato: number;
  /** ultimi scatti, per non suonare due volte: giorno -> at */
  scattato?: Record<string, number>;
};

export type Terapia = {
  id: Id;
  persona: Id;
  /** testo scritto dal medico, riportato parola per parola */
  testoMedico: string;
  medico: string; // "Dott.ssa Bianchi (medico di famiglia)" - sintetico
  /** principio attivo (mai nomi commerciali) per la scheda AIFA */
  principioAttivo?: string;
  orari: string[]; // HH:MM
  dal?: string;
};

export type Bisogno = 'passeggiata' | 'pranzo' | 'spesa' | 'compagnia' | 'ginnastica' | 'orto';

export type Richiesta = {
  id: Id;
  persona: Id;
  bisogno: Bisogno;
  quando: string; // testo libero breve: "giovedì mattina"
  at: number;
  stato: 'aperta' | 'abbinata' | 'chiusa';
  con?: Id[];
};

export type Incontro = { id: Id; persone: Id[]; bisogno: Bisogno; at: number; confermato: Id[] };

export type Avviso = {
  id: Id;
  per: Id; // chi riceve l'avviso
  su?: Id; // di chi si parla
  tipo: 'petalo-grigio' | 'promemoria' | 'messaggio' | 'quartiere' | 'sistema';
  titolo: string;
  testo: string;
  fonte?: { nome: string; url?: string };
  at: number;
  letto?: boolean;
};

export type Collezioni = {
  persone: Record<Id, Persona>;
  fili: Record<Id, Filo>;
  segni: Record<Id, Segno>;
  messaggi: Record<Id, Messaggio>;
  promemoria: Record<Id, Promemoria>;
  terapie: Record<Id, Terapia>;
  richieste: Record<Id, Richiesta>;
  incontri: Record<Id, Incontro>;
  avvisi: Record<Id, Avviso>;
  /** collezioni libere per le funzioni (chiave -> documenti) */
  extra: Record<string, Record<Id, unknown>>;
};

export type NomeCollezione = Exclude<keyof Collezioni, 'extra'>;

export type Stato = Collezioni & { versione: number };

export type Azione =
  | { t: 'metti'; c: NomeCollezione; doc: { id: Id } & Record<string, unknown> }
  | { t: 'aggiorna'; c: NomeCollezione; id: Id; patch: Record<string, unknown> }
  | { t: 'togli'; c: NomeCollezione; id: Id }
  | { t: 'mettiExtra'; c: string; doc: { id: Id } & Record<string, unknown> }
  | { t: 'togliExtra'; c: string; id: Id }
  | { t: 'reset' };

/** Messaggi effimeri inoltrati dal server senza salvarli (segnalazione WebRTC, squilli, presenza). */
export type Segnale = { tipo: 'segnale'; da: Id; a: Id | '*'; tipoSegnale: string; dati?: unknown };

export const nuovoId = (prefisso = '') => `${prefisso}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

export const oggi = (d = new Date()) => {
  const z = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
};
