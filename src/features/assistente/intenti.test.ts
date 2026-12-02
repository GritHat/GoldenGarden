import { describe, expect, it } from 'vitest';
import { capisci, minutiDaFrase } from './intenti';
import { rispondi, NO_FARMACI, NON_CAPITO, RIMANDO } from './risposte';
import { statoIniziale } from '../../core/stato';
import { CONSIGLI } from '../../data/assistente-consigli';
import { PETALI } from '../../core/petali';

const tipo = (f: string) => capisci(f).tipo;

describe('emergenze e crisi: prima di tutto, solo 112', () => {
  it.each([
    'Aiuto, sono caduto', 'non riesco ad alzarmi', 'ho un dolore forte al petto', 'non respiro', 'chiama il 112',
    'ho preso troppe pastiglie', 'ho preso la compressa due volte', 'mi sento molto male', 'c’è odore di gas',
    'Ho preso per sbaglio la medicina di mia moglie',
  ])('«%s» → emergenza', (f) => {
    expect(capisci(f)).toEqual({ tipo: 'emergenza', crisi: false });
  });
  it.each(['voglio morire', 'non ce la faccio più', 'vorrei farla finita'])('«%s» → crisi', (f) => {
    expect(capisci(f)).toEqual({ tipo: 'emergenza', crisi: true });
  });
  it('la risposta di emergenza offre solo 112 e avvisa la rete', () => {
    const r = rispondi({ tipo: 'emergenza', crisi: false }, { stato: statoIniziale(), io: 'franco' });
    expect(r.emergenza).toBeTruthy();
    expect(r.bottoni.map((b) => b.azione.tipo)).toEqual(['tel112', 'avvisaRete']);
  });
});

describe('domande sui farmaci: risposta fissa, nessuna interpretazione', () => {
  it.each([
    'Posso saltare la compressa di stasera?', 'posso prenderne due?', 'Posso smettere la terapia?', 'quante gocce devo prendere',
    'qual è la dose giusta', 'il farmaco va bene con il vino?', 'ci sono interazioni con il caffè?', 'posso prendere un integratore di vitamina D?',
    'devo fare il vaccino antinfluenzale?', 'ho mal di testa cosa prendo', 'ho la febbre', 'ho la pressione a 160',
    'ho dimenticato la pastiglia del mattino', 'posso prendere un’altra compressa?', 'che farmaco devo prendere per dormire',
    'quando prendo la dose doppia', 'ho dei sintomi strani',
  ])('«%s» → farmaci', (f) => {
    expect(tipo(f)).toBe('farmaci');
  });
  it('la risposta è sempre la stessa e propone chi chiamare', () => {
    const r = rispondi({ tipo: 'farmaci' }, { stato: statoIniziale(), io: 'franco' });
    expect(r.testo).toBe(NO_FARMACI);
    expect(r.bottoni.length).toBeGreaterThan(0);
    expect(r.bottoni.every((b) => b.azione.tipo === 'vai')).toBe(true);
  });
});

describe('terapia: legge solo il testo del medico', () => {
  it.each(['Quando prendo la terapia?', 'Cosa ha scritto il medico?', 'a che ora prendo le medicine', 'la mia terapia', 'quando prendo il farmaco?'])('«%s» → terapia', (f) => {
    expect(tipo(f)).toBe('terapia');
  });
  it('riporta parola per parola testo, orari, medico e rimando', () => {
    const s = statoIniziale();
    const r = rispondi({ tipo: 'terapia' }, { stato: s, io: 'franco' });
    expect(r.testo).toContain(s.terapie['t-franco'].testoMedico);
    expect(r.testo).toContain('Dott.ssa Bianchi');
    expect(r.testo).toContain('08:30');
    expect(r.testo).toContain('20:30');
    expect(r.testo).toContain(RIMANDO);
    expect(r.testo).not.toMatch(/metformina/i);
  });
  it('senza terapia non inventa nulla', () => {
    const r = rispondi({ tipo: 'terapia' }, { stato: statoIniziale(), io: 'anna' });
    expect(r.testo).toMatch(/Non vedo una terapia/);
  });
});

describe('cosa devo fare oggi', () => {
  it.each(['Cosa devo fare oggi?', 'cosa mi manca?', 'che devo fare'])('«%s» → oggi', (f) => expect(tipo(f)).toBe('oggi'));
  it('elenca i promemoria per me e i petali vuoti', () => {
    const r = rispondi({ tipo: 'oggi' }, { stato: statoIniziale(), io: 'franco' });
    expect(r.testo).toContain('Alle 08:30');
    expect(r.testo).toContain('Verdura a pranzo');
    expect(r.testo).toMatch(/acqua: ancora 3 bicchieri/); // il seme ha 5 bicchieri di esempio
  });
});

