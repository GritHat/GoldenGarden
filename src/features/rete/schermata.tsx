// SchermataRete: io al centro, le persone collegate intorno, unite da fili d'oro.
import { useEffect, useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import QRCode from 'qrcode';
import { invia, useRete } from '../../core/rete';
import { useIo } from '../../core/io';
import { nuovoId, oggi, type Id, type Messaggio, type Persona, type PetaloId, type Promemoria } from '../../core/model';
import { PETALI } from '../../core/petali';
import { parla } from '../../core/voce';
import { chiama, useChiamata } from './chiamata';
import { faiScattare } from './servizi';
import { Bottone, Campo, Foglio, Lettore, Registratore, ScegliOrario, ScegliPetalo, Volto, type SceltaOrario } from './ui';
import { collegati, demoAttiva, descriviRicorrenza, oraTra, quando } from './util';

const LATO = 400;
const C = LATO / 2;

/** Filo dritto da centro a centro: le estremità finiscono sotto i volti (opachi), così il filo "si attacca". */
function retta(x1: number, y1: number, x2: number, y2: number) {
  return `M ${x1} ${y1} L ${x2} ${y2}`;
}
const parolaForza = (f: number) => (f >= 0.8 ? 'legame forte' : f >= 0.5 ? 'legame solido' : 'legame che cresce');

function FiloOro({ d, forza, i, vivo }: { d: string; forza: number; i: number; vivo: boolean }) {
  const reduce = useReducedMotion();
  const w = 1.5 + forza * 6;
  return (
    <g>
      <motion.path d={d} fill="none" style={{ stroke: 'var(--filo-alone)', filter: 'blur(5px)' }} strokeWidth={w * 3.2} strokeLinecap="round"
        initial={{ pathLength: reduce ? 1 : 0 } as never} animate={{ pathLength: 1 } as never} transition={{ duration: 1.1, delay: 0.15 * i, ease: 'easeInOut' }} />
      <motion.path d={d} fill="none" style={{ stroke: 'var(--filo)' }} strokeWidth={w} strokeLinecap="round"
        initial={{ pathLength: reduce ? 1 : 0 } as never} animate={{ pathLength: 1 } as never} transition={{ duration: 1.1, delay: 0.15 * i, ease: 'easeInOut' }} />
      {!reduce && (
        <motion.path d={d} fill="none" stroke="#FFF3C9" strokeWidth={Math.max(1.2, w * 0.55)} strokeLinecap="round" strokeDasharray="2 22"
          initial={{ strokeDashoffset: 0, opacity: 0 }} animate={{ strokeDashoffset: -240, opacity: vivo ? 1 : 0.55 }}
          transition={{ strokeDashoffset: { duration: 6 - forza * 3, repeat: Infinity, ease: 'linear' }, opacity: { delay: 1.2 + 0.15 * i } }} />
      )}
    </g>
  );
}

export function SchermataRete() {
  const { stato, online } = useRete();
  const io = useIo();
  const me = io ? stato.persone[io] : undefined;
  const [scelta, setScelta] = useState<Id | null>(null);
  const [aggiungi, setAggiungi] = useState(false);
  const [invita, setInvita] = useState(false);
  const lista = useMemo(() => (io ? collegati(stato, io) : []), [stato, io]);
  if (!io || !me) return null;
  // interfaccia semplice: solo la lista grande dei contatti, niente grafo
  if (me.semplice) return <ReteSemplice me={me} />;

  const nonLetti = (da: Id) => Object.values(stato.messaggi).filter((m) => m.da === da && m.a === io && !m.letto).length;
  const n = lista.length;
  const raggio = n <= 3 ? 150 : n <= 7 ? 152 : 158;
  const piccola = n <= 3;
  const CY = piccola ? LATO * 0.64 : C; // con il ventaglio in alto, io sto più in basso
  const VY = piccola ? LATO * 0.14 : 0, VH = piccola ? LATO * 0.72 : LATO; // parte visibile del disegno
  const topPct = (y: number) => `${((y - VY) / VH) * 100}%`;
  const nodi = lista.map((o, i) => {
    const ang = n <= 3 ? -Math.PI / 2 + (i - (n - 1) / 2) * (Math.PI * 0.62) : -Math.PI / 2 + (i / n) * Math.PI * 2;
    return { ...o, x: C + Math.cos(ang) * raggio * (piccola ? 0.92 : 1), y: CY + Math.sin(ang) * raggio * (piccola ? 0.95 : 1) };
  });
  const perMe = Object.values(stato.promemoria).filter((p) => p.per === io && p.attivo);
  const pos = new Map(nodi.map((o) => [o.persona.id, o]));
  const tra = Object.values(stato.fili)
    .filter((f) => f.a !== io && f.b !== io && pos.has(f.a) && pos.has(f.b))
    .map((f) => ({ id: f.id, forza: f.forza, a: pos.get(f.a)!, b: pos.get(f.b)! }));

  return (
    <section className="px-4 pt-2 pb-6 max-w-2xl mx-auto">
      {me.semplice
        ? <h2 className="font-serif text-[34px] text-center leading-tight mt-10">Non sei solo</h2>
        : <h1 className="font-serif text-[32px] leading-tight">La mia rete</h1>}
      <p className={`${me.semplice ? 'text-[22px] text-center' : 'text-[19px]'} text-[var(--testo-tenue)]`}>{me.semplice ? `${n} ${n === 1 ? 'persona ti è vicina' : 'persone ti sono vicine'}: ogni filo d’oro è una di loro.` : 'Tocca una persona per mandarle un vocale, un promemoria o chiamarla.'}</p>

      <div className={`relative w-full max-w-[520px] mx-auto ${piccola ? 'aspect-[25/18]' : 'aspect-square'} mt-2 select-none`}>
        <div className="absolute inset-[12%] rounded-full" style={{ background: 'radial-gradient(circle, rgba(255,211,110,.12) 0%, rgba(255,211,110,0) 70%)' }} />
        <svg viewBox={`0 ${VY} ${LATO} ${VH}`} className="absolute inset-0 w-full h-full" aria-hidden>
          {/* fili tra le persone della mia rete (si conoscono tra loro) */}
          {tra.map((t) => (
            <line key={t.id} x1={t.a.x} y1={t.a.y} x2={t.b.x} y2={t.b.y} style={{ stroke: 'var(--filo)' }} strokeOpacity={0.6} strokeWidth={1.5 + t.forza * 2} strokeDasharray="3 7" strokeLinecap="round" />
          ))}
          {nodi.map((o, i) => <FiloOro key={o.filo.id} d={retta(C, CY, o.x, o.y)} forza={o.filo.forza} i={i} vivo={online.includes(o.persona.id)} />)}
        </svg>
        {/* io al centro: il centro del volto coincide con l'origine dei fili */}
        <div className="absolute" style={{ left: '50%', top: topPct(CY) }}>
          <div className="-translate-x-1/2 -translate-y-1/2">
            <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 200, damping: 16 }}>
              <Volto p={me} size={92} alone online={online.includes(me.id)} />
            </motion.div>
          </div>
          <span className="absolute left-1/2 -translate-x-1/2 top-[50px] rounded-xl bg-black/60 px-2.5 py-0.5 text-[18px] font-bold whitespace-nowrap">Io</span>
        </div>
        {nodi.map((o, i) => (
          <div key={o.persona.id} className="absolute" style={{ left: `${(o.x / LATO) * 100}%`, top: topPct(o.y) }}>
            <div className="-translate-x-1/2 -translate-y-1/2">
            <motion.button onClick={() => setScelta(o.persona.id)}
              aria-label={`${o.persona.nome}, ${o.persona.descrizione ?? o.persona.ruolo}, ${parolaForza(o.filo.forza)}${online.includes(o.persona.id) ? ', online' : ''}${nonLetti(o.persona.id) ? `, ${nonLetti(o.persona.id)} messaggi nuovi` : ''}`}
              initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} whileTap={{ scale: 0.93 }} whileHover={{ scale: 1.05 }}
              transition={{ type: 'spring', stiffness: 260, damping: 18, delay: 0.5 + 0.12 * i }}
              className="relative block rounded-full">
              <Volto p={o.persona} size={68} online={online.includes(o.persona.id)} badge={nonLetti(o.persona.id)} />
            </motion.button>
            </div>
            <button onClick={() => setScelta(o.persona.id)} tabIndex={-1} className="absolute left-1/2 -translate-x-1/2 top-[38px] flex flex-col items-center w-[120px]">
              <span className="rounded-xl bg-black/60 px-2 py-0.5 text-[18px] font-bold leading-tight">{o.persona.nome}</span>
              {o.persona.descrizione && <span className="text-[14px] leading-tight text-[var(--testo-tenue)] max-w-[118px] truncate">{o.persona.descrizione}</span>}
            </button>
          </div>
        ))}
        {n === 0 && <p className="absolute inset-x-0 bottom-6 text-center text-[19px] text-[var(--testo-tenue)]">La tua rete è ancora vuota. Aggiungi qualcuno!</p>}
      </div>

      {!me.semplice && (<>
      <ul className="mt-10 grid gap-1.5 text-[16px] text-[var(--testo-tenue)]" aria-label="Come leggere la rete">
        <li><span className="inline-block w-8 h-[5px] rounded align-middle mr-2" style={{ background: 'var(--filo)' }} aria-hidden />Filo: una persona della tua rete. Più è spesso, più il legame è forte.</li>
        <li><span className="inline-block w-8 border-t-2 border-dashed align-middle mr-2" style={{ borderColor: 'var(--filo)' }} aria-hidden />Tratteggio: queste persone si conoscono anche tra loro.</li>
        <li><span className="inline-block w-3 h-3 rounded-full bg-foglia-400 align-middle mr-2 ml-2.5" /><span className="ml-2.5">Puntino verde: è collegata adesso.</span> Tocca un volto per scriverle o chiamarla.</li>
      </ul>

      <div className="grid grid-cols-2 gap-3 mt-6">
        <Bottone tono="oro" onClick={() => setAggiungi(true)}>＋ Aggiungi alla rete</Bottone>
        <Bottone tono="scuro" onClick={() => setInvita(true)}>Invita con QR</Bottone>
      </div>

      {perMe.length > 0 && (
        <div className="mt-6">
          <h2 className="font-serif text-[24px] mb-2">Per te, dalla tua rete</h2>
          <ListaPromemoria lista={perMe} io={io} mostraDa />
        </div>
      )}

      </>)}

      <PannelloPersona id={scelta} onChiudi={() => setScelta(null)} />
      <AggiungiAllaRete aperto={aggiungi} onChiudi={() => setAggiungi(false)} />
      <Invita aperto={invita} onChiudi={() => setInvita(false)} />
    </section>
  );
}

