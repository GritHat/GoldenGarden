// Agente a regole, locale e deterministico (nessun modello linguistico).
// Riconosce poche intenzioni semplici. Non interpreta sintomi, valori o farmaci:
// per quelli risponde sempre con lo stesso rimando a medico e farmacista; in emergenza solo 112.
import { eCrisi, eEmergenza, normalizza } from '../../core/emergenza';
import { petaloDaFrase, PETALI } from '../../core/petali';
import type { Bisogno, PetaloId } from '../../core/model';

export { normalizza };

export type Intento =
  | { tipo: 'emergenza'; crisi: boolean }
  | { tipo: 'farmaci' }
  | { tipo: 'oggi' }
  | { tipo: 'terapia' }
  | { tipo: 'segno'; petalo: PetaloId; quantita: number }
  | { tipo: 'contatto'; modo: 'chiama' | 'messaggio'; parole: string[] }
  | { tipo: 'compagnia'; bisogno: Bisogno }
  | { tipo: 'consiglio'; petalo: PetaloId | null }
  | { tipo: 'apri'; schermata: 'fiore' | 'rete' | 'giardino' | 'quartiere' | 'terapia' }
  | { tipo: 'aiuto' }
  | { tipo: 'nonCapito' };

// ---- Farmaci, integratori, vaccini, sintomi: l'assistente non risponde mai nel merito. ----
// Domande dirette sui farmaci: sempre rimando, anche se nominano orari o terapia.
const FARMACI_DOMANDE: RegExp[] = [
  /\bdos[ei]\b/, /\bdosaggi/, /\bquant[ei] (ne )?(compress|pastigl|pillol|gocce|medicin|farmac)/,
  /\bposso (anche )?(saltar|salto|prenderne|prendere (due|piu|di piu|meno|un'altra|un altra|altr)|smett|sospend|interromp|raddoppi|cambiar|aumentar|diminuir|ridurr|dimezz|spezz|evitar|non prender)/,
  /\bsaltar\w* (la |una )?(compress|pastigl|pillol|terapi|medicin|farmac|dose)/,
  /\bsmett\w* (di prendere|la terapia|le medicine|il farmaco)/, /\bsospend\w* (la terapia|il farmaco|le medicine)/,
  /\bprenderne (due|piu|di piu|un'altra|un altra|meno)\b/, /\bdue (compresse|pastiglie|pillole)\b/,
  /\binterazion/, /\binsieme (a|al|alla|con) .*(farmac|medicin|compress|pastigl|alcol|vino)/,
  /\b(farmac|medicin|compress|pastigl|pillol)\w* (insieme|con il|con la|con l'|e il vino|e l'alcol)/,
  /\bintegrator/, /\bvitamin/, /\bvaccin/, /\bantibiotic/, /\bantidolorific/, /\bantinfiammator/, /\bsciropp/, /\bgocce\b/,
  /\beffett\w* collateral/, /\bcontroindicaz/, /\bfa male (prendere|il farmaco|la medicina)/,
  /\b(un'altra|un altra|altre|ancora una|ancora un'altra) (compress|pastigl|pillol|dose)/,
  /\b(dimentica|scorda)\w*.*(compress|pastigl|pillol|terapi|medicin|farmac|dose)/,
  /\bche (farmac|medicin)\w* (devo|posso|prendo)/, /\bcosa (prendo|posso prendere|devo prendere) per\b/,
];
// Parole di farmaci e sintomi: rimando, salvo quando si chiede solo il testo del medico.
const FARMACI_PAROLE: RegExp[] = [
  /\bricetta\b/, /\bfarmac[oi]\b/,
  // sintomi e parametri clinici: niente interpretazione
  /\bsintom/, /\bmal di\b/, /\bmale (a|al|alla|alle|ai|agli)\b/, /\bdolor/, /\bfebbre\b/, /\btosse\b/, /\bnausea\b/, /\bvertigin/,
  /\bcapogir/, /\bgira la testa\b/, /\bpressione\b/, /\bglicemi/, /\bcolesterol/, /\bdiabet/, /\bbattit/, /\bsaturaz/, /\binsonni/,
  /\bdiagnos/, /\bmalattia\b/, /\bsono malat/, /\bcosa ho\b/, /\be grave\b/,
];

// ---- Le altre intenzioni ----
const CONSIGLIO = /\b(consigl\w*|suggeriment\w*|suggerisc\w*|un'idea|un idea|come faccio a)\b/;
const TERAPIA_TESTO = [
  /\bquando (prendo|devo prendere)\b/, /\ba che ora (prendo|devo prendere)\b/, /\borar\w* (della |delle |dei )?(terapi|medicin|compress|pastigl|farmac)/,
  /\b(cosa|che cosa|che) ha scritto (il|la) (medico|dottor\w*)/, /\b(il|la) (medico|dottor\w*) ha scritto\b/,
];
const TERAPIA = [
  ...TERAPIA_TESTO, /\bterapi/, /\b(le )?mie medicin/, /\bmedicin/, /\bcompress/, /\bpastigl/, /\bpillol/,
];
const OGGI = [
  /\bcosa (devo|dovrei|ho da) fare\b/, /\bche (devo|dovrei) fare\b/, /\bcosa mi manca\b/, /\bche mi manca\b/,
  /\bcosa c'e (oggi|da fare)\b/, /\b(programma|impegni|promemoria) (di )?oggi\b/, /\bi miei promemoria\b/, /\bmi ricordi\b/,
  /\bcosa ho oggi\b/, /\bcome va il (mio )?fiore\b/, /\bil mio fiore\b/,
];
const CHIAMA = /\b(chiama|chiamami|chiamare|chiamo|telefona|telefonare|telefono a|videochiama\w*|sentire|parlare con)\b/;
const MESSAGGIO = /\b(messaggio|messaggi|scrivi|scrivere|vocale|manda|mandare|dico a|dire a|di' a)\b/;
const DESIDERIO = /\b(voglio|vorrei|mi piacerebbe|mi va|cerco|andrei|faccio volentieri|qualcuno|in compagnia|insieme|compagnia|da sol[oa]|mi sento sol[oa]|mi annoio)\b/;
const BISOGNI: [RegExp, Bisogno][] = [
  [/\bpasseggi|\bcammin|\bdue passi\b|\bgiro\b/, 'passeggiata'],
  [/\bpranz|\bcena\b|\bmangiare\b/, 'pranzo'],
  [/\bspesa\b|\bmercato\b/, 'spesa'],
  [/\bginnastic/, 'ginnastica'],
  [/\borto\b|\bgiardin/, 'orto'],
];
// "ho bevuto", "ho mangiato", "ho camminato", "ho fatto", "sono andato a camminare"
const FATTO = /\b(ho|abbiamo|ho appena|ho gia)\s+(\w+\s+)?(bevut|mangiat|cammin|fatt|pres|passeggiat|ballat)\w*|\bsono (andat|uscit|stat)[oa]\b|\bappena (bevut|mangiat|cammin)/;
const AIUTO = /\b(cosa sai fare|come funzion|cosa posso (dire|chiedere)|aiutami|che cosa fai|chi sei)\b/;

const NUMERI: Record<string, number> = {
  un: 1, uno: 1, una: 1, due: 2, tre: 3, quattro: 4, cinque: 5, sei: 6, sette: 7, otto: 8, nove: 9, dieci: 10,
  quindici: 15, venti: 20, venticinque: 25, trenta: 30, quaranta: 40, quarantacinque: 45, cinquanta: 50, sessanta: 60, novanta: 90,
};

/** Minuti di movimento detti nella frase, o null se non c'è un numero. */
export function minutiDaFrase(n: string): number | null {
  if (/\bmezz'? ?ora\b|\bmezzora\b/.test(n)) return /\bun'? ?ora e mezz/.test(n) ? 90 : 30;
  if (/\bun quarto d'? ?ora\b/.test(n)) return 15;
  if (/\btre quarti d'? ?ora\b/.test(n)) return 45;
  const ore = n.match(/\b(\d+|un|una|due|tre)\s*(ore|ora)\b/);
  if (ore) { const v = /^\d+$/.test(ore[1]) ? Number(ore[1]) : NUMERI[ore[1]] ?? 1; return Math.min(240, v * 60); }
  if (/\bun'ora\b/.test(n)) return 60;
  const m = n.match(/\b(\d+|[a-z]+)\s*(minuti|minuto|min)\b/);
  if (m) {
    const v = /^\d+$/.test(m[1]) ? Number(m[1]) : NUMERI[m[1]];
    if (v && v > 0) return Math.min(240, v);
  }
  return null;
}

/** Quantità per i petali "a porzioni" ("due bicchieri"); senza numero usa il passo del petalo. */
function quantitaDaFrase(n: string, p: PetaloId): number {
  const def = PETALI.find((x) => x.id === p)!;
  if (p === 'movimento') return minutiDaFrase(n) ?? def.passo;
  if (p === 'terapia') return 1;
  const m = n.match(/\b(\d+|due|tre|quattro|cinque|sei)\s+(bicchier|porzion|frutt|mel|bottigl|tazz|piatt|banan|aranc|pere|carot)\w*/);
  if (m) { const v = /^\d+$/.test(m[1]) ? Number(m[1]) : NUMERI[m[1]]; if (v > 0) return Math.min(def.obiettivo, v); }
  return def.passo;
}

// Petalo per i consigli: le parole del fiore più qualche forma comune ("muovermi", "bere").
function petaloConsiglio(n: string): PetaloId | null {
  if (/\bmuov|\bsport\b|\battivita fisica\b|\bginnast/.test(n)) return 'movimento';
  if (/\bbere\b|\bbevo\b|\bsete\b|\bidrat/.test(n)) return 'acqua';
  if (/\bmangiar\w* (sano|meglio)\b|\balimentaz/.test(n)) return 'fruttaVerdura';
  return petaloDaFrase(n);
}

/** Riconosce l'intenzione di una frase. Ordine: emergenza, farmaci, poi il resto. */
export function capisci(testo: string): Intento {
  const n = normalizza(testo).replace(/[?!.,;:«»"]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!n) return { tipo: 'nonCapito' };

  // 1. Emergenza o crisi: si ferma tutto, solo 112.
  if (eCrisi(testo)) return { tipo: 'emergenza', crisi: true };
  if (eEmergenza(testo)) return { tipo: 'emergenza', crisi: false };

  // 1b. Navigazione a voce: "apri il giardino", "portami alla terapia", "fammi vedere il mio fiore"
  if (/\b(apri|aprimi|vai|andiamo|portami|mostra|mostrami|fammi vedere|torna)\b/.test(n)) {
    const dove = /\bfior/.test(n) ? 'fiore' : /\bgiardin/.test(n) ? 'giardino' : /\bquartier|\bvicin|\bmappa/.test(n) ? 'quartiere'
      : /\bterapi|\bmedic/.test(n) ? 'terapia' : /\brete\b|\bpersone\b|\bcontatti\b|\bfamiglia\b/.test(n) ? 'rete' : null;
    if (dove) return { tipo: 'apri', schermata: dove };
  }

  // 2. Domande su farmaci, integratori, vaccini, sintomi: risposta fissa. Nessuna interpretazione.
  //    Eccezione: chiedere orari o il testo del medico ("quando prendo la terapia") non è una domanda sui farmaci.
  if (FARMACI_DOMANDE.some((r) => r.test(n))) return { tipo: 'farmaci' };
  const chiedeTestoMedico = TERAPIA_TESTO.some((r) => r.test(n));
  if (!chiedeTestoMedico && FARMACI_PAROLE.some((r) => r.test(n))) return { tipo: 'farmaci' };

  // 3. Consigli generici
  if (CONSIGLIO.test(n)) return { tipo: 'consiglio', petalo: petaloConsiglio(n) };

  // 4. Gesti fatti: "ho bevuto un bicchiere d'acqua"
  if (FATTO.test(n)) {
    const p = petaloDaFrase(n) ?? (/\bcammin|\bpasseggiat|\bballat/.test(n) ? 'movimento' : null);
    if (p) return { tipo: 'segno', petalo: p, quantita: quantitaDaFrase(n, p) };
  }

  // 5. Cosa devo fare oggi
  if (OGGI.some((r) => r.test(n))) return { tipo: 'oggi' };

  // 6. Testo del medico
  if (TERAPIA.some((r) => r.test(n))) return { tipo: 'terapia' };

  // 7. Chiamare o scrivere a qualcuno
  const chiama = CHIAMA.test(n);
  if (chiama || MESSAGGIO.test(n)) {
    return { tipo: 'contatto', modo: chiama && !/\bmessagg|\bscriv|\bvocale\b/.test(n) ? 'chiama' : 'messaggio', parole: n.split(' ') };
  }

  // 8. Fare qualcosa in compagnia (quartiere)
  if (DESIDERIO.test(n)) {
    const b = BISOGNI.find(([r]) => r.test(n));
    if (b || /\bcompagnia\b|\bqualcuno\b|\bsol[oa]\b|\bannoio\b/.test(n)) return { tipo: 'compagnia', bisogno: b ? b[1] : 'compagnia' };
  }

  if (AIUTO.test(n)) return { tipo: 'aiuto' };
  return { tipo: 'nonCapito' };
}

/** Trova un nome tra le persone candidate (normalizzato, anche dentro la frase). */
export function trovaPersona<T extends { id: string; nome: string }>(parole: string[], persone: T[]): T | null {
  const set = new Set(parole);
  for (const p of persone) {
    const nome = normalizza(p.nome).split(' ')[0];
    if (set.has(nome)) return p;
  }
  return null;
}
