// Consigli pratici per i "petali grigi". Ogni consiglio è generico e pratico, mai clinico,
// e porta la fonte ufficiale con la frase citata esattamente (copie in docs/fonti/fiore/).
// Per la terapia i consigli sono SOLO relazionali: mai indicazioni sul farmaco.
import type { PetaloId } from '../core/model';

export type Fonte = { nome: string; url: string };

/** Come parlare di una persona: "Franco ... portagli", "Lucia ... portale". */
export type Riferimento = { nome: string; gli: string; lo: string };

export type Consiglio = {
  id: string;
  petalo: PetaloId;
  /** consiglio per chi sta vicino alla persona */
  perAltri: (r: Riferimento) => string;
  /** consiglio per la persona stessa */
  perSe: string;
  /** frase della fonte, citata parola per parola */
  citazione: string;
  fonte: Fonte;
};

const CREA = 'https://www.crea.gov.it/web/alimenti-e-nutrizione/-/linee-guida-per-una-sana-alimentazione-2018';
const CREA_PDF = 'https://www.crea.gov.it/documents/59764/0/LINEE-GUIDA+DEFINITIVO+%281%29.pdf/3c13ff3d-74dc-88d7-0985-4678aec18537?t=1579191262173';
const EPI_AF = 'https://www.epicentro.iss.it/attivita_fisica/';
const OMS_AF = 'https://www.who.int/news-room/fact-sheets/detail/physical-activity';
const PDA_FARMACI = 'https://www.epicentro.iss.it/passi-argento/dati/farmaci';
const PDA_ISOLAMENTO = 'https://www.epicentro.iss.it/passi-argento/dati/isolamento';