// ---------------- pannello di una persona ----------------
type Vista = 'menu' | 'vocale' | 'promemoria' | 'programmata';

function PannelloPersona({ id, onChiudi }: { id: Id | null; onChiudi: () => void }) {
  const { stato, online } = useRete();
  const io = useIo();
  const [vista, setVista] = useState<Vista>('menu');
  const [conferma, setConferma] = useState('');
  useEffect(() => { setVista('menu'); setConferma(''); }, [id]);
  const p = id ? stato.persone[id] : undefined;
  const chiudi = () => { setVista('menu'); onChiudi(); };
  const fatto = (testo: string) => { setVista('menu'); setConferma(testo); setTimeout(() => setConferma(''), 4000); };

  const messaggi = useMemo(() => (p && io ? Object.values(stato.messaggi).filter((m) => (m.da === io && m.a === p.id) || (m.da === p.id && m.a === io)).sort((a, b) => b.at - a.at).slice(0, 12) : []), [stato.messaggi, p, io]);
  const promemoria = useMemo(() => (p && io ? Object.values(stato.promemoria).filter((x) => x.attivo && ((x.da === io && x.per === p.id) || (x.da === p.id && x.per === io))).sort((a, b) => a.ora.localeCompare(b.ora)) : []), [stato.promemoria, p, io]);

  return (
    <Foglio aperto={!!p} onChiudi={chiudi} titolo={p ? `${p.nome}` : ''}>
      {p && io && (
        <div className="space-y-5">
          <div className="flex items-center gap-4 pr-14">
            <Volto p={p} size={76} online={online.includes(p.id)} />
            <div>
              <h2 className="font-serif text-[32px] leading-tight">{p.nome}</h2>
              <p className="text-[18px] text-[var(--testo-tenue)]">{p.descrizione ?? p.ruolo} · {online.includes(p.id) ? <span className="text-[#3ddc84] font-bold">online ora</span> : 'non collegato'}</p>
            </div>
          </div>
          {conferma && <motion.p initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} role="status" className="rounded-2xl bg-[#1E7A45]/20 border border-[#1E7A45]/60 px-4 py-3 text-[19px] font-bold">✓ {conferma}</motion.p>}

          {vista === 'menu' && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <Azione icona="🎙️" titolo="Messaggio vocale" sotto="Registra e invia" onClick={() => setVista('vocale')} />
                <Azione icona="⏰" titolo="Promemoria" sotto="Un'ora, un pensiero" onClick={() => setVista('promemoria')} />
                <Azione icona="📞" titolo="Chiama ora" sotto={online.includes(p.id) ? 'È online' : 'Non è online'} onClick={() => { chiudi(); chiama(p.id); }} verde />
                <Azione icona="📅" titolo="Chiamata programmata" sotto="La tua voce, all'ora giusta" onClick={() => setVista('programmata')} />
              </div>
              <section>
                <h3 className="font-serif text-[24px] mb-2">Promemoria attivi</h3>
                {promemoria.length ? <ListaPromemoria lista={promemoria} io={io} /> : <p className="text-[18px] text-[var(--testo-tenue)]">Nessun promemoria tra voi.</p>}
              </section>
              <section>
                <h3 className="font-serif text-[24px] mb-2">Messaggi</h3>
                {messaggi.length ? <ListaMessaggi lista={messaggi} io={io} /> : <p className="text-[18px] text-[var(--testo-tenue)]">Ancora nessun messaggio. Mandale un vocale!</p>}
              </section>
            </>
          )}
          {vista === 'vocale' && <FormVocale p={p} io={io} onIndietro={() => setVista('menu')} onFatto={() => fatto(`Vocale inviato a ${p.nome}.`)} />}
          {vista === 'promemoria' && <FormPromemoria p={p} io={io} onIndietro={() => setVista('menu')} onFatto={(t) => fatto(t)} />}
          {vista === 'programmata' && <FormProgrammata p={p} io={io} onIndietro={() => setVista('menu')} onFatto={(t) => fatto(t)} />}
        </div>
      )}
    </Foglio>
  );
}

