// Quartiere: con un solo tocco chi vive solo trova vicini che hanno voglia della stessa cosa.
// Fili d'oro tra le case, inviti grandi e chiari, e quando la connessione è stabile ci si aggiunge a vicenda alla rete.
import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useMemo, useState } from 'react';
import { useRete } from '../../core/rete';
import { useIo } from '../../core/io';
import { parla } from '../../core/voce';
import type { Bisogno, Id, Persona, Stato } from '../../core/model';
import { BISOGNI, BISOGNI_SEMPLICI, LUOGHI, ORDINE_BISOGNI, QUANDO, type LuogoId } from '../../data/quartiere-luoghi';
import { Mappa, type AbbinamentoMappa, type CartelloMappa, type FiloMappa } from './Mappa';
import {
  EXTRA_CHIUSI, EXTRA_RETE, aggiungiAllaRete, avantiVeloce, cercaCompagnia, chiaveCoppia, chiudiMomento, ciSiamoVisti, ciSono,
  filoQuartiere, idIncontro, incontriCoppia, incontriVisti, nonPosso, ricominciaDemo, rivediamoci, ritira, seminaDemo, stabile,
  type IncontroQ, type RichiestaQ,
} from './logica';

const parametri = new URLSearchParams(location.search);
const DEMO = parametri.get('demo') === '1';
const PIENO = parametri.get('pieno') === '1';

