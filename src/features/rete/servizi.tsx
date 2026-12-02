// ServiziRete: sempre montato. Fa scattare promemoria e chiamate programmate per chi usa il dispositivo,
// mostra le chiamate (vere e programmate) a tutto schermo, avvisa dei nuovi messaggi e sincronizza gli allarmi nativi.
import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { invia, segnala, statoCorrente, suSegnale, useRete } from '../../core/rete';
import { ioCorrente, useIo } from '../../core/io';
import { nuovoId, oggi, type Id, type Messaggio, type Persona, type Promemoria } from '../../core/model';
import { PETALI } from '../../core/petali';
import { parla, zitto } from '../../core/voce';
import { nativo } from '../../core/nativo';
import { avviaChiamate, chiudi, rifiuta, rispondi, useChiamata } from './chiamata';
import { silenzio, squilla, tono } from './suoni';
import { Bottone, Lettore, Volto } from './ui';
import { daFarScattare, giorniNativi } from './util';

// ---------- bus locale per "Fai scattare ora" (modalità demo) ----------
const busScatta = new Set<(id: Id) => void>();
/** Fa scattare subito un promemoria sul dispositivo del destinatario (anche se è questo). */
export function faiScattare(p: Promemoria) {
  if (p.per === ioCorrente()) busScatta.forEach((f) => f(p.id));
  else segnala(p.per, 'rete:scatta', { id: p.id });
}

const CHIAVE_RINVII = 'giardino:rete:rinvii';
const leggiRinvii = (): Record<Id, number> => { try { return JSON.parse(localStorage.getItem(CHIAVE_RINVII) || '{}'); } catch { return {}; } };
const scriviRinvii = (r: Record<Id, number>) => { try { localStorage.setItem(CHIAVE_RINVII, JSON.stringify(r)); } catch { /* */ } };

const persona = (id: Id): Persona | undefined => statoCorrente().persone[id];