function Azione({ icona, titolo, sotto, onClick, verde }: { icona: string; titolo: string; sotto: string; onClick: () => void; verde?: boolean }) {
  return (
    <motion.button whileTap={{ scale: 0.96 }} onClick={onClick} aria-label={titolo}
      className={`min-h-[120px] rounded-3xl p-4 text-left flex flex-col justify-between border ${verde ? 'bg-[#1E7A45] border-[#1E7A45] text-white' : 'bg-notte-700 border-oro-300/25 hover:border-oro-300/60'}`}>
      <span className="text-[34px] leading-none" aria-hidden>{icona}</span>
      <span>
        <span className="block text-[20px] font-bold leading-tight">{titolo}</span>
        <span className={`block text-[15px] leading-tight mt-0.5 ${verde ? 'text-white/85' : 'text-[var(--testo-tenue)]'}`}>{sotto}</span>
      </span>
    </motion.button>
  );
}

function Indietro({ onClick, titolo }: { onClick: () => void; titolo: string }) {
  return (
    <div className="flex items-center gap-2">
      <button onClick={onClick} aria-label="Indietro" className="w-14 h-14 rounded-full bg-notte-700 text-[24px] grid place-items-center">←</button>
      <h3 className="font-serif text-[26px]">{titolo}</h3>
    </div>
  );
}