function Icona({ d, size = 40 }: { d: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}

function Volto({ p, size = 56 }: { p?: Persona; size?: number }) {
  return (
    <span className="inline-flex shrink-0 rounded-full items-center justify-center font-bold text-notte-900 shadow-[0_0_24px_rgba(255,211,110,0.45)]"
      style={{ width: size, height: size, background: p?.colore ?? '#FFD36E', fontSize: size * 0.45 }} aria-hidden>{p?.nome[0] ?? '?'}</span>
  );
}

/** Due volti uniti da un filo d'oro. */
function Coppia({ a, b, spesso = false }: { a?: Persona; b?: Persona; spesso?: boolean }) {
  return (
    <div className="flex items-center" aria-hidden>
      <Volto p={a} />
      <svg width="76" height="40" viewBox="0 0 76 40" className="-mx-1">
        <motion.path d="M 2 26 Q 38 0 74 26" fill="none" stroke="#FFD36E" strokeWidth={spesso ? 6 : 3} strokeLinecap="round"
          initial={{ pathLength: 0 } as never} animate={{ pathLength: 1 } as never} transition={{ duration: 1.2 }} />
        <circle r={4} fill="#FFF6D8"><animateMotion dur="2s" repeatCount="indefinite" path="M 2 26 Q 38 0 74 26" keyPoints="0;1;0" keyTimes="0;0.5;1" calcMode="linear" /></circle>
      </svg>
      <Volto p={b} />
    </div>
  );
}

type Scheda =
  | { k: 'abbinamento'; altro: Id; richiesta: RichiestaQ }
  | { k: 'incontro'; altro: Id; incontro: IncontroQ };

const nomeDi = (s: Stato, id: Id) => s.persone[id]?.nome ?? 'Un vicino';
const capo = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

export function SchermataQuartiere() {
  const { stato, modo } = useRete();
  const io = useIo();
  const me = io ? stato.persone[io] : undefined;
  const semplice = !!me?.semplice && !PIENO;
  const [quando, setQuando] = useState('giovedì mattina');
  const [messaggio, setMessaggio] = useState<string | null>(null);
  const [ora, setOra] = useState(() => Date.now());

  // dati di partenza della demo, solo quando lo stato condiviso è arrivato
  useEffect(() => {
    if (modo === 'connessione') return;
    const t = setTimeout(seminaDemo, 900);
    return () => clearTimeout(t);
  }, [modo]);
  // orologio lento: spegne la "scia" dei fili appena nati
  useEffect(() => { const t = setInterval(() => setOra(Date.now()), 4000); return () => clearInterval(t); }, []);

  const d = useMemo(() => {
    if (!io) return null;
    const richieste = Object.values(stato.richieste) as RichiestaQ[];
    const incontri = Object.values(stato.incontri) as IncontroQ[];
    const attivi = incontri.filter((i) => !i.visto && !i.annullato);

    const schede: Scheda[] = [];
    for (const i of attivi.filter((i) => i.persone.includes(io)).sort((a, b) => b.at - a.at)) schede.push({ k: 'incontro', altro: i.persone.find((p) => p !== io)!, incontro: i });
    for (const r of richieste.filter((r) => r.persona === io && r.stato === 'abbinata' && r.con?.[0])) {
      if (stato.incontri[idIncontro(r)]) continue;
      schede.push({ k: 'abbinamento', altro: r.con![0], richiesta: r });
    }

    const abb = new Map<string, AbbinamentoMappa>();
    for (const r of richieste.filter((r) => r.stato === 'abbinata' && r.con?.[0])) {
      const k = chiaveCoppia(r.persona, r.con![0]);
      if (!abb.has(k)) abb.set(k, { id: `ab-${k}`, a: r.persona, b: r.con![0], confermato: false });
    }
    for (const i of attivi) {
      const k = chiaveCoppia(i.persone[0], i.persone[1]);
      abb.set(k, { id: `ab-${k}`, a: i.persone[0], b: i.persone[1], confermato: i.persone.every((p) => i.confermato.includes(p)) });
    }

    const amici = Object.values(stato.fili)
      .filter((f) => f.origine === 'quartiere' && (f.a === io || f.b === io))
      .map((f) => ({ filo: f, altro: f.a === io ? f.b : f.a }))
      .map((x) => ({ ...x, visti: incontriVisti(stato, io, x.altro), stabile: stabile(stato, io, x.altro), attivo: attivi.some((i) => i.persone.includes(x.altro) && i.persone.includes(io)) }))
      .sort((a, b) => b.filo.creato - a.filo.creato);

    const momento = amici.find((a) => a.visti >= 1 && a.stabile && !stato.extra[EXTRA_CHIUSI]?.[`${io}>${a.altro}`]);
    const stabili = amici.filter((a) => a.visti >= 1 && a.stabile).map((a) => ({ a: io, b: a.altro }));

    const aperte = richieste.filter((r) => r.stato === 'aperta');
    const mieAperte = aperte.filter((r) => r.persona === io);
    const cartelli: CartelloMappa[] = aperte.filter((r) => r.persona !== io).map((r) => ({ persona: r.persona, testo: `cerca: ${BISOGNI[r.bisogno].breve} · ${r.quando}` }));
    if (mieAperte[0]) cartelli.push({ persona: io, testo: `cerchi: ${BISOGNI[mieAperte[0].bisogno].breve}` });

    const luoghi = new Set<LuogoId>();
    for (const s of schede) luoghi.add(BISOGNI[s.k === 'incontro' ? s.incontro.bisogno : s.richiesta.bisogno].luogo);
    for (const r of mieAperte) luoghi.add(BISOGNI[r.bisogno].luogo);
    if (!semplice) for (const i of attivi) luoghi.add(BISOGNI[i.bisogno].luogo);

    const fili: FiloMappa[] = Object.values(stato.fili)
      .filter((f) => f.origine === 'quartiere' && !stabili.some((s) => chiaveCoppia(s.a, s.b) === chiaveCoppia(f.a, f.b)))
      .map((f) => ({ id: f.id, a: f.a, b: f.b, forza: f.forza, nuovo: f.creato > 0 && ora - f.creato < 12000 }));

    const fuoco = momento ? [io, momento.altro] : schede[0] ? [io, schede[0].altro] : semplice ? [io] : [];
    return { schede, abbinamenti: [...abb.values()], amici, momento, stabili, mieAperte, cartelli, luoghi: [...luoghi], fili, fuoco };
  }, [stato, io, semplice, ora]);

  if (!io || !me || !d) return null;

  // tocco sulla spilla di chi propone un'attività: scheda grande per accettare con un tocco
  const [proposta, setProposta] = useState<Id | null>(null);
  const richiestaDi = (id: Id) => Object.values(stato.richieste).find((r) => r.persona === id && r.stato === 'aperta');
  const accetta = (id: Id) => {
    const r = richiestaDi(id);
    setProposta(null);
    if (!r) return;
    const esito = cercaCompagnia(io, r.bisogno, r.quando);
    const testo = esito.abbinata
      ? `Bene! Tu e ${nomeDi(stato, id)} andate insieme ${BISOGNI[r.bisogno].per} ${r.quando}. Il filo d’oro vi collega.`
      : `Fatto: hai chiesto compagnia ${BISOGNI[r.bisogno].per}.`;
    setMessaggio(testo);
    parla(testo);
  };
  const schedaProposta = proposta && (() => {
    const p = stato.persone[proposta];
    const r = richiestaDi(proposta);
    if (!p) return null;
    return (
      <div className="fixed inset-0 z-50 bg-black/50 flex items-end sm:items-center justify-center p-3" onClick={() => setProposta(null)}>
        <div role="dialog" aria-modal="true" aria-labelledby="titolo-proposta" onClick={(e) => e.stopPropagation()}
          className="w-full max-w-md rounded-[28px] bg-notte-800 border-2 border-oro-300/60 p-5 shadow-2xl">
          <div className="flex items-center gap-4">
            <span className="w-16 h-16 rounded-full flex items-center justify-center font-serif text-[30px] font-bold text-white shrink-0" style={{ background: p.colore }} aria-hidden>{p.nome[0]}</span>
            <div>
              <h2 id="titolo-proposta" className="font-serif text-[28px] leading-tight">{p.nome}</h2>
              {p.descrizione && <p className="text-[18px] text-[var(--testo-tenue)]">{p.descrizione}</p>}
            </div>
          </div>
          {r ? (
            <>
              <p className="text-[22px] leading-snug mt-4">{p.nome} cerca compagnia <b>{BISOGNI[r.bisogno].per}</b>, {r.quando}.</p>
              <div className="grid gap-3 mt-5">
                <button autoFocus onClick={() => accetta(proposta)} className="min-h-[68px] rounded-2xl bg-oro-300 text-notte-900 text-[24px] font-bold">Ci vado con {p.nome}</button>
                <button onClick={() => setProposta(null)} className="min-h-[60px] rounded-2xl border-2 border-white/25 text-[20px]">Non ora</button>
              </div>
            </>
          ) : (
            <>
              <p className="text-[20px] leading-snug mt-4">{p.nome} abita qui vicino. Per ora non ha proposto attività.</p>
              <button autoFocus onClick={() => setProposta(null)} className="mt-5 w-full min-h-[60px] rounded-2xl border-2 border-white/25 text-[20px]">Chiudi</button>
            </>
          )}
        </div>
      </div>
    );
  })();

  const tocca = (b: Bisogno) => {
    const q = semplice ? 'nei prossimi giorni' : quando;
    const esito = cercaCompagnia(io, b, q);
    const info = BISOGNI[b];
    const testo = esito.abbinata
      ? `Che bello! Anche ${nomeDi(stato, esito.altro)} cerca compagnia ${info.per} ${esito.quando}. Un filo d’oro vi collega: guarda la mappa.`
      : `Fatto. Hai chiesto compagnia ${info.per}. Appena un vicino cerca la stessa cosa, un filo d’oro vi collega e ti avvisiamo.`;
    setMessaggio(testo);
    parla(testo);
  };

  const spiegazione = (() => {
    const s = d.schede[0];
    if (d.momento) return `Tu e ${nomeDi(stato, d.momento.altro)} vi siete visti: il vostro filo d’oro ora è stabile.`;
    if (s) {
      const altro = nomeDi(stato, s.altro);
      if (s.k === 'abbinamento') return `Un filo d’oro ti collega a ${altro}: cercate tutti e due ${BISOGNI[s.richiesta.bisogno].breve}. Rispondi qui sotto.`;
      const tutti = s.incontro.persone.every((p) => s.incontro.confermato.includes(p));
      if (tutti) return `Tu e ${altro} avete detto «ci sono». Il filo d’oro è teso: vi aspetta ${LUOGHI[BISOGNI[s.incontro.bisogno].luogo].nome}.`;
      if (s.incontro.confermato.includes(io)) return `Hai detto «ci sono». Aspettiamo la risposta di ${altro}.`;
      return `${altro} ti ha invitato. Rispondi qui sotto: basta un tocco.`;
    }
    if (messaggio) return messaggio;
    if (d.mieAperte[0]) return `La tua richiesta è nel quartiere: ${BISOGNI[d.mieAperte[0].bisogno].breve}. Appena qualcuno cerca la stessa cosa, vi colleghiamo.`;
    return 'Ogni spilla colorata è un vicino. Il punto di domanda vuol dire che cerca compagnia: toccalo per sapere chi è. Poi scegli qui sotto cosa ti va di fare insieme.';
  })();

  const cercano = d.cartelli.filter((c) => c.persona !== io);
  const nonSolo = (
    <div className="rounded-[24px] bg-carta-50 text-notte-900 px-4 py-3 mb-3 flex items-center gap-3 shadow-lg">
      <div className="flex -space-x-3 shrink-0">
        {cercano.slice(0, 3).map((c) => {
          const p = stato.persone[c.persona];
          return p ? <span key={c.persona} className="w-11 h-11 rounded-full border-[3px] border-carta-50 flex items-center justify-center font-serif font-bold text-white text-[20px]" style={{ background: p.colore }}>{p.nome[0]}</span> : null;
        })}
      </div>
      <p className={`${semplice ? 'text-[22px]' : 'text-[19px]'} leading-snug font-bold`}>
        {cercano.length > 0
          ? <>Non sei solo: {cercano.length === 1 ? `${nomeDi(stato, cercano[0].persona)} cerca` : `${cercano.length} vicini cercano`} compagnia qui vicino.</>
          : <>Non sei solo: i tuoi vicini sono qui intorno a te.</>}
      </p>
    </div>
  );

  const mappa = (
    <div>
      {nonSolo}
      <div className={`relative rounded-[28px] overflow-hidden border-4 border-white/80 shadow-[0_12px_40px_rgba(0,0,0,0.35)] ${semplice ? 'h-[min(72vh,900px)] min-h-[360px]' : 'h-[52vh] min-h-[320px] lg:h-[calc(100vh-260px)] lg:min-h-[480px]'}`}>
        <Mappa persone={Object.values(stato.persone)} io={io} fili={d.fili} abbinamenti={d.abbinamenti} stabili={d.stabili}
          luoghiAccesi={d.luoghi} cartelli={d.cartelli} fuoco={d.fuoco} semplice={semplice} onTocca={setProposta} />
      </div>
      <p className={`mt-3 ${semplice ? 'text-[22px]' : 'text-[19px]'} leading-snug text-carta-50`} aria-live="polite">{spiegazione}</p>
      {schedaProposta}
    </div>
  );

  const schede = (
    <AnimatePresence>
      {d.schede.map((s) => <SchedaInvito key={s.k === 'incontro' ? s.incontro.id : s.richiesta.id} s={s} io={io} stato={stato} semplice={semplice} />)}
    </AnimatePresence>
  );

  const bottoni = (lista: Bisogno[]) => (
    <div className={`grid gap-3 ${semplice ? 'grid-cols-1' : 'grid-cols-2'}`}>
      {lista.map((b) => {
        const info = BISOGNI[b];
        const mia = d.mieAperte.find((r) => r.bisogno === b);
        return (
          <motion.button key={b} whileTap={{ scale: 0.96 }} onClick={() => tocca(b)}
            aria-label={`Cerco compagnia ${info.per}${mia ? ': richiesta già nel quartiere' : ''}`}
            className={`relative flex items-center gap-4 rounded-3xl text-left border-2 transition-colors ${mia ? 'border-oro-300 bg-oro-300/15' : 'border-white/10 bg-notte-700 hover:border-oro-300/60'} ${semplice ? 'min-h-[92px] px-5 text-[26px]' : 'min-h-[96px] px-4 text-[19px] flex-col justify-center gap-2 text-center sm:flex-row sm:text-left'}`}>
            <span className="text-oro-300 shrink-0"><Icona d={info.icona} size={semplice ? 48 : 40} /></span>
            <span className="font-bold leading-tight">{info.nome}{mia && <span className="block text-[15px] font-normal text-oro-300">in attesa di un vicino…</span>}</span>
          </motion.button>
        );
      })}
    </div>
  );

  const momento = d.momento && <MomentoStabile key={d.momento.altro} io={io} altro={d.momento.altro} stato={stato} />;

  // Il cammino verso un filo stabile: 2 incontri (o un legame già forte). Ben visibile, con un solo tasto.
  const progresso = (a: (typeof d.amici)[number]) => (a.stabile ? 1 : Math.min(1, Math.max(a.visti / 2, a.filo.forza / 0.6)));
  const amiciVisibili = semplice ? d.amici.filter((a) => a.visti >= 1 || a.stabile) : d.amici;
  const rivedi = (a: (typeof d.amici)[number]) => { rivediamoci(io, a.altro, ultimoBisogno(stato, io, a.altro), quando); setMessaggio(`Hai invitato di nuovo ${nomeDi(stato, a.altro)}, ${quando}.`); };
  const filiQuartiere = (
    <div className="rounded-3xl bg-notte-800/80 border-2 border-oro-300/40 p-4 sm:p-5" role="region" aria-labelledby="titolo-fili">
      <h2 id="titolo-fili" className={`font-serif ${semplice ? 'text-[30px]' : 'text-[26px]'} leading-tight`}>{semplice ? 'Le tue nuove amicizie' : 'I tuoi nuovi fili nel quartiere'}</h2>
      <p className={`${semplice ? 'text-[20px]' : 'text-[17px]'} text-[var(--testo-tenue)] mb-3`}>Dopo 2 incontri il filo diventa stabile e vi aggiungete alla rete.</p>
      {amiciVisibili.length === 0 && (
        <p className={`${semplice ? 'text-[22px]' : 'text-[18px]'} rounded-2xl bg-notte-700 p-4`}>Qui vedrai le persone che incontri. Tocca un bottone per cercare compagnia.</p>
      )}
      <ul className="space-y-4">
        {amiciVisibili.map((a) => {
          const pr = progresso(a);
          const nome = nomeDi(stato, a.altro);
          return (
            <li key={a.filo.id} className={`rounded-2xl bg-notte-700 p-3 ${a.stabile ? 'ring-2 ring-oro-300' : ''}`}>
              <div className="flex items-center gap-3">
                <Volto p={stato.persone[a.altro]} size={semplice ? 64 : 52} />
                <div className="flex-1 min-w-0">
                  <p className={`${semplice ? 'text-[26px]' : 'text-[20px]'} font-bold leading-tight`}>{nome}</p>
                  <p className={`${semplice ? 'text-[19px]' : 'text-[16px]'} text-[var(--testo-tenue)]`}>
                    {a.stabile ? '✓ Fa parte della tua rete' : a.visti === 0 ? 'Vi siete appena conosciuti' : `${a.visti} ${a.visti === 1 ? 'incontro' : 'incontri'} su 2`}
                  </p>
                </div>
              </div>
              {/* barra spessa: due tappe ben visibili */}
              <div className="relative h-6 rounded-full bg-notte-600 mt-3 overflow-hidden" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pr * 100)} aria-label={`Amicizia con ${nome}`}>
                <motion.div className="h-full rounded-full" style={{ background: 'var(--filo)', boxShadow: '0 0 16px var(--filo)' }} initial={false} animate={{ width: `${Math.max(6, Math.round(pr * 100))}%` }} transition={{ duration: 1 }} />
                <span className="absolute inset-y-0 left-1/2 w-1 bg-notte-800/70" aria-hidden />
              </div>
              {!a.attivo && !a.stabile && (
                <button onClick={() => rivedi(a)} className={`mt-3 w-full rounded-2xl bg-oro-300 text-notte-900 font-bold ${semplice ? 'min-h-[72px] text-[24px]' : 'min-h-[56px] text-[19px]'}`}>
                  Rivediamoci con {nome}
                </button>
              )}
              {a.attivo && !a.stabile && <p className={`mt-2 ${semplice ? 'text-[19px]' : 'text-[16px]'} font-bold`} style={{ color: 'var(--filo)' }}>Invito in corso…</p>}
              {DEMO && !a.attivo && !a.stabile && (
                <button onClick={() => avantiVeloce(io, a.altro, ultimoBisogno(stato, io, a.altro), quando)} className="mt-2 min-h-[48px] w-full rounded-2xl border-2 border-dashed border-oro-300/60 text-oro-300 text-[16px]">Avanti veloce (demo)</button>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );

  if (semplice) {
    return (
      <section className="px-4 pt-2 pb-6 max-w-[1400px] mx-auto flex flex-col gap-5" aria-label="Il quartiere">
        <h1 className="font-serif text-[32px] leading-tight">Cerco compagnia per…</h1>
        <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-6 flex flex-col gap-5">
          {mappa}
          <div className="lg:pt-[96px]">{filiQuartiere}</div>
        </div>
        {schede}
        {d.schede.length === 0 && bottoni(BISOGNI_SEMPLICI)}
        {d.mieAperte.length > 0 && d.schede.length === 0 && (
          <button onClick={() => d.mieAperte.forEach(ritira)} className="min-h-[56px] rounded-2xl border border-white/20 text-[20px]">Ho cambiato idea: ritira la richiesta</button>
        )}
        {DEMO && <ComandiDemo />}
        <AnimatePresence>{momento}</AnimatePresence>
      </section>
    );
  }

  return (
    <section className="px-4 pt-2 pb-6 max-w-[1800px] mx-auto lg:grid lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-6" aria-label="Il quartiere">
      <div className="mb-4 lg:mb-0">
        <h1 className="font-serif text-[30px] lg:text-[36px] leading-tight mb-1">Il quartiere</h1>
        <p className="text-[18px] text-[var(--testo-tenue)] mb-3">Non sei solo: qui vicino c’è chi ha voglia della stessa cosa.</p>
        {mappa}
      </div>
      <div className="flex flex-col gap-4 lg:pt-[92px]">
        {schede}
        <div className="rounded-3xl bg-notte-800/80 border border-white/10 p-4">
          <h2 className="font-serif text-[26px] mb-1">Cerco compagnia per…</h2>
          <p className="text-[17px] text-[var(--testo-tenue)] mb-3">Un tocco. Cerchiamo subito chi vuole la stessa cosa.</p>
          {bottoni(ORDINE_BISOGNI)}
          <h3 className="text-[18px] font-bold mt-4 mb-2" id="q-quando">Quando?</h3>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-labelledby="q-quando">
            {QUANDO.map((q) => (
              <button key={q} role="radio" aria-checked={quando === q} onClick={() => setQuando(q)}
                className={`min-h-[56px] px-4 rounded-full text-[18px] border-2 ${quando === q ? 'bg-oro-300 text-notte-900 border-oro-300 font-bold' : 'border-white/15 bg-notte-700'}`}>{capo(q)}</button>
            ))}
          </div>
          {d.mieAperte.length > 0 && (
            <ul className="mt-4 space-y-2">
              {d.mieAperte.map((r) => (
                <li key={r.id} className="flex items-center gap-3 rounded-2xl bg-notte-700 px-4 py-2 text-[17px]">
                  <span className="flex-1">Hai chiesto: <b>{BISOGNI[r.bisogno].breve}</b>, {r.quando}. In attesa…</span>
                  <button onClick={() => ritira(r)} className="min-h-[48px] px-3 rounded-xl border border-white/20 text-[16px]" aria-label={`Ritira la richiesta: ${BISOGNI[r.bisogno].breve}`}>Ritira</button>
                </li>
              ))}
            </ul>
          )}
        </div>
        {filiQuartiere}
        {DEMO && <ComandiDemo />}
      </div>
      <AnimatePresence>{momento}</AnimatePresence>
    </section>
  );
}

function ultimoBisogno(s: Stato, a: Id, b: Id): Bisogno {
  return incontriCoppia(s, a, b).sort((x, y) => y.at - x.at)[0]?.bisogno ?? 'passeggiata';
}

function SchedaInvito({ s, io, stato, semplice }: { s: Scheda; io: Id; stato: Stato; semplice: boolean }) {
  const altro = stato.persone[s.altro];
  const nome = altro?.nome ?? 'Un vicino';
  const bisogno = s.k === 'incontro' ? s.incontro.bisogno : s.richiesta.bisogno;
  const quando = (s.k === 'incontro' ? s.incontro.quando : s.richiesta.quando) ?? '';
  const info = BISOGNI[bisogno];
  const confermato = s.k === 'incontro' ? s.incontro.confermato : [];
  const ioSi = confermato.includes(io);
  const tutti = s.k === 'incontro' && s.incontro.persone.every((p) => confermato.includes(p));
  const titolo = tutti ? `Appuntamento con ${nome}` : `${nome} ti invita ${info.invito} ${quando}`;
  const da = s.k === 'incontro' ? { incontro: s.incontro } : { richiesta: s.richiesta };
  const fs = semplice ? 'text-[24px]' : 'text-[20px]';
  return (
    <motion.article layout initial={{ opacity: 0, y: 30, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
      transition={{ type: 'spring', stiffness: 160, damping: 20 }}
      className="relative rounded-[28px] p-5 border-2 border-oro-300/70 bg-gradient-to-br from-[#2A2440] via-notte-700 to-notte-800 shadow-[0_0_60px_rgba(255,211,110,0.25)]"
      aria-label={titolo}>
      <div className="mb-3"><Coppia a={stato.persone[io]} b={altro} spesso={tutti} /></div>
      <h2 className={`font-serif ${semplice ? 'text-[30px]' : 'text-[26px]'} leading-tight`}>{titolo}</h2>
      <p className={`${fs} mt-2 text-carta-50/90`}>
        {tutti ? <>{capo(info.breve)} · {LUOGHI[info.luogo].nome} · {quando}. Il filo d’oro tra voi è teso.</>
          : <>{LUOGHI[info.luogo].nome} · {quando}. {nome} abita qui vicino{altro?.eta ? `, ha ${altro.eta} anni` : ''}{altro?.descrizione ? ` e ${altro.descrizione}` : ''}.</>}
      </p>
      {!ioSi && (
        <div className="grid grid-cols-2 gap-3 mt-4">
          <motion.button whileTap={{ scale: 0.95 }} onClick={() => { ciSono(io, da); parla(`Bene! Hai detto a ${nome}: ci sono.`); }}
            className={`min-h-[72px] rounded-2xl bg-oro-300 text-notte-900 font-bold ${semplice ? 'text-[28px]' : 'text-[24px]'} shadow-[0_0_30px_rgba(255,211,110,0.5)]`}>Ci sono!</motion.button>
          <button onClick={() => nonPosso(io, da)} className={`min-h-[72px] rounded-2xl border-2 border-white/25 ${semplice ? 'text-[24px]' : 'text-[20px]'}`}>Non posso</button>
        </div>
      )}
      {ioSi && !tutti && <p className={`${fs} mt-4 text-oro-300`}>Hai detto «ci sono». Aspettiamo {nome}: ti avvisiamo appena risponde.</p>}
      {tutti && s.k === 'incontro' && (
        <div className="mt-4 flex flex-col gap-3">
          <p className="text-[18px] text-[var(--testo-tenue)]">Dopo l’incontro, segnalalo qui: il vostro filo diventa più forte.</p>
          <motion.button whileTap={{ scale: 0.95 }} onClick={() => { ciSiamoVisti(io, s.incontro); parla(`Che bello. Il filo tra te e ${nome} è più forte.`); }}
            className={`min-h-[72px] rounded-2xl bg-foglia-400 text-notte-900 font-bold ${semplice ? 'text-[28px]' : 'text-[24px]'}`}>Ci siamo visti ✓</motion.button>
        </div>
      )}
      {DEMO && (
        <button onClick={() => avantiVeloce(io, s.altro, bisogno, quando)} className="mt-3 w-full min-h-[56px] rounded-2xl border-2 border-dashed border-oro-300/60 text-oro-300 text-[18px]">
          Avanti veloce: si sono visti
        </button>
      )}
    </motion.article>
  );
}

const CORIANDOLI = Array.from({ length: 46 }, (_, i) => {
  const ang = (i / 46) * Math.PI * 2 + (i % 3) * 0.2;
  const dist = 160 + ((i * 37) % 220);
  return { x: Math.cos(ang) * dist, y: Math.sin(ang) * dist * 0.8, r: 4 + (i % 4) * 2.5, ritardo: (i % 9) * 0.06, colore: ['#FFD36E', '#FFF2C8', '#FFB547', '#FFE7A8'][i % 4] };
});

function MomentoStabile({ io, altro, stato }: { io: Id; altro: Id; stato: Stato }) {
  const me = stato.persone[io], lui = stato.persone[altro];
  const giaLui = !!stato.extra[EXTRA_RETE]?.[`${altro}>${io}`];
  const testo = `${lui?.nome ?? 'Il tuo vicino'} e ${me?.nome ?? 'tu'} ora fanno parte l’uno della rete dell’altra`;
  useEffect(() => { parla(`${testo}. Non siete soli.`); }, [testo]);
  const f = filoQuartiere(stato, io, altro);
  const visti = incontriVisti(stato, io, altro);
  return (
    <motion.div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-notte-900/80 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      role="dialog" aria-modal="true" aria-label={testo}>
      <div className="relative w-full max-w-lg">
        <div className="absolute left-1/2 top-[30%] pointer-events-none" aria-hidden>
          {CORIANDOLI.map((c, i) => (
            <motion.span key={i} className="absolute rounded-full" style={{ width: c.r * 2, height: c.r * 2, background: c.colore, boxShadow: `0 0 ${c.r * 4}px ${c.colore}`, left: -c.r, top: -c.r }}
              initial={{ x: 0, y: 0, opacity: 0, scale: 0.2 }} animate={{ x: c.x, y: [0, c.y, c.y + 120], opacity: [0, 1, 0], scale: [0.2, 1, 0.6] }}
              transition={{ duration: 2.8, delay: 0.2 + c.ritardo, repeat: Infinity, repeatDelay: 1.2, ease: 'easeOut' }} />
          ))}
        </div>
        <motion.div initial={{ scale: 0.85, y: 30 }} animate={{ scale: 1, y: 0 }} transition={{ type: 'spring', stiffness: 120, damping: 16 }}
          className="relative rounded-[32px] p-6 sm:p-8 text-center border-2 border-oro-300 bg-gradient-to-b from-[#2E2747] to-notte-800 shadow-[0_0_120px_rgba(255,211,110,0.45)]">
          <div className="flex items-center justify-center gap-1 mb-5">
            <Volto p={lui} size={84} />
            <svg width="120" height="60" viewBox="0 0 120 60" aria-hidden>
              <path d="M 2 40 Q 60 -6 118 40" fill="none" stroke="#FFD36E" strokeWidth={22} opacity={0.25} style={{ filter: 'blur(6px)' }} />
              <motion.path d="M 2 40 Q 60 -6 118 40" fill="none" stroke="#FFE08A" strokeWidth={9} strokeLinecap="round" initial={{ pathLength: 0 } as never} animate={{ pathLength: 1 } as never} transition={{ duration: 1.4, delay: 0.3 }} />
              <circle r={6} fill="#FFFFFF"><animateMotion dur="1.8s" repeatCount="indefinite" path="M 2 40 Q 60 -6 118 40" keyPoints="0;1;0" keyTimes="0;0.5;1" calcMode="linear" /></circle>
            </svg>
            <Volto p={me} size={84} />
          </div>
          <p className="font-mano text-[30px] text-oro-300 leading-none">Non siete soli</p>
          <h2 className="font-serif text-[30px] sm:text-[34px] leading-tight mt-2">{testo}</h2>
          <p className="text-[19px] mt-3 text-carta-50/85">
            {visti >= 2 ? `Vi siete visti ${visti} volte.` : 'Vi siete visti e il vostro filo è forte.'}{' '}
            {f ? `Forza del filo: ${Math.round(f.forza * 100)} su 100.` : ''}
            {giaLui ? ` ${lui?.nome} ti ha già aggiunto alla sua rete.` : ''}
          </p>
          <motion.button whileTap={{ scale: 0.95 }} onClick={() => { aggiungiAllaRete(io, altro); chiudiMomento(io, altro); parla(`${lui?.nome} ora è nella tua rete.`); }}
            className="mt-6 w-full min-h-[76px] rounded-2xl bg-oro-300 text-notte-900 font-bold text-[26px] shadow-[0_0_40px_rgba(255,211,110,0.6)]">
            Aggiungi alla mia rete
          </motion.button>
          <button onClick={() => chiudiMomento(io, altro)} className="mt-3 w-full min-h-[56px] rounded-2xl text-[19px] text-[var(--testo-tenue)]">Più tardi</button>
        </motion.div>
      </div>
    </motion.div>
  );
}

function ComandiDemo() {
  return (
    <div className="rounded-2xl border border-dashed border-white/20 p-3 text-[16px] text-[var(--testo-tenue)]">
      <p className="mb-2">Modalità demo. Richieste di partenza: Lucia (passeggiata, giovedì mattina) e Teresa (spesa al mercato).</p>
      <button onClick={() => { if (confirm('Ricominciare la demo del quartiere? Si cancellano richieste, incontri e fili nati qui.')) ricominciaDemo(); }}
        className="min-h-[56px] px-4 rounded-xl border border-white/25 text-carta-50">Ricomincia la demo del quartiere</button>
    </div>
  );
}