export const CONSIGLI: Consiglio[] = [
  // ---- Frutta e verdura (CREA 2018, cap. 2 «Più frutta e verdura») ----
  {
    id: 'fv-spuntino', petalo: 'fruttaVerdura',
    perAltri: (r) => `Passa da ${r.nome} con una mela o un’arancia da mangiare insieme come merenda.`,
    perSe: 'Tieni una mela o un’arancia sul tavolo: è una merenda già pronta.',
    citazione: 'Scegli frutta e verdura anche come spuntino. […] Tieni mele o arance sulla scrivania, fai una scorta di pomodorini che possono esser un buono spuntino.',
    fonte: { nome: 'CREA, Linee guida per una sana alimentazione 2018, cap. 2 «Più frutta e verdura»', url: CREA_PDF },
  },
  {
    id: 'fv-spesa', petalo: 'fruttaVerdura',
    perAltri: (r) => `Chiedi a ${r.nome} se ${r.gli} serve frutta o verdura di stagione: puoi portargliela tu con la spesa.`,
    perSe: 'Chiedi a chi ti vuole bene di portarti frutta e verdura di stagione con la spesa.',
    citazione: 'Ricorda sempre che per gli anziani è fondamentale rendere accessibile, sia dal punto di vista pratico che economico, la frutta e la verdura anche attraverso consegne a domicilio',
    fonte: { nome: 'CREA, Linee guida per una sana alimentazione 2018, cap. 2 «Più frutta e verdura»', url: CREA_PDF },
  },
  {
    id: 'fv-croccante', petalo: 'fruttaVerdura',
    perAltri: (r) => `Prepara a ${r.nome} un piattino di finocchi, carote o sedano già tagliati, da sgranocchiare.`,
    perSe: 'Taglia un finocchio o una carota e tienili pronti da sgranocchiare.',
    citazione: 'Sgranocchia finocchi crudi o carote, o gambi di sedano anche come snack, sono croccanti e soddisfacenti.',
    fonte: { nome: 'CREA, Linee guida per una sana alimentazione 2018, cap. 2 «Più frutta e verdura»', url: CREA_PDF },
  },
  {
    id: 'fv-colori', petalo: 'fruttaVerdura',
    perAltri: (r) => `Cucina con ${r.nome} un contorno di verdure di colori diversi, scelte tra quelle di stagione.`,
    perSe: 'A pranzo o a cena aggiungi un contorno di verdure di stagione, di colori diversi.',
    citazione: 'Scegli frutta e verdura di colore diverso, privilegiando quella di stagione, perché in genere costa meno ed è più saporita.',
    fonte: { nome: 'CREA, Linee guida per una sana alimentazione 2018, cap. 2 «Più frutta e verdura»', url: CREA_PDF },
  },

  // ---- Acqua (CREA 2018, cap. 4 «Bevi ogni giorno acqua in abbondanza») ----
  {
    id: 'acqua-caraffa', petalo: 'acqua',
    perAltri: (r) => `Porta a ${r.nome} una caraffa d’acqua da tenere in vista sul tavolo, oppure chiama${r.lo} per un bicchiere d’acqua bevuto insieme al telefono.`,
    perSe: 'Tieni una caraffa d’acqua in vista sul tavolo e bevi un bicchiere adesso, anche senza sete.',
    citazione: 'Le persone anziane devono abituarsi a bere frequentemente nell’arco della giornata, durante e al di fuori dei pasti, anche quando non avvertono lo stimolo della sete.',
    fonte: { nome: 'CREA, Linee guida per una sana alimentazione 2018, cap. 4 «Bevi ogni giorno acqua in abbondanza»', url: CREA_PDF },
  },
  {
    id: 'acqua-ricorda', petalo: 'acqua',
    perAltri: (r) => `Fai una telefonata a ${r.nome} e ricorda${r.gli} con affetto di bere un bicchiere d’acqua.`,
    perSe: 'Bevi un bicchiere d’acqua adesso: poco alla volta, spesso, durante la giornata.',
    citazione: 'è ovviamente fondamentale per chi assiste l’anziano di incoraggiarlo a bere ricordandoglielo spesso.',
    fonte: { nome: 'CREA, Linee guida per una sana alimentazione 2018, cap. 4 «Bevi ogni giorno acqua in abbondanza»', url: CREA_PDF },
  },
  {
    id: 'acqua-piccoli-sorsi', petalo: 'acqua',
    perAltri: (r) => `Invita ${r.nome} a bere poca acqua ma spesso: un bicchiere a metà mattina e uno a metà pomeriggio.`,
    perSe: 'Bevi poca acqua ma spesso: un bicchiere a metà mattina e uno a metà pomeriggio.',
    citazione: 'Bevi frequentemente e in piccole quantità.',
    fonte: { nome: 'CREA, Linee guida per una sana alimentazione 2018, cap. 4 «Bevi ogni giorno acqua in abbondanza»', url: CREA_PDF },
  },
  {
    id: 'acqua-rubinetto', petalo: 'acqua',
    perAltri: (r) => `Riempi con ${r.nome} una brocca d’acqua del rubinetto da tenere in frigo, così è sempre pronta.`,
    perSe: 'Riempi una brocca d’acqua del rubinetto: è sicura e controllata, e la trovi sempre pronta.',
    citazione: 'L’equilibrio idrico deve essere mantenuto bevendo essenzialmente acqua, tanto quella del rubinetto quanto quella imbottigliata, entrambe sicure e controllate.',
    fonte: { nome: 'CREA, Linee guida per una sana alimentazione 2018, cap. 4 «Bevi ogni giorno acqua in abbondanza»', url: CREA_PDF },
  },

  // ---- Cereali e legumi (CREA 2018, cap. 3 «Più cereali integrali e legumi») ----
  {
    id: 'cl-pasta-fagioli', petalo: 'cerealiLegumi',
    perAltri: (r) => `Proponi a ${r.nome} un piatto della tradizione da cucinare o mangiare insieme: pasta e fagioli, pasta e ceci, riso e piselli.`,
    perSe: 'Per pranzo o cena scegli un piatto della tradizione: pasta e fagioli, pasta e ceci o riso e piselli.',
    citazione: 'Molte ricette della tradizione alimentare italiana vedono poi l’accoppiata tra alimenti a base di cereali e legumi: pasta e fagioli, pasta e ceci, riso e piselli sono solo pochi degli esempi possibili.',
    fonte: { nome: 'CREA, Linee guida per una sana alimentazione 2018, cap. 3 «Più cereali integrali e legumi»', url: CREA_PDF },
  },
  {
    id: 'cl-legumi', petalo: 'cerealiLegumi',
    perAltri: (r) => `Porta a ${r.nome} una zuppa di lenticchie o di ceci, oppure cucinatela insieme.`,
    perSe: 'Oggi prova fagioli, ceci o lenticchie: anche in una zuppa calda.',
    citazione: 'Aumenta il consumo di legumi (fagioli, ceci e lenticchie) sia freschi che secchi alternandoli alle fonti di proteine animali',
    fonte: { nome: 'CREA, Linee guida per una sana alimentazione 2018, cap. 3 «Più cereali integrali e legumi»', url: CREA_PDF },
  },
  {
    id: 'cl-minestra', petalo: 'cerealiLegumi',
    perAltri: (r) => `Prepara con ${r.nome} una minestra con orzo o farro: si può fare in tanti e mangiare in compagnia.`,
    perSe: 'Una minestra con orzo o farro è un buon modo per mettere i cereali nel piatto.',
    citazione: 'anche i prodotti in chicchi, quali grano, farro, avena, orzo, ecc., che si usano in zuppe e minestre, possono dare un importante contributo alla quota di cereali integrali da consumare ogni giorno.',
    fonte: { nome: 'CREA, Linee guida per una sana alimentazione 2018, cap. 3 «Più cereali integrali e legumi»', url: CREA_PDF },
  },
  {
    id: 'cl-pane', petalo: 'cerealiLegumi',
    perAltri: (r) => `Passando dal forno, porta a ${r.nome} del pane, meglio se integrale.`,
    perSe: 'A tavola non dimenticare pane, pasta o riso, meglio se integrali.',
    citazione: 'Consuma regolarmente pane, pasta, riso ed altri cereali (meglio se integrali), evitando di aggiungere troppi condimenti grassi.',
    fonte: { nome: 'CREA, Linee guida per una sana alimentazione 2018, cap. 3 «Più cereali integrali e legumi»', url: CREA_PDF },
  },

  // ---- Movimento (OMS 2020 tramite ISS/EpiCentro e scheda OMS) ----
  {
    id: 'mov-passeggiata', petalo: 'movimento',
    perAltri: (r) => `Chiedi a ${r.nome} se ha voglia di fare due passi insieme, anche solo intorno all’isolato.`,
    perSe: 'Fai due passi, anche solo intorno a casa o sul pianerottolo: ogni movimento conta.',
    citazione: 'any amount of physical activity is better than none; all physical activity counts',
    fonte: { nome: 'OMS, scheda «Physical activity» (Linee guida OMS 2020)', url: OMS_AF },
  },
  {
    id: 'mov-equilibrio', petalo: 'movimento',
    perAltri: (r) => `Fai con ${r.nome} qualche esercizio semplice di equilibrio, tenendosi a una sedia stabile o al tavolo, magari in videochiamata.`,
    perSe: 'Tenendoti allo schienale di una sedia stabile, fai qualche esercizio semplice di equilibrio.',
    citazione: 'Anziani (dai 65 anni in poi): come per gli adulti (18-64 anni), e in più dovrebbero eseguire, almeno tre giorni a settimana, attività fisica multicomponente differenziata per migliorare l’equilibrio e attività di rafforzamento a intensità moderata o superiore, per aumentare la capacità funzionale e prevenire le cadute accidentali.',
    fonte: { nome: 'ISS EpiCentro, «Attività fisica» (Linee guida OMS 2020)', url: EPI_AF },
  },
  {
    id: 'mov-casa', petalo: 'movimento',
    perAltri: (r) => `Proponi a ${r.nome} di fare insieme qualche lavoretto in casa o nell’orto: anche questo è movimento.`,
    perSe: 'Anche annaffiare le piante, sistemare casa o curare l’orto è movimento.',
    citazione: 'include le attività che vengono praticate nella vita di ogni giorno sia durante il lavoro che nel tempo libero, i lavori domestici, gli spostamenti abituali a piedi o in bicicletta',
    fonte: { nome: 'ISS EpiCentro, «Attività fisica» (Linee guida OMS 2020)', url: EPI_AF },
  },
  {
    id: 'mov-sedentario', petalo: 'movimento',
    perAltri: (r) => `Chiama ${r.nome} e proponi${r.gli} di alzarsi e camminare per casa mentre parlate al telefono.`,
    perSe: 'Se sei seduto da tanto, alzati e cammina un po’ per casa.',
    citazione: 'ogni persona è incoraggiata a limitare la quantità di tempo trascorso in comportamenti sedentari',
    fonte: { nome: 'ISS EpiCentro, «Attività fisica» (Linee guida OMS 2020)', url: EPI_AF },
  },

  // ---- Terapia: SOLO relazione, mai indicazioni sul farmaco ----
  {
    id: 'ter-chiama', petalo: 'terapia',
    perAltri: (r) => `Chiama ${r.nome} per ricordar${r.gli} con affetto ciò che ha scritto il medico. Per ogni dubbio, il riferimento è il suo medico o il farmacista.`,
    perSe: 'Rileggi con calma ciò che ha scritto il tuo medico. Per ogni dubbio chiama il tuo medico o il farmacista.',
    citazione: 'Assumere i farmaci nel modo corretto e solo quando sono veramente necessari è molto importante.',
    fonte: { nome: 'ISS EpiCentro, Passi d’Argento, «Uso dei farmaci»', url: PDA_FARMACI },
  },
  {
    id: 'ter-leggere', petalo: 'terapia',
    perAltri: (r) => `Fai una telefonata a ${r.nome} e, se ${r.gli} fa piacere, leggete insieme il foglio del medico. Ogni dubbio va chiesto al medico o al farmacista.`,
    perSe: 'Se ti fa piacere, chiedi a qualcuno di leggere con te il foglio del medico. Ogni dubbio va chiesto al medico o al farmacista.',
    citazione: 'Quando è stata l’ultima volta che il suo Medico di famiglia ha controllato con lei le sue medicine, cioè se prende le medicine giuste, negli orari giusti e nelle quantità giuste?',
    fonte: { nome: 'ISS EpiCentro, Passi d’Argento, «Uso dei farmaci»', url: PDA_FARMACI },
  },
  {
    id: 'ter-chiacchiera', petalo: 'terapia',
    perAltri: (r) => `Passa a salutare ${r.nome} o fate due chiacchiere al telefono: è un buon momento per chieder${r.gli} se ha seguito ciò che ha scritto il medico.`,
    perSe: 'Fai due chiacchiere al telefono con chi ti vuole bene: insieme è più facile ricordare ciò che ha scritto il medico.',
    citazione: 'possibilità di fare 4 chiacchiere al telefono o di persona con qualcuno',
    fonte: { nome: 'ISS EpiCentro, Passi d’Argento, «Isolamento sociale»', url: PDA_ISOLAMENTO },
  },
];

export const FONTI_FIORE: Fonte[] = [
  { nome: 'CREA, Linee guida per una sana alimentazione 2018 (pagina)', url: CREA },
  { nome: 'CREA, Linee guida per una sana alimentazione 2018 (PDF)', url: CREA_PDF },
  { nome: 'ISS EpiCentro, Attività fisica', url: EPI_AF },
  { nome: 'OMS, Physical activity (scheda)', url: OMS_AF },
  { nome: 'ISS EpiCentro, Passi d’Argento: uso dei farmaci', url: PDA_FARMACI },
  { nome: 'ISS EpiCentro, Passi d’Argento: isolamento sociale', url: PDA_ISOLAMENTO },
];

export const consigliPer = (p: PetaloId) => CONSIGLI.filter((c) => c.petalo === p);