export function inviaVocale(da: Id, a: Id, audio: string | null, durata: number, testo: string) {
  const m: Messaggio = audio
    ? { id: nuovoId('m-'), da, a, tipo: 'vocale', audio, durata, at: Date.now(), ...(testo.trim() ? { testo: testo.trim() } : {}) }
    : { id: nuovoId('m-'), da, a, tipo: 'testo', testo: testo.trim(), at: Date.now() };
  invia({ t: 'metti', c: 'messaggi', doc: m });
}

function FormVocale({ p, io, onIndietro, onFatto }: { p: Persona; io: Id; onIndietro: () => void; onFatto: () => void }) {
  const [audio, setAudio] = useState<string | null>(null);
  const [durata, setDurata] = useState(0);
  const [testo, setTesto] = useState('');
  const pronto = !!audio || testo.trim().length > 0;
  return (
    <div className="space-y-4">
      <Indietro onClick={onIndietro} titolo={`Vocale per ${p.nome}`} />
      <Registratore onPronto={(a, d) => { setAudio(a); setDurata(d); }} />
      <Campo etichetta={audio ? 'Vuoi aggiungere due parole scritte? (facoltativo)' : 'Oppure scrivi un messaggio'} valore={testo} onCambia={setTesto} righe={2} segnaposto="Ciao! Ti penso." />
      <Bottone tono="oro" grande disabled={!pronto} className="w-full" onClick={() => { inviaVocale(io, p.id, audio, durata, testo); onFatto(); }}>
        Invia a {p.nome}
      </Bottone>
    </div>
  );
}

const orarioIniziale = (): SceltaOrario => ({ ora: oraTra(2), ricorrenza: { tipo: 'una-volta', data: oggi() } });

function salvaPromemoria(doc: Promemoria) { invia({ t: 'metti', c: 'promemoria', doc }); }

