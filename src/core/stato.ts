// Riduttore puro: gira sul server (fonte di verità) e nel browser in modalità locale.
import type { Azione, Stato } from './model';
import { semeIniziale } from '../data/seme';

export function statoVuoto(): Stato {
  return { versione: 0, persone: {}, fili: {}, segni: {}, messaggi: {}, promemoria: {}, terapie: {}, richieste: {}, incontri: {}, avvisi: {}, extra: {} };
}

export function statoIniziale(): Stato {
  return { ...statoVuoto(), ...semeIniziale() } as Stato;
}

export function riduci(s: Stato, a: Azione): Stato {
  const v = s.versione + 1;
  switch (a.t) {
    case 'metti': {
      if (!a.doc?.id) return s;
      return { ...s, versione: v, [a.c]: { ...s[a.c], [a.doc.id]: a.doc } };
    }
    case 'aggiorna': {
      const coll = s[a.c] as Record<string, object>;
      const vecchio = coll[a.id];
      if (!vecchio) return s;
      return { ...s, versione: v, [a.c]: { ...coll, [a.id]: { ...vecchio, ...a.patch } } };
    }
    case 'togli': {
      const coll = { ...(s[a.c] as Record<string, object>) };
      if (!(a.id in coll)) return s;
      delete coll[a.id];
      return { ...s, versione: v, [a.c]: coll };
    }
    case 'mettiExtra': {
      const coll = s.extra[a.c] ?? {};
      return { ...s, versione: v, extra: { ...s.extra, [a.c]: { ...coll, [a.doc.id]: a.doc } } };
    }
    case 'togliExtra': {
      const coll = { ...(s.extra[a.c] ?? {}) };
      delete coll[a.id];
      return { ...s, versione: v, extra: { ...s.extra, [a.c]: coll } };
    }
    case 'reset':
      return { ...statoIniziale(), versione: v };
    default:
      return s;
  }
}
