// Parole di emergenza: se compaiono, l'agente si ferma. Non interpreta, non fa matching:
// mostra il 112 e avvisa il contatto di fiducia scelto dalla persona.
// La lista e' volutamente larga: un falso allarme costa un "no grazie", un'emergenza persa no.
const EMERGENZA = [
  /\bcadut[ao]\b/, /\bcado\b/, /\bcascat[ao]\b/, /\bscivolat[ao]\b/, /\binciampat[ao]\b/,
  /non riesco (ad |a )?alzarmi/, /non mi alzo/, /\baiuto\b/, /\bsoccorso\b/, /\bambulanza\b/,
  /non respiro/, /respiro male/, /manca il respiro/, /\bsoffoc/,
  /\bsvenut[ao]\b/, /\bsvengo\b/, /\bsvenire\b/, /\bmalore\b/, /\bsto male\b/, /\bnon sto bene\b/,
  /\bmi sento (molto |tanto |proprio )?male\b/, /\bmolto male\b/,
  /\binfarto\b/, /\bictus\b/, /\bparalizzat/, /non sento (il|la|piu) (braccio|gamba|mano|faccia)/, /non sento piu/,
  /non vedo piu/, /non vedo (da|bene da) un occhio/, /non riesco a parlare/,
  /\bsangue\b/, /\bsanguin/, /dolore (forte |fortissimo )?al petto/, /\bpetto\b.*\bdolore\b/,
  /\b112\b/, /\b118\b/, /\bincendio\b/, /\bfumo\b/, /\bgas\b/, /\bbruciat[ao]\b/,
  /\bmi sono fatt[ao] male\b/, /\bnon risponde\b/, /\bnon si sveglia\b/,
];

// Farmaci presi in eccesso o per sbaglio: e' un'emergenza, non una domanda per il medico.
const FARMACO = /\b(pastigl|pillol|compress|medicin|farmac[io]\b|gocce|sciropp)/;
const TROPPO = /\b(troppe|troppi|in piu|per sbaglio|doppia dose|due volte|tutta la scatola|tutto il flacone)\b/;
// Senza elencare marchi: "ho preso/presa/prendo ... troppe/troppi/per sbaglio" e' gia' un'emergenza,
// qualunque sia il nome (anche commerciale) della cosa presa.
const PRESO = /\b(pres[oaie]|prendo|ingoiat[oaie]|bevut[oaie])\b/;
const TROPPO_GENERICO = /\b(troppe|troppi|troppa|per sbaglio|doppia dose|due volte|tutta la scatola|tutto il flacone|una scatola intera)\b/;

// Parole di crisi: pensieri di farla finita. Si risponde subito con il 112 e con un ascolto
// pubblico e gratuito, senza interpretare.
const CRISI = [
  /farla finita/, /voglia di vivere/, /\buccider/, /\bammazzar/, /\bmorire\b/, /\bvoglio morire\b/,
  /non ce la faccio piu/, /togliermi la vita/, /\bsuicid/, /meglio se non ci fossi/, /sparire per sempre/,
];

export const normalizza = (t: string) =>
  t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, "'").replace(/\s+/g, ' ');

export function eCrisi(testo: string): boolean {
  const n = normalizza(testo);
  return CRISI.some((r) => r.test(n));
}

export function eEmergenza(testo: string): boolean {
  const n = normalizza(testo);
  if (eCrisi(testo)) return true;
  if (FARMACO.test(n) && TROPPO.test(n)) return true;
  if (PRESO.test(n) && TROPPO_GENERICO.test(n)) return true;
  return EMERGENZA.some((r) => r.test(n));
}