export function ServiziRete() {
  const io = useIo();
  const { stato } = useRete();
  const [coda, setCoda] = useState<Id[]>([]);
  const giaScattati = useRef(new Set<string>());

  const accoda = useCallback((id: Id) => setCoda((c) => (c.includes(id) ? c : [...c, id])), []);
  const togliDallaCoda = useCallback((id: Id) => setCoda((c) => c.filter((x) => x !== id)), []);

  // chiamate WebRTC in arrivo
  useEffect(() => avviaChiamate(), []);

  // "Fai scattare ora" (demo): da questo dispositivo o da un altro
  useEffect(() => {
    const f = (id: Id) => accoda(id);
    busScatta.add(f);
    const via = suSegnale((s) => {
      if (s.tipoSegnale === 'rete:scatta' && s.a === ioCorrente()) {
        const id = (s.dati as { id?: string })?.id;
        if (id && statoCorrente().promemoria[id]) accoda(id);
      }
    });
    return () => { busScatta.delete(f); via(); };
  }, [accoda]);

  // orologio: ogni 15 s controlla promemoria e rinvii
  useEffect(() => {
    if (!io) return;
    const controlla = () => {
      const s = statoCorrente();
      const adesso = new Date();
      const g = oggi(adesso);
      for (const p of Object.values(s.promemoria)) {
        if (p.per !== io) continue;
        const k = `${p.id}:${g}`;
        if (giaScattati.current.has(k)) continue;
        if (daFarScattare(p, adesso)) {
          giaScattati.current.add(k);
          invia({ t: 'aggiorna', c: 'promemoria', id: p.id, patch: { scattato: { ...(p.scattato ?? {}), [g]: Date.now() } } });
          accoda(p.id);
        }
      }
      const rinvii = leggiRinvii();
      let cambiato = false;
      for (const [id, at] of Object.entries(rinvii)) {
        if (at <= Date.now()) { delete rinvii[id]; cambiato = true; if (s.promemoria[id]) accoda(id); }
      }
      if (cambiato) scriviRinvii(rinvii);
    };
    const t0 = window.setTimeout(controlla, 1500); // dopo l'arrivo dello stato
    const t = window.setInterval(controlla, 15000);
    return () => { clearTimeout(t0); clearInterval(t); };
  }, [io, accoda]);

  // allarmi nativi (app Android): sincronizza i miei promemoria attivi
  useEffect(() => {
    const n = nativo();
    if (!io || !n?.programma) return;
    const CH = 'giardino:rete:nativi';
    let prima: Record<string, string> = {};
    try { prima = JSON.parse(localStorage.getItem(CH) || '{}'); } catch { /* */ }
    const ora: Record<string, string> = {};
    for (const p of Object.values(stato.promemoria)) {
      if (p.per !== io || !p.attivo) continue;
      const da = stato.persone[p.da]?.nome;
      const json = JSON.stringify({
        id: p.id,
        titolo: p.tipo === 'chiamata-programmata' ? `${da ?? 'Qualcuno'} ti chiama` : p.titolo,
        testo: p.tipo === 'chiamata-programmata' ? p.titolo : p.testo ?? (da ? `Da ${da}` : ''),
        ora: p.ora,
        giorni: giorniNativi(p.ricorrenza),
      });
      ora[p.id] = json;
      if (prima[p.id] !== json) { try { n.programma(json); } catch { /* */ } }
    }
    for (const id of Object.keys(prima)) if (!ora[id]) { try { n.annulla?.(id); } catch { /* */ } }
    try { localStorage.setItem(CH, JSON.stringify(ora)); } catch { /* */ }
  }, [io, stato.promemoria, stato.persone]);

  const attuale = coda.map((id) => stato.promemoria[id]).find(Boolean);
  useEffect(() => { // pulisce dalla coda i promemoria cancellati
    if (coda.length && !attuale) setCoda([]);
  }, [coda, attuale]);

  const fatto = (p: Promemoria) => {
    const me = ioCorrente();
    if (me && p.petalo) {
      const def = PETALI.find((x) => x.id === p.petalo);
      invia({ t: 'metti', c: 'segni', doc: { id: nuovoId('s-'), persona: me, petalo: p.petalo, quantita: def?.passo ?? 1, giorno: oggi(), at: Date.now(), da: me } });
    }
    if (me && p.da !== me) {
      const nome = persona(me)?.nome ?? 'Qualcuno';
      invia({ t: 'metti', c: 'avvisi', doc: { id: nuovoId('av-'), per: p.da, su: me, tipo: 'promemoria', titolo: `${nome} ha detto «Fatto»`, testo: `«${p.titolo}»: ${nome} l'ha segnato alle ${new Date().toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}.`, at: Date.now() } });
    }
    tono('fatto');
    togliDallaCoda(p.id);
  };
  const piuTardi = (p: Promemoria) => {
    const r = leggiRinvii();
    r[p.id] = Date.now() + 10 * 60000;
    scriviRinvii(r);
    togliDallaCoda(p.id);
  };

  if (!io) return null;
  return (
    <>
      <AnimatePresence>
        {attuale && attuale.tipo === 'chiamata-programmata' && <ChiamataProgrammata key={attuale.id} p={attuale} onFatto={() => fatto(attuale)} onPiuTardi={() => piuTardi(attuale)} />}
        {attuale && attuale.tipo === 'promemoria' && <SchedaPromemoria key={attuale.id} p={attuale} onFatto={() => fatto(attuale)} onPiuTardi={() => piuTardi(attuale)} />}
      </AnimatePresence>
      <SchermoChiamata />
      <ToastMessaggi io={io} />
    </>
  );
}

