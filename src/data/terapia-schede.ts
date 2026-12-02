// «Capire a cosa serve»: sintesi in parole semplici estratte SOLO dal foglio illustrativo ufficiale
// pubblicato da AIFA (Banca Dati Farmaci) per un medicinale EQUIVALENTE a base del principio attivo.
//
// Regole:
// - ogni frase semplice ha la sua `citazione`: l'estratto esatto del foglio illustrativo da cui deriva;
// - nelle citazioni il nome del medicinale è sostituito da «[medicinale a base di <principio attivo>]»
//   (nessun nome commerciale); il resto è testo ufficiale parola per parola;
// - niente posologia, dosi, «come prendere» o interazioni da gestire da soli: per quelle si rimanda
//   al medico o al farmacista;
// - i PDF scaricati e il testo estratto con pdftotext sono in docs/fonti/terapia/.
// La corrispondenza citazione ↔ testo ufficiale è controllata da src/features/terapia/schede.test.ts.

export type FraseFonte = {
  /** frase semplice mostrata e letta ad alta voce */
  testo: string;
  /** estratto esatto del foglio illustrativo (con il nome del medicinale sostituito) */
  citazione: string;
};

export type SchedaTerapia = {
  principioAttivo: string;
  fonte: {
    nome: string;
    url: string;
    /** data in cui AIFA ha reso disponibile il documento (riportata nel PDF) */
    data: string;
    /** copia locale del PDF e del testo estratto */
    file: string;
  };
  aCosaServe: FraseFonte[];
  avvertenze: FraseFonte[];
  /** true se il foglio non è stato scaricato o la sintesi non è stata controllata sulla fonte */
  daVerificare?: boolean;
};

export const CHIUSURA_SCHEDA = 'Per qualsiasi dubbio chiedi al tuo medico o al farmacista. In emergenza chiama il 112.';

/** Segnaposto usato al posto del nome commerciale nelle citazioni. */
export const segnaposto = (principio: string) => `[medicinale a base di ${principio}]`;

const API = 'https://api.aifa.gov.it/aifa-bdf-eif-be/1.0.0/organizzazione';

const NON_DARLO: FraseFonte = {
  testo: 'È stato prescritto solo per te: non darlo ad altre persone.',
  citazione: 'Questo medicinale è stato prescritto soltanto per lei. Non lo dia ad altre persone, anche se i sintomi della malattia sono uguali ai suoi, perché potrebbe essere pericoloso.',
};