function FormPromemoria({ p, io, onIndietro, onFatto }: { p: Persona; io: Id; onIndietro: () => void; onFatto: (t: string) => void }) {
  const [titolo, setTitolo] = useState('');
  const [testo, setTesto] = useState('');
  const [orario, setOrario] = useState<SceltaOrario>(orarioIniziale);
  const [petalo, setPetalo] = useState<PetaloId | undefined>();
  const valido = titolo.trim().length > 0 && /^\d\d:\d\d$/.test(orario.ora) && !(orario.ricorrenza.tipo === 'giorni' && orario.ricorrenza.giorni.length === 0);
  const salva = () => {
    salvaPromemoria({ id: nuovoId('p-'), da: io, per: p.id, tipo: 'promemoria', titolo: titolo.trim(), ...(testo.trim() ? { testo: testo.trim() } : {}), ora: orario.ora, ricorrenza: orario.ricorrenza, ...(petalo ? { petalo } : {}), attivo: true, creato: Date.now() });
    onFatto(`Promemoria per ${p.nome} alle ${orario.ora}, ${descriviRicorrenza(orario.ricorrenza)}.`);
  };
  return (
    <div className="space-y-4">
      <Indietro onClick={onIndietro} titolo={`Promemoria per ${p.nome}`} />
      <Campo etichetta="Che cosa?" valore={titolo} onCambia={setTitolo} segnaposto="Un bicchiere d'acqua" />
      <Campo etichetta="Due parole in più (facoltativo)" valore={testo} onCambia={setTesto} righe={2} segnaposto="Ti ho lasciato la brocca sul tavolo." />
      <ScegliOrario valore={orario} onCambia={setOrario} />
      <ScegliPetalo valore={petalo} onCambia={setPetalo} />
      <Bottone tono="oro" grande disabled={!valido} className="w-full" onClick={salva}>Salva il promemoria</Bottone>
    </div>
  );
}

function FormProgrammata({ p, io, onIndietro, onFatto }: { p: Persona; io: Id; onIndietro: () => void; onFatto: (t: string) => void }) {
  const { stato } = useRete();
  const me = stato.persone[io];
  const [modo, setModo] = useState<'voce' | 'testo'>('voce');
  const [audio, setAudio] = useState<string | null>(null);
  const [testo, setTesto] = useState('');
  const [titolo, setTitolo] = useState(`Una chiamata da ${me?.nome ?? 'me'}`);
  const [orario, setOrario] = useState<SceltaOrario>(orarioIniziale);
  const [petalo, setPetalo] = useState<PetaloId | undefined>();
  const contenuto = modo === 'voce' ? !!audio : testo.trim().length > 0;
  const valido = contenuto && titolo.trim().length > 0 && /^\d\d:\d\d$/.test(orario.ora) && !(orario.ricorrenza.tipo === 'giorni' && orario.ricorrenza.giorni.length === 0);
  const salva = () => {
    salvaPromemoria({
      id: nuovoId('p-'), da: io, per: p.id, tipo: 'chiamata-programmata', titolo: titolo.trim(),
      ...(modo === 'voce' && audio ? { audio } : {}), ...(testo.trim() ? { testo: testo.trim() } : {}),
      ora: orario.ora, ricorrenza: orario.ricorrenza, ...(petalo ? { petalo } : {}), attivo: true, creato: Date.now(),
    });
    onFatto(`${p.nome} riceverà la tua chiamata alle ${orario.ora}, ${descriviRicorrenza(orario.ricorrenza)}.`);
  };
  return (
    <div className="space-y-4">
      <Indietro onClick={onIndietro} titolo={`Chiamata programmata per ${p.nome}`} />
      <p className="text-[18px] text-[var(--testo-tenue)]">All'ora scelta il telefono di {p.nome} squilla e fa sentire <b>solo</b> quello che registri o scrivi tu.</p>
      <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Come vuoi preparare la chiamata">
        {(['voce', 'testo'] as const).map((m) => (
          <button key={m} role="radio" aria-checked={modo === m} onClick={() => setModo(m)}
            className={`min-h-[64px] rounded-2xl text-[18px] font-bold border ${modo === m ? 'bg-oro-300 text-notte-900 border-oro-300' : 'bg-notte-900 border-white/15'}`}>
            {m === 'voce' ? '🎙️ La mia voce' : '✍️ Un testo letto'}
          </button>
        ))}
      </div>
      {modo === 'voce'
        ? <Registratore onPronto={(a) => setAudio(a)} />
        : <p className="text-[16px] text-[var(--testo-tenue)]">Il testo verrà letto da una voce sintetica, con le parole grandi sullo schermo.</p>}
      <Campo etichetta={modo === 'voce' ? 'Sottotitolo da mostrare (facoltativo)' : 'Che cosa vuoi dire?'} valore={testo} onCambia={setTesto} righe={3}
        segnaposto={`Buongiorno ${p.nome}! È l'ora della compressa, poi un bel bicchiere d'acqua. Ti voglio bene!`} />
      <Campo etichetta="Titolo" valore={titolo} onCambia={setTitolo} />
      <ScegliOrario valore={orario} onCambia={setOrario} />
      <ScegliPetalo valore={petalo} onCambia={setPetalo} />
      <Bottone tono="oro" grande disabled={!valido} className="w-full" onClick={salva}>Programma la chiamata</Bottone>
    </div>
  );
}