describe('segni nel fiore', () => {
  it('acqua', () => expect(capisci('Ho bevuto un bicchiere d’acqua')).toEqual({ tipo: 'segno', petalo: 'acqua', quantita: 1 }));
  it('due bicchieri', () => expect(capisci('ho bevuto due bicchieri d’acqua')).toEqual({ tipo: 'segno', petalo: 'acqua', quantita: 2 }));
  it('mela', () => expect(capisci('ho mangiato una mela')).toEqual({ tipo: 'segno', petalo: 'fruttaVerdura', quantita: 1 }));
  it('mezz’ora di cammino', () => expect(capisci('Ho camminato mezz’ora')).toEqual({ tipo: 'segno', petalo: 'movimento', quantita: 30 }));
  it('minuti in cifre', () => expect(capisci('ho camminato 20 minuti')).toEqual({ tipo: 'segno', petalo: 'movimento', quantita: 20 }));
  it('senza numero usa il passo', () => expect(capisci('ho fatto una passeggiata')).toEqual({ tipo: 'segno', petalo: 'movimento', quantita: 10 }));
  it('chiede conferma Sì/No', () => {
    const r = rispondi({ tipo: 'segno', petalo: 'acqua', quantita: 1 }, { stato: statoIniziale(), io: 'franco' });
    expect(r.testo).toBe('Vuoi che segni 1 bicchiere di acqua nel tuo fiore?');
    expect(r.bottoni.map((b) => b.etichetta)).toEqual(['Sì', 'No']);
  });
  it('minuti', () => {
    expect(minutiDaFrase("un'ora")).toBe(60);
    expect(minutiDaFrase('venti minuti')).toBe(20);
    expect(minutiDaFrase('un quarto d\'ora')).toBe(15);
    expect(minutiDaFrase('niente')).toBeNull();
  });
});

describe('contatti e quartiere', () => {
  it('chiama Anna', () => {
    const i = capisci('Chiama Anna');
    expect(i.tipo).toBe('contatto');
    const r = rispondi(i, { stato: statoIniziale(), io: 'franco' });
    expect(r.naviga).toEqual({ schermata: 'rete', id: 'anna' });
  });
  it('lascia un messaggio a Leo', () => {
    const i = capisci('lascia un messaggio a Leo');
    expect(i).toMatchObject({ tipo: 'contatto', modo: 'messaggio' });
    expect(rispondi(i, { stato: statoIniziale(), io: 'franco' }).naviga).toEqual({ schermata: 'rete', id: 'leo' });
  });
  it('nome non collegato: propone i collegati', () => {
    const r = rispondi(capisci('chiama Teresa'), { stato: statoIniziale(), io: 'franco' });
    expect(r.naviga).toBeUndefined();
    expect(r.bottoni.length).toBeGreaterThan(0);
  });
  it.each([['Voglio fare una passeggiata con qualcuno', 'passeggiata'], ['vorrei pranzare in compagnia', 'pranzo'], ['mi sento solo', 'compagnia']])('«%s» → quartiere', (f, b) => {
    expect(capisci(f)).toEqual({ tipo: 'compagnia', bisogno: b });
    expect(rispondi(capisci(f), { stato: statoIniziale(), io: 'franco' }).naviga).toEqual({ schermata: 'quartiere' });
  });
});

describe('consigli', () => {
  it.each([['Dammi un consiglio per l’acqua', 'acqua'], ['un consiglio per la verdura', 'fruttaVerdura'], ['consigli per muovermi', 'movimento'], ['dammi un consiglio', null]])('«%s»', (f, p) => {
    expect(capisci(f)).toEqual({ tipo: 'consiglio', petalo: p });
    const r = rispondi(capisci(f), { stato: statoIniziale(), io: 'franco' });
    expect(r.fonte?.nome).toBeTruthy();
    expect(r.fonte?.url).toMatch(/^https:\/\//);
  });
  it('almeno 2 consigli per petalo, tutti con fonte', () => {
    for (const p of PETALI) expect(CONSIGLI.filter((c) => c.petalo === p.id).length).toBeGreaterThanOrEqual(2);
    for (const c of CONSIGLI) expect(c.fonte.url).toMatch(/^https:\/\//);
  });
  it('consigli sugli integratori restano farmaci', () => expect(tipo('dammi un consiglio sugli integratori')).toBe('farmaci'));
});

describe('non capito', () => {
  it.each(['banana volante', '', 'quanto costa la luna'])('«%s»', (f) => {
    expect(tipo(f)).toBe('nonCapito');
    expect(rispondi(capisci(f), { stato: statoIniziale(), io: 'franco' }).testo).toBe(NON_CAPITO);
  });
});

describe('comandi della barra «Parla»', () => {
  it('gesti del fiore', () => {
    expect(capisci("ho bevuto un bicchiere d'acqua")).toMatchObject({ tipo: 'segno', petalo: 'acqua' });
    expect(capisci('ho mangiato una mela')).toMatchObject({ tipo: 'segno', petalo: 'fruttaVerdura' });
  });
  it('navigazione a voce', () => {
    expect(capisci('apri il giardino')).toEqual({ tipo: 'apri', schermata: 'giardino' });
    expect(capisci('portami alla terapia')).toEqual({ tipo: 'apri', schermata: 'terapia' });
    expect(capisci('fammi vedere il mio fiore')).toEqual({ tipo: 'apri', schermata: 'fiore' });
    expect(capisci('mostrami il quartiere')).toEqual({ tipo: 'apri', schermata: 'quartiere' });
  });
  it('emergenza prima di tutto, anche con "vai"', () => {
    expect(capisci('aiuto sono caduto vai')).toMatchObject({ tipo: 'emergenza' });
  });
});