// ---------------- chiamata WebRTC a tutto schermo ----------------
function durataTesto(ms: number) { const s = Math.floor(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }

function SchermoChiamata() {
  const c = useChiamata();
  const [, tick] = useState(0);
  useEffect(() => { if (c.fase !== 'in-corso') return; const t = setInterval(() => tick((x) => x + 1), 1000); return () => clearInterval(t); }, [c.fase]);
  const p = c.con ? persona(c.con) : undefined;
  const aperto = c.fase !== 'nessuna' && !!p;
  // vivavoce: solo nell'app Android (il browser non permette di scegliere l'altoparlante)
  const ponte = nativo();
  const [vivavoce, setVivavoce] = useState(false);
  // all'inizio della chiamata: auricolare, come un telefono normale; alla fine si torna allo stato normale
  const toccato = useRef(false);
  useEffect(() => {
    if (c.fase !== 'in-corso' || !ponte?.vivavoce) return;
    toccato.current = false;
    setVivavoce(false);
    // la WebView sceglie l'altoparlante qualche istante dopo l'avvio dell'audio: riapplichiamo l'auricolare
    const tempi = [0, 700, 1600, 3000].map((ms) => setTimeout(() => { if (!toccato.current) ponte.vivavoce?.(false); }, ms));
    return () => tempi.forEach(clearTimeout);
  }, [c.fase, ponte]);
  useEffect(() => { if ((c.fase === 'finita' || c.fase === 'nessuna') && vivavoce) { ponte?.vivavoce?.(false); setVivavoce(false); } }, [c.fase, vivavoce, ponte]);
  const cambiaVivavoce = () => { toccato.current = true; const v = !vivavoce; setVivavoce(v); ponte?.vivavoce?.(v); };
  return (
    <AnimatePresence>
      {aperto && p && (
        <motion.div key="chiamata" role="dialog" aria-modal="true" aria-label={`Chiamata con ${p.nome}`}
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className="sempre-scuro fixed inset-0 z-[60] flex flex-col items-center justify-between px-6 py-[max(40px,env(safe-area-inset-top))] text-center"
          style={{ background: `radial-gradient(90% 60% at 50% 30%, color-mix(in srgb, ${p.colore} 30%, #18213D) 0%, #0B1020 70%)` }}>
          <div className="mt-6">
            <p className="text-[22px] text-[var(--testo-tenue)]">
              {c.fase === 'in-arrivo' ? 'Chiamata in arrivo' : c.fase === 'in-uscita' ? 'Sto chiamando…' : c.fase === 'in-corso' ? 'In chiamata' : 'Fine chiamata'}
            </p>
            <h2 className="font-serif text-[44px] leading-tight mt-1">{c.fase === 'in-arrivo' ? `${p.nome} ti chiama` : p.nome}</h2>
            {c.fase === 'in-corso' && <p className="text-[28px] tabular-nums mt-2" aria-live="off">{durataTesto(Date.now() - (c.inizio ?? Date.now()))}</p>}
            {c.fase === 'in-corso' && c.microfono === false && <p className="text-[18px] text-ambra-400 mt-2">Microfono non disponibile: puoi ascoltare.</p>}
            {c.fase === 'finita' && <p className="text-[22px] mt-3" aria-live="assertive">{c.nota}</p>}
          </div>
          <Pulsazione p={p} attiva={c.fase === 'in-arrivo' || c.fase === 'in-uscita'} parla={c.fase === 'in-corso'} />
          <div className="w-full max-w-md mb-6">
            {c.fase === 'in-arrivo' && (
              <div className="grid grid-cols-2 gap-4">
                <Bottone tono="rosso" grande onClick={rifiuta} label="Rifiuta la chiamata" className="min-h-[96px] text-[26px]">Rifiuta</Bottone>
                <Bottone tono="verde" grande onClick={rispondi} label="Rispondi alla chiamata" className="min-h-[96px] text-[26px]">Rispondi</Bottone>
              </div>
            )}
            {(c.fase === 'in-uscita' || c.fase === 'in-corso') && ponte?.vivavoce && (
              <button onClick={cambiaVivavoce} aria-pressed={vivavoce} aria-label={vivavoce ? 'Vivavoce attivo: tocca per spegnerlo' : 'Attiva il vivavoce'}
                className={`w-full min-h-[84px] mb-4 rounded-[28px] text-[26px] font-bold border-4 flex items-center justify-center gap-3 ${vivavoce ? 'bg-carta-50 text-notte-900 border-carta-50' : 'bg-transparent text-carta-50 border-white/40'}`}>
                <span aria-hidden>{vivavoce ? '🔊' : '🔈'}</span> {vivavoce ? 'Vivavoce acceso' : 'Vivavoce'}
              </button>
            )}
            {(c.fase === 'in-uscita' || c.fase === 'in-corso') && (
              <Bottone tono="rosso" grande onClick={() => chiudi()} label="Chiudi la chiamata" className="w-full min-h-[104px] text-[30px]">Chiudi</Bottone>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function Pulsazione({ p, attiva, parla: inVoce }: { p: Persona; attiva: boolean; parla?: boolean }) {
  return (
    <div className="relative grid place-items-center" style={{ width: 260, height: 260 }}>
      {(attiva || inVoce) && [0, 1, 2].map((i) => (
        <motion.span key={i} className="absolute rounded-full border-2 border-oro-300/60" style={{ width: 180, height: 180 }}
          animate={{ scale: [1, 1.6], opacity: [0.7, 0] }} transition={{ duration: inVoce ? 2.6 : 1.8, repeat: Infinity, delay: i * (inVoce ? 0.85 : 0.6), ease: 'easeOut' }} />
      ))}
      <motion.div animate={attiva ? { rotate: [-4, 4, -4] } : { rotate: 0 }} transition={{ duration: 0.4, repeat: attiva ? Infinity : 0 }}>
        <Volto p={p} size={180} alone />
      </motion.div>
    </div>
  );
}

// ---------------- chiamata programmata (pre-registrata) ----------------
function ChiamataProgrammata({ p, onFatto, onPiuTardi }: { p: Promemoria; onFatto: () => void; onPiuTardi: () => void }) {
  const da = persona(p.da);
  const [fase, setFase] = useState<'squilla' | 'ascolta' | 'fine'>('squilla');
  const [detto, setDetto] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  useEffect(() => { squilla('arrivo'); return () => { silenzio(); zitto(); audioRef.current?.pause(); }; }, []);

  const riproduci = () => {
    setFase('ascolta');
    setDetto(0);
    if (p.audio) {
      const a = new Audio(p.audio);
      audioRef.current = a;
      a.onended = () => setFase('fine');
      a.onerror = () => setFase('fine');
      a.play().catch(() => setFase('fine'));
    } else {
      const testo = p.testo || p.titolo;
      parla(testo, { onParola: setDetto, onFine: () => setFase('fine') });
    }
  };
  const rispondiOra = () => { silenzio(); riproduci(); };
  const testo = p.testo || p.titolo;
  const nome = da?.nome ?? 'Qualcuno';

  return (
    <motion.div role="dialog" aria-modal="true" aria-label={`${nome} ti chiama`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="sempre-scuro fixed inset-0 z-[55] flex flex-col items-center justify-between px-6 py-[max(36px,env(safe-area-inset-top))] text-center overflow-y-auto"
      style={{ background: `radial-gradient(90% 60% at 50% 30%, color-mix(in srgb, ${da?.colore ?? '#FFD36E'} 30%, #18213D) 0%, #0B1020 70%)` }}>
      <div className="mt-4">
        <p className="text-[22px] text-[var(--testo-tenue)]">{fase === 'squilla' ? 'Chiamata in arrivo' : fase === 'ascolta' ? `${nome} ti dice:` : 'Fine del messaggio'}</p>
        <h2 className="font-serif text-[44px] leading-tight mt-1">{nome} ti chiama</h2>
        <p className="text-[20px] mt-1 font-mano text-oro-300 text-[30px]">{p.titolo}</p>
      </div>
      {da && fase === 'squilla' && <Pulsazione p={da} attiva />}
      {fase !== 'squilla' && (
        <div className="w-full max-w-xl my-6">
          {da && <div className="flex justify-center mb-5"><Pulsazione p={da} attiva={false} parla={fase === 'ascolta'} /></div>}
          {!p.audio && (
            <p className="text-[30px] leading-snug font-bold" aria-live="polite">
              <span className="text-oro-300">{testo.slice(0, detto)}</span><span className="text-white/45">{testo.slice(detto)}</span>
            </p>
          )}
          {!p.audio && <p className="text-[15px] text-[var(--testo-tenue)] mt-3">Voce sintetica che legge il testo scritto da {nome}.</p>}
          {p.audio && p.testo && <p className="text-[26px] leading-snug">{p.testo}</p>}
          {p.audio && <p className="text-[17px] text-[var(--testo-tenue)] mt-3">Messaggio registrato da {nome}.</p>}
        </div>
      )}
      <div className="w-full max-w-md mb-4 space-y-3">
        {fase === 'squilla' && (
          <div className="grid grid-cols-2 gap-4">
            <Bottone tono="scuro" grande onClick={() => { silenzio(); onPiuTardi(); }} label="Più tardi, tra 10 minuti" className="min-h-[96px] text-[24px]">Più tardi</Bottone>
            <Bottone tono="verde" grande onClick={rispondiOra} label="Rispondi" className="min-h-[96px] text-[26px]">Rispondi</Bottone>
          </div>
        )}
        {fase === 'ascolta' && <Bottone tono="scuro" grande onClick={() => { zitto(); audioRef.current?.pause(); setFase('fine'); }} className="w-full">Basta così</Bottone>}
        {fase === 'fine' && (
          <>
            <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 16 }}>
              <Bottone tono="verde" grande onClick={onFatto} label="Fatto" className="w-full min-h-[120px] text-[40px]">Fatto ✓</Bottone>
            </motion.div>
            <div className="grid grid-cols-2 gap-3">
              <Bottone tono="scuro" onClick={riproduci}>Riascolta</Bottone>
              <Bottone tono="scuro" onClick={onPiuTardi}>Più tardi</Bottone>
            </div>
          </>
        )}
      </div>
    </motion.div>
  );
}

// ---------------- promemoria semplice ----------------
function SchedaPromemoria({ p, onFatto, onPiuTardi }: { p: Promemoria; onFatto: () => void; onPiuTardi: () => void }) {
  const da = persona(p.da);
  const def = p.petalo ? PETALI.find((x) => x.id === p.petalo) : undefined;
  useEffect(() => { tono('messaggio'); const t = setTimeout(() => parla(`${p.titolo}. ${p.testo ?? ''}`), 600); return () => { clearTimeout(t); zitto(); }; }, [p.id]); // eslint-disable-line
  return (
    <motion.div className="fixed inset-0 z-[50] flex items-center justify-center p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />
      <motion.div role="alertdialog" aria-modal="true" aria-label={`Promemoria: ${p.titolo}`}
        initial={{ y: 40, scale: 0.95 }} animate={{ y: 0, scale: 1 }} exit={{ y: 40, opacity: 0 }}
        className="relative w-full max-w-lg rounded-[32px] bg-carta-50 text-notte-900 p-6 shadow-[0_0_80px_rgba(255,211,110,.35)]">
        <div className="flex items-center gap-3">
          {da && <Volto p={da} size={64} />}
          <div className="text-left">
            <p className="text-[18px] text-notte-900/70">Promemoria {da ? `da ${da.nome}` : ''} · ore {p.ora}</p>
            <h2 className="font-serif text-[34px] leading-tight">{p.titolo}</h2>
          </div>
        </div>
        {p.testo && <p className="text-[24px] leading-snug mt-4 font-mano text-[30px]">«{p.testo}»</p>}
        {p.audio && <div className="mt-4"><Lettore src={p.audio} /></div>}
        {def && <p className="mt-3 text-[18px] flex items-center gap-2"><span className="w-4 h-4 rounded-full inline-block" style={{ background: def.colore }} /> Con «Fatto» si colora il petalo {def.nome.toLowerCase()}.</p>}
        <div className="grid grid-cols-2 gap-3 mt-6">
          <Bottone tono="scuro" grande onClick={onPiuTardi} label="Più tardi, tra 10 minuti">Più tardi</Bottone>
          <Bottone tono="verde" grande onClick={onFatto} label="Fatto" className="text-[28px]">Fatto ✓</Bottone>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ---------------- toast dei nuovi messaggi ----------------
function ToastMessaggi({ io }: { io: Id }) {
  const { stato } = useRete();
  const visti = useRef(new Set<Id>());
  const montato = useRef(Date.now() - 5000);
  const [toast, setToast] = useState<Messaggio | null>(null);
  useEffect(() => {
    const nuovi = Object.values(stato.messaggi)
      .filter((m) => m.a === io && !m.letto && m.at > montato.current && !visti.current.has(m.id))
      .sort((a, b) => b.at - a.at);
    nuovi.forEach((m) => visti.current.add(m.id));
    if (nuovi[0]) { setToast(nuovi[0]); tono('messaggio'); }
  }, [stato.messaggi, io]);

  const da = toast ? stato.persone[toast.da] : undefined;
  const ascolta = () => {
    if (!toast) return;
    invia({ t: 'aggiorna', c: 'messaggi', id: toast.id, patch: { letto: true } });
    if (toast.tipo === 'testo' && toast.testo) { parla(toast.testo); setToast(null); }
  };
  return (
    <AnimatePresence>
      {toast && da && (
        <motion.div key={toast.id} role="status" aria-live="assertive"
          initial={{ y: -120, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -120, opacity: 0 }}
          className="fixed top-3 inset-x-3 z-[45] mx-auto max-w-xl rounded-3xl bg-carta-50 text-notte-900 p-4 shadow-[0_20px_60px_rgba(0,0,0,.5)]">
          <div className="flex items-center gap-3">
            <Volto p={da} size={60} />
            <div className="flex-1 min-w-0">
              <p className="text-[22px] font-bold">{da.nome} ti ha lasciato {toast.tipo === 'vocale' ? 'un vocale' : 'un messaggio'}</p>
              {toast.tipo === 'testo' && <p className="text-[19px] truncate">«{toast.testo}»</p>}
            </div>
          </div>
          {toast.tipo === 'vocale' && toast.audio ? (
            <div className="mt-3 flex items-center gap-3">
              <div className="flex-1"><Lettore src={toast.audio} durata={toast.durata} label={`Ascolta il vocale di ${da.nome}`} onFine={ascolta} /></div>
              <Bottone tono="scuro" onClick={() => setToast(null)} label="Chiudi l'avviso">Chiudi</Bottone>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 mt-3">
              <Bottone tono="scuro" onClick={() => setToast(null)}>Chiudi</Bottone>
              <Bottone tono="oro" onClick={ascolta}>Ascolta</Bottone>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