// ---------------- liste ----------------
function ListaMessaggi({ lista, io }: { lista: Messaggio[]; io: Id }) {
  const { stato } = useRete();
  const segnaLetto = (m: Messaggio) => { if (m.a === io && !m.letto) invia({ t: 'aggiorna', c: 'messaggi', id: m.id, patch: { letto: true } }); };
  return (
    <ul className="space-y-2">
      {lista.map((m) => {
        const mio = m.da === io;
        return (
          <li key={m.id} className={`rounded-2xl p-3 border ${mio ? 'bg-notte-700 border-white/10 ml-8' : 'bg-carta-50/5 border-oro-300/30 mr-8'} ${!mio && !m.letto ? 'ring-2 ring-oro-300/70' : ''}`}>
            <p className="text-[15px] text-[var(--testo-tenue)] mb-1">{mio ? 'Tu' : stato.persone[m.da]?.nome}, {quando(m.at)}{!mio && !m.letto ? ' · nuovo' : ''}</p>
            {m.tipo === 'vocale' && m.audio && <Lettore src={m.audio} durata={m.durata} onFine={() => segnaLetto(m)} />}
            {m.testo && (
              <div className="flex items-start gap-2 mt-1">
                <p className="text-[19px] flex-1">{m.testo}</p>
                {m.tipo === 'testo' && <button onClick={() => { parla(m.testo!); segnaLetto(m); }} aria-label="Leggi ad alta voce" className="w-14 h-14 shrink-0 rounded-full bg-oro-300 text-notte-900 text-[20px] grid place-items-center">🔊</button>}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function ListaPromemoria({ lista, io, mostraDa }: { lista: Promemoria[]; io: Id; mostraDa?: boolean }) {
  const { stato } = useRete();
  const demo = demoAttiva();
  return (
    <ul className="space-y-2">
      {lista.map((p) => {
        const def = p.petalo ? PETALI.find((x) => x.id === p.petalo) : undefined;
        const da = stato.persone[p.da];
        const per = stato.persone[p.per];
        return (
          <li key={p.id} className="rounded-2xl bg-notte-700 border border-white/10 p-3">
            <div className="flex items-start gap-3">
              <div className="w-[64px] shrink-0 text-center">
                <p className="text-[24px] font-bold tabular-nums leading-tight">{p.ora}</p>
                <p className="text-[22px]" aria-hidden>{p.tipo === 'chiamata-programmata' ? '📞' : '⏰'}</p>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[19px] font-bold leading-tight">{p.titolo}</p>
                <p className="text-[16px] text-[var(--testo-tenue)]">
                  {p.tipo === 'chiamata-programmata' ? (p.audio ? 'Chiamata con voce registrata' : 'Chiamata con testo letto') : 'Promemoria'}
                  {' · '}{descriviRicorrenza(p.ricorrenza)}
                  {mostraDa ? ` · da ${da?.nome ?? '?'}` : p.da === io ? ` · per ${per?.nome ?? '?'}` : ` · da ${da?.nome ?? '?'}`}
                </p>
                {def && <p className="text-[15px] mt-0.5 flex items-center gap-1.5"><span className="w-3 h-3 rounded-full inline-block" style={{ background: def.colore }} />petalo {def.nome.toLowerCase()}</p>}
                {p.scattato?.[oggi()] && <p className="text-[15px] text-[#3ddc84]">Già suonato oggi</p>}
              </div>
            </div>
            <div className="flex flex-wrap gap-2 mt-2 justify-end">
              {demo && <Bottone tono="oro" onClick={() => faiScattare(p)} label={`Fai scattare ora: ${p.titolo}`}>Fai scattare ora</Bottone>}
              {p.da === io && <Bottone tono="scuro" onClick={() => invia({ t: 'aggiorna', c: 'promemoria', id: p.id, patch: { attivo: false } })} label={`Spegni: ${p.titolo}`}>Spegni</Bottone>}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

// ---------------- aggiungi e invita ----------------
function AggiungiAllaRete({ aperto, onChiudi }: { aperto: boolean; onChiudi: () => void }) {
  const { stato } = useRete();
  const io = useIo();
  const gia = new Set(io ? collegati(stato, io).map((o) => o.persona.id) : []);
  const altri = Object.values(stato.persone).filter((p) => p.id !== io && !gia.has(p.id));
  const aggiungi = (p: Persona) => {
    if (!io) return;
    const forza = p.ruolo === 'familiare' ? 0.7 : p.ruolo === 'vicino' || p.ruolo === 'amico' ? 0.45 : 0.3;
    invia({ t: 'metti', c: 'fili', doc: { id: `f-${io}-${p.id}`, a: io, b: p.id, forza, creato: Date.now(), origine: p.ruolo === 'familiare' ? 'famiglia' : 'quartiere' } });
    onChiudi();
  };
  return (
    <Foglio aperto={aperto} onChiudi={onChiudi} titolo="Aggiungi alla rete">
      <h2 className="font-serif text-[28px] pr-14">Aggiungi alla rete</h2>
      <p className="text-[18px] text-[var(--testo-tenue)] mb-3">Tocca una persona: nasce un nuovo filo d'oro.</p>
      {altri.length === 0 && <p className="text-[19px]">Sono già tutti nella tua rete. Invita qualcuno con il QR!</p>}
      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {altri.map((p) => (
          <li key={p.id}>
            <motion.button whileTap={{ scale: 0.97 }} onClick={() => aggiungi(p)} aria-label={`Aggiungi ${p.nome}`}
              className="w-full min-h-[76px] rounded-2xl bg-notte-700 border border-white/10 px-3 py-2 flex items-center gap-3 text-left">
              <Volto p={p} size={52} />
              <span className="flex-1"><span className="block text-[20px] font-bold">{p.nome}</span><span className="block text-[15px] text-[var(--testo-tenue)]">{p.descrizione ?? p.ruolo}</span></span>
              <span className="text-oro-300 text-[28px]" aria-hidden>＋</span>
            </motion.button>
          </li>
        ))}
      </ul>
    </Foglio>
  );
}

function useUrlInvito(aperto: boolean) {
  const [url, setUrl] = useState(`${location.origin}${location.pathname}`);
  useEffect(() => {
    if (!aperto) return;
    const locale = ['localhost', '127.0.0.1', '::1', '[::1]'].includes(location.hostname);
    if (!locale) return;
    fetch('/api/info').then((r) => r.json()).then((d: { ip: string[]; port: number }) => {
      const ip = d.ip.find((x) => x.startsWith('192.168.') || x.startsWith('10.') || x.startsWith('172.')) ?? d.ip[0];
      if (ip) setUrl(`${location.protocol}//${ip}:${location.port || d.port}${location.pathname}`);
    }).catch(() => {});
  }, [aperto]);
  return url;
}

function Invita({ aperto, onChiudi }: { aperto: boolean; onChiudi: () => void }) {
  const url = useUrlInvito(aperto);
  const [src, setSrc] = useState('');
  useEffect(() => {
    if (!aperto) return;
    QRCode.toDataURL(url, { width: 560, margin: 1, color: { dark: '#0B1020', light: '#FBF5E9' }, errorCorrectionLevel: 'M' }).then(setSrc).catch(() => setSrc(''));
  }, [url, aperto]);
  return (
    <Foglio aperto={aperto} onChiudi={onChiudi} titolo="Invita nella rete">
      <h2 className="font-serif text-[28px] pr-14">Invita nella rete</h2>
      <p className="text-[19px] text-[var(--testo-tenue)]">Fai inquadrare questo codice con la fotocamera del telefono. Si apre Giardino: basta toccare «Sono nuovo».</p>
      <div className="mt-4 mx-auto w-full max-w-[320px] rounded-3xl bg-carta-50 p-4 shadow-[0_0_50px_rgba(255,211,110,.3)]">
        {src ? <img src={src} alt={`Codice QR per aprire ${url}`} className="w-full h-auto" /> : <div className="aspect-square" />}
      </div>
      <p className="mt-3 text-center text-[18px] break-all font-bold">{url}</p>
      <p className="mt-1 text-center text-[15px] text-[var(--testo-tenue)]">Funziona sulla stessa rete Wi-Fi.</p>
    </Foglio>
  );
}

// ---------------- interfaccia semplice ----------------
function ReteSemplice({ me }: { me: Persona }) {
  const { stato, online } = useRete();
  const chiamata = useChiamata();
  const contatti = collegati(stato, me.id).slice(0, 3);
  const [vocalePer, setVocalePer] = useState<Persona | null>(null);
  const [inviato, setInviato] = useState('');
  const ultimi = (da: Id) => Object.values(stato.messaggi).filter((m) => m.da === da && m.a === me.id).sort((a, b) => b.at - a.at);
  const segnaLetto = (m: Messaggio) => { if (!m.letto) invia({ t: 'aggiorna', c: 'messaggi', id: m.id, patch: { letto: true } }); };
  const perMe = Object.values(stato.promemoria).filter((p) => p.per === me.id && p.attivo);
  const demo = demoAttiva();
  return (
    <section className="px-4 pt-2 pb-6 max-w-2xl mx-auto">
      <h1 className="font-serif text-[36px] leading-tight text-center">Le mie persone</h1>
      {inviato && <p role="status" className="mt-3 rounded-2xl bg-[#1E7A45]/25 border border-[#1E7A45] px-4 py-3 text-[24px] font-bold text-center">✓ {inviato}</p>}
      <ul className="mt-4 space-y-5">
        {contatti.map(({ persona: p }, i) => {
          const nuovi = ultimi(p.id);
          return (
            <motion.li key={p.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 * i }}
              className="rounded-[32px] bg-notte-700 border-2 border-oro-300/30 p-5 shadow-[0_0_40px_rgba(255,211,110,.12)]">
              <div className="flex items-center gap-4">
                <Volto p={p} size={110} online={online.includes(p.id)} />
                <div>
                  <p className="font-serif text-[40px] leading-none">{p.nome}</p>
                  <p className="text-[22px] text-[var(--testo-tenue)] mt-1">{p.descrizione}</p>
                </div>
              </div>
              {nuovi[0] && (
                <div className="mt-4 rounded-2xl bg-carta-50 text-notte-900 p-3">
                  <p className="text-[22px] font-bold mb-2">{!nuovi[0].letto && <span className="mr-2 rounded-full bg-oro-300 px-2 py-0.5 text-[16px]">Nuovo</span>}{p.nome} ti ha lasciato un messaggio · {quando(nuovi[0].at)}</p>
                  {nuovi[0].audio
                    ? <Lettore src={nuovi[0].audio} durata={nuovi[0].durata} label={`Ascolta ${p.nome}`} onFine={() => segnaLetto(nuovi[0])} />
                    : <Bottone tono="oro" grande className="w-full" onClick={() => { parla(nuovi[0].testo ?? ''); segnaLetto(nuovi[0]); }}>🔊 Ascolta</Bottone>}
                </div>
              )}
              <div className="grid grid-cols-2 gap-3 mt-4">
                <Bottone tono="verde" grande className="min-h-[96px] text-[26px]" disabled={chiamata.fase !== 'nessuna'} onClick={() => chiama(p.id)} label={`Chiama ${p.nome}`}>📞 Chiama</Bottone>
                <Bottone tono="oro" grande className="min-h-[96px] text-[22px] leading-tight" onClick={() => setVocalePer(p)} label={`Lascia un vocale a ${p.nome}`}>🎙️ Lascia un vocale</Bottone>
              </div>
            </motion.li>
          );
        })}
      </ul>
      {contatti.length === 0 && <p className="text-[24px] text-center mt-8">Ancora nessuno nella tua rete.</p>}
      {demo && perMe.length > 0 && (
        <div className="mt-6">
          <h2 className="font-serif text-[24px] mb-2">Demo: promemoria per te</h2>
          <ListaPromemoria lista={perMe} io={me.id} mostraDa />
        </div>
      )}
      <Foglio aperto={!!vocalePer} onChiudi={() => setVocalePer(null)} titolo={`Vocale per ${vocalePer?.nome ?? ''}`}>
        {vocalePer && <VocaleSemplice p={vocalePer} io={me.id} onFatto={() => { setInviato(`Vocale inviato a ${vocalePer.nome}`); setVocalePer(null); setTimeout(() => setInviato(''), 5000); }} />}
      </Foglio>
    </section>
  );
}

function VocaleSemplice({ p, io, onFatto }: { p: Persona; io: Id; onFatto: () => void }) {
  const [audio, setAudio] = useState<string | null>(null);
  const [durata, setDurata] = useState(0);
  const [testo, setTesto] = useState('');
  return (
    <div className="space-y-4 semplice">
      <h2 className="font-serif text-[32px] pr-14">Un vocale per {p.nome}</h2>
      <Registratore onPronto={(a, d) => { setAudio(a); setDurata(d); }} />
      {!audio && <Campo etichetta="Oppure scrivi" valore={testo} onCambia={setTesto} righe={2} />}
      <Bottone tono="oro" grande className="w-full min-h-[96px] text-[28px]" disabled={!audio && !testo.trim()} onClick={() => { inviaVocale(io, p.id, audio, durata, testo); onFatto(); }}>Invia</Bottone>
    </div>
  );
}