export const SCHEDE: Record<string, SchedaTerapia> = {
  metformina: {
    principioAttivo: 'metformina',
    fonte: {
      nome: 'AIFA, Banca Dati Farmaci · foglio illustrativo di un medicinale equivalente a base di metformina (AIC 045018)',
      url: `${API}/2812/farmaci/045018/stampati?ts=FI`,
      data: '06/02/2026',
      file: 'docs/fonti/terapia/foglio-illustrativo-metformina-aic045018.pdf',
    },
    aCosaServe: [
      {
        testo: 'È un medicinale che si usa per curare il diabete.',
        citazione: '[medicinale a base di metformina] contiene metformina, un medicinale per trattare il diabete.',
      },
      {
        testo: 'Aiuta a portare lo zucchero nel sangue (il glucosio) a un livello il più normale possibile.',
        citazione: '[medicinale a base di metformina] aiuta ad abbassare il glucosio nel sangue portandolo a un livello che sia il più normale possibile.',
      },
      {
        testo: 'Si usa nel diabete di tipo 2, quando il cibo giusto e il movimento da soli non sono bastati.',
        citazione: '[medicinale a base di metformina] è usato per trattare pazienti con diabete di tipo 2 (chiamato anche “diabete non insulino-dipendente”) quando la dieta e l’esercizio fisico da soli non sono stati sufficienti a controllare i livelli di glucosio nel sangue.',
      },
      {
        testo: 'Non prende il posto di uno stile di vita sano: continua a seguire i consigli del medico su cibo e movimento.',
        citazione: '[medicinale a base di metformina] non può sostituire i benefici di uno stile di vita sano. Continui a seguire tutti i consigli sulla dieta che le ha dato il medico e faccia regolarmente esercizio fisico.',
      },
    ],
    avvertenze: [
      {
        testo: 'Il medico controllerà come funzionano i reni, almeno una volta all’anno.',
        citazione: 'Il medico inoltre controllerà almeno una volta all’anno come funzionano i suoi reni.',
      },
      {
        testo: 'Prima di una radiografia con un liquido di contrasto iniettato, o prima di un’operazione, avvisa il medico: decide lui cosa fare con questo medicinale.',
        citazione: 'Il medico deciderà quando deve interrompere e quando deve riprendere il trattamento con [medicinale a base di metformina].',
      },
      {
        testo: 'Evita di bere troppo alcol mentre lo prendi.',
        citazione: 'Eviti il consumo eccessivo di alcol durante il trattamento con [medicinale a base di metformina] poiché questo può aumentare il rischio di acidosi lattica (vedere paragrafo “Avvertenze e precauzioni”).',
      },
      {
        testo: 'Di’ al medico o al farmacista tutti gli altri medicinali che prendi, anche quelli senza ricetta.',
        citazione: 'Informi il medico o il farmacista se sta assumendo o ha recentemente assunto qualsiasi altro medicinale, compresi quelli senza prescrizione medica.',
      },
      NON_DARLO,
    ],
  },

  ramipril: {
    principioAttivo: 'ramipril',
    fonte: {
      nome: 'AIFA, Banca Dati Farmaci · foglio illustrativo di un medicinale equivalente a base di ramipril (AIC 037439)',
      url: `${API}/1561/farmaci/037439/stampati?ts=FI`,
      data: '21/11/2026',
      file: 'docs/fonti/terapia/foglio-illustrativo-ramipril-aic037439.pdf',
    },
    aCosaServe: [
      {
        testo: 'È un medicinale per la pressione alta del sangue.',
        citazione: 'per trattare la pressione alta del sangue (ipertensione);',
      },
      {
        testo: 'Aiuta i vasi sanguigni, i tubicini dove scorre il sangue, a rilassarsi e ad allargarsi.',
        citazione: 'rilassando e allargando i suoi vasi sanguigni;',
      },
      {
        testo: 'Aiuta il cuore a spingere il sangue in tutto il corpo.',
        citazione: 'facilitando il suo cuore nel pompare il sangue in circolo nel corpo.',
      },
      {
        testo: 'Serve anche a ridurre il rischio di un attacco di cuore o di un ictus.',
        citazione: 'per ridurre il rischio di un attacco cardiaco o di un ictus;',
      },
    ],
    avvertenze: [
      {
        testo: 'L’alcol insieme a questo medicinale può far girare la testa. Quanto puoi berne lo decide il medico: chiediglielo.',
        citazione: 'Bere bevande alcoliche insieme a [medicinale a base di ramipril] può provocare sensazione di vertigini o di stordimento. Se vuole sapere quanto alcol bere quando sta prendendo [medicinale a base di ramipril] ne discuta con il medico,',
      },
      {
        testo: 'Prima di un’anestesia, anche dal dentista, avvisa il medico.',
        citazione: 'se sta per subire un\'anestesia. Questa può essere somministrata per un intervento chirurgico o un intervento ai denti.',
      },
      {
        testo: 'Il medico può controllare ogni tanto i reni, la pressione e i sali nel sangue, come il potassio.',
        citazione: 'Il medico può controllare la sua funzionalità renale, la pressione del sangue, e la quantità di elettroliti (ad esempio il potassio) nel sangue a intervalli regolari.',
      },
      {
        testo: 'Di’ al medico o al farmacista tutti gli altri medicinali che prendi.',
        citazione: 'Informi il medico o il farmacista se sta assumendo, ha recentemente assunto o potrebbe assumere qualsiasi altro medicinale.',
      },
      NON_DARLO,
    ],
  },

  amlodipina: {
    principioAttivo: 'amlodipina',
    fonte: {
      nome: 'AIFA, Banca Dati Farmaci · foglio illustrativo di un medicinale equivalente a base di amlodipina (AIC 037479)',
      url: `${API}/1561/farmaci/037479/stampati?ts=FI`,
      data: '15/12/2018',
      file: 'docs/fonti/terapia/foglio-illustrativo-amlodipina-aic037479.pdf',
    },
    aCosaServe: [
      {
        testo: 'È un medicinale per la pressione alta e per un tipo di dolore al petto che si chiama angina.',
        citazione: '[medicinale a base di amlodipina] viene usata per trattare la pressione alta (ipertensione) o un certo tipo di dolore toracico detto angina,',
      },
      {
        testo: 'Fa rilassare i vasi sanguigni, così il sangue scorre più facilmente.',
        citazione: 'Nei pazienti con pressione sanguigna elevata questo farmaco agisce facendo rilassare i vasi sanguigni in modo che il sangue possa defluire più facilmente.',
      },
      {
        testo: 'Non toglie subito il dolore al petto dovuto all’angina.',
        citazione: 'Questo farmaco non determina un sollievo immediato dal dolore toracico dovuto all\'angina.',
      },
    ],
    avvertenze: [
      {
        testo: 'Non bere succo di pompelmo mentre prendi questo medicinale.',
        citazione: 'Le persone che assumono [medicinale a base di amlodipina] non devono bere succo di pompelmo.',
      },
      {
        testo: 'Può avere effetti sulla capacità di guidare o di usare macchinari: se hai dubbi, chiedi al medico.',
        citazione: '[medicinale a base di amlodipina] può avere un effetto sulla capacità di guidare veicoli o di usare macchinari.',
      },
      {
        testo: 'Di’ al medico o al farmacista tutti gli altri medicinali che prendi.',
        citazione: 'Informi il medico o il farmacista se sta assumendo, ha recentemente assunto o potrebbe assumere qualsiasi altro medicinale.',
      },
      NON_DARLO,
    ],
  },

  atorvastatina: {
    principioAttivo: 'atorvastatina',
    fonte: {
      nome: 'AIFA, Banca Dati Farmaci · foglio illustrativo di un medicinale equivalente a base di atorvastatina (AIC 040908)',
      url: `${API}/2129/farmaci/040908/stampati?ts=FI`,
      data: '13/01/2023',
      file: 'docs/fonti/terapia/foglio-illustrativo-atorvastatina-aic040908.pdf',
    },
    aCosaServe: [
      {
        testo: 'Fa parte delle «statine», medicinali che regolano i grassi nel sangue.',
        citazione: '[medicinale a base di atorvastatina] appartiene alla classe di medicinali denominati statine, che regolano i livelli di lipidi (grassi).',
      },
      {
        testo: 'Serve ad abbassare i grassi nel sangue, come il colesterolo, quando l’alimentazione e lo stile di vita non sono bastati.',
        citazione: '[medicinale a base di atorvastatina] viene utilizzato per ridurre i livelli di lipidi nel sangue, noti come colesterolo e trigliceridi, quando una dieta a basso contenuto di grassi e modifiche negli stili di vita non hanno avuto successo.',
      },
      {
        testo: 'Mentre lo prendi, continua con l’alimentazione indicata per abbassare il colesterolo.',
        citazione: 'Durante il trattamento deve proseguire una dieta standard per ridurre il colesterolo.',
      },
    ],
    avvertenze: [
      {
        testo: 'Non bere più di uno o due piccoli bicchieri di succo di pompelmo al giorno.',
        citazione: 'Non deve bere più di uno o due piccoli bicchieri al giorno di succo di pompelmo perché quantità elevate di succo di pompelmo possono alterare gli effetti di [medicinale a base di atorvastatina].',
      },
      {
        testo: 'Evita di bere troppo alcol mentre lo prendi.',
        citazione: 'Eviti di bere quantità troppo elevate di alcol quando assume questo medicinale.',
      },
      {
        testo: 'Se senti i muscoli deboli per molto tempo, dillo al medico o al farmacista.',
        citazione: 'Inoltre, informi il medico o il farmacista se ha una debolezza muscolare costante.',
      },
      {
        testo: 'Di’ al medico o al farmacista tutti gli altri medicinali che prendi.',
        citazione: 'Informi il medico o il farmacista se sta assumendo, ha recentemente assunto o potrebbe assumere qualsiasi altro medicinale.',
      },
      NON_DARLO,
    ],
  },
};

/** Scheda per un principio attivo scritto liberamente ("Metformina ", "ramipril"). */
export function schedaPer(principio?: string): SchedaTerapia | undefined {
  if (!principio) return undefined;
  const k = principio.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  return SCHEDE[k];
}
