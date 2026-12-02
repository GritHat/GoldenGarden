// Assistente di Giardino: pulsante fisso con il microfono, pannello a tutto schermo con voce e chat.
// Agente locale a regole (intenti.ts): nessun modello linguistico, niente dati fuori dal dispositivo.
// Non parla mai di dosi, sintomi o diagnosi: rimanda a medico, farmacista, SSN e 112.
import { AnimatePresence, motion } from 'framer-motion';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useRete } from '../../core/rete';
import { useIo } from '../../core/io';
import { nuovoId, oggi, type Avviso, type Persona, type Segno } from '../../core/model';
import { PETALI } from '../../core/petali';
import { parla, zitto } from '../../core/voce';
import { ascolta, ascoltoDisponibile } from '../../core/ascolto';
import { nativo } from '../../core/nativo';
import { vai } from '../../shell/nav';
import type { Consiglio } from '../../data/assistente-consigli';
import { capisci } from './intenti';
import { collegati, rispondi, SUGGERIMENTI, type AzioneBottone, type Risposta } from './risposte';
import { consigliFiore } from './consigliFiore';

const MIC = 'M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3Zm-7 9a7 7 0 0 0 14 0M12 19v3M8 22h8';

function IconaMic({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={MIC} />
    </svg>
  );
}

/** Pulsante fisso (microfono) che apre l'assistente vocale / chat. */
export function PulsanteAssistente() {
  const { stato } = useRete();
  const io = useIo();
  const [aperto, setAperto] = useState(false);
  const me = io ? stato.persone[io] : undefined;
  // si apre dal tasto «Parla» al centro della barra in basso (evento dal guscio)
  useEffect(() => { const apri = () => setAperto(true); window.addEventListener('giardino:parla', apri); return () => window.removeEventListener('giardino:parla', apri); }, []);
  if (!io || !me) return null;
  return (
    <>
      <AnimatePresence>{aperto && <Pannello key="pannello" me={me} onChiudi={() => setAperto(false)} />}</AnimatePresence>
    </>
  );
}

type Voce = { id: string; da: 'io' | 'assistente'; risposta?: Risposta; testo: string; usato?: boolean };
type StatoVoce = 'fermo' | 'ascolto' | 'parla';

function Pannello({ me, onChiudi }: { me: Persona; onChiudi: () => void }) {
  const { stato, invia } = useRete();
  const semplice = !!me.semplice;
  const micOk = ascoltoDisponibile();
  const benvenuto = `Ciao ${me.nome}! ${micOk ? 'Tocca il microfono e parla' : 'Scrivi qui sotto'}, oppure scegli una domanda.`;
  const [voci, setVoci] = useState<Voce[]>([{ id: 'v0', da: 'assistente', testo: benvenuto, risposta: { testo: benvenuto, bottoni: [] } }]);
  const [detto, setDetto] = useState(benvenuto.length);
  const [statoVoce, setStatoVoce] = useState<StatoVoce>('fermo');
  const [testo, setTesto] = useState('');
  const [emergenza, setEmergenza] = useState<{ crisi: boolean } | null>(null);
  const [avvisati, setAvvisati] = useState<string[] | null>(null);
  const extra = useRef<Consiglio[]>([]);
  const giro = useRef(0);
  const turno = useRef(0); // ogni nuova risposta annulla la navigazione della precedente
  const timer = useRef<number | null>(null);
  const micRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { consigliFiore().then((c) => { extra.current = c; }); }, []);
  useEffect(() => { (micOk ? micRef.current : inputRef.current)?.focus(); }, [micOk]);
  useEffect(() => () => { turno.current++; zitto(); if (timer.current) clearTimeout(timer.current); }, []);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape' && !emergenza) onChiudi(); };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [onChiudi, emergenza]);

  const ultima = [...voci].reverse().find((v) => v.da === 'assistente')!;

  const dici = useCallback((r: Risposta, poi?: () => void) => {
    const mio = ++turno.current;
    if (timer.current) { clearTimeout(timer.current); timer.current = null; }
    setVoci((vs) => [...vs, { id: nuovoId('v'), da: 'assistente', testo: r.testo, risposta: r }]);
    setDetto(0);
    setStatoVoce('parla');
    let fatto = false;
    const fine = () => {
      if (fatto || mio !== turno.current) return;
      fatto = true;
      setStatoVoce('fermo');
      setDetto(r.testo.length);
      poi?.();
    };
    parla(r.testo, { onParola: (i) => { if (mio === turno.current) setDetto(i); }, onFine: fine });
    if (poi) timer.current = window.setTimeout(fine, Math.max(4000, r.testo.length * 90));
  }, []);

  const segnaUsato = (id: string) => setVoci((vs) => vs.map((v) => (v.id === id ? { ...v, usato: true } : v)));

  const chiudiE = useCallback((f: () => void) => { turno.current++; zitto(); f(); onChiudi(); }, [onChiudi]);

  const gestisci = useCallback((frase: string) => {
    const f = frase.trim();
    if (!f) return;
    turno.current++;
    zitto();
    setVoci((vs) => [...vs, { id: nuovoId('v'), da: 'io', testo: f }]);
    const intento = capisci(f);
    // "Ho bevuto un bicchiere d'acqua": il fiore si aggiorna subito (un passo in meno), con «Annulla» se ho capito male
    if (intento.tipo === 'segno') {
      const s: Segno = { id: nuovoId('s-'), persona: me.id, petalo: intento.petalo, quantita: intento.quantita, giorno: oggi(), at: Date.now(), da: me.id };
      invia({ t: 'metti', c: 'segni', doc: s });
      const p = PETALI.find((x) => x.id === intento.petalo)!;
      dici({ testo: `Fatto! Ho segnato ${p.nome.toLowerCase()} nel tuo fiore: il petalo cresce.`, bottoni: [
        { etichetta: 'Guarda il mio fiore', azione: { tipo: 'vai', schermata: 'fiore' }, tono: 'si' },
        { etichetta: 'Annulla, ho sbagliato', azione: { tipo: 'annullaSegno', id: s.id }, tono: 'no' },
      ] });
      return;
    }
    const r = rispondi(intento, { stato, io: me.id, consigliExtra: extra.current, giro: giro.current++ });
    if (r.emergenza) { setEmergenza(r.emergenza); setAvvisati(null); }
    const nav = r.naviga;
    dici(r, nav ? () => chiudiE(() => vai(nav.schermata, nav.id)) : undefined);
  }, [stato, me.id, dici, chiudiE, invia]);

  const avvisaRete = () => {
    const persone = collegati(stato, me.id);
    for (const p of persone) {
      const a: Avviso = {
        id: nuovoId('av-'), per: p.id, su: me.id, tipo: 'sistema', at: Date.now(),
        titolo: `${me.nome} chiede aiuto`,
        testo: `${me.nome} ha toccato «Avvisa la mia rete». Chiama subito ${me.nome}. Se non risponde, chiama il 112.`,
      };
      invia({ t: 'metti', c: 'avvisi', doc: a });
    }
    setAvvisati(persone.map((p) => p.nome));
  };

  const chiama112 = (e?: React.MouseEvent) => {
    const n = nativo();
    if (n?.chiama) { e?.preventDefault(); n.chiama('112'); }
    else if (!e) location.href = 'tel:112';
  };

  const azione = (v: Voce, a: AzioneBottone) => {
    switch (a.tipo) {
      case 'segna': {
        segnaUsato(v.id);
        const s: Segno = { id: nuovoId('s-'), persona: me.id, petalo: a.petalo, quantita: a.quantita, giorno: oggi(), at: Date.now(), da: me.id };
        invia({ t: 'metti', c: 'segni', doc: s });
        const p = PETALI.find((x) => x.id === a.petalo)!;
        dici({ testo: `Fatto! Ho segnato ${p.nome.toLowerCase()} nel tuo fiore. Il petalo cresce.`, bottoni: [] });
        break;
      }
      case 'annullaSegno':
        segnaUsato(v.id);
        invia({ t: 'togli', c: 'segni', id: a.id });
        dici({ testo: 'Ho tolto il segno. Il fiore è come prima.', bottoni: [] });
        break;
      case 'annulla':
        segnaUsato(v.id);
        dici({ testo: 'Va bene, non segno niente.', bottoni: [] });
        break;
      case 'vai':
        chiudiE(() => vai(a.schermata, a.id));
        break;
      case 'dici':
        gestisci(a.frase);
        break;
      case 'tel112':
        chiama112();
        break;
      case 'avvisaRete':
        avvisaRete();
        break;
    }
  };

  const ascoltaOra = async () => {
    if (statoVoce === 'ascolto') return;
    turno.current++;
    zitto();
    if (!micOk) { inputRef.current?.focus(); return; }
    setStatoVoce('ascolto');
    const frase = await ascolta();
    setStatoVoce('fermo');
    if (frase) gestisci(frase);
    else dici({ testo: 'Non ho sentito bene. Tocca di nuovo il microfono, oppure scrivi qui sotto.', bottoni: [] });
  };

  const invio = (e: React.FormEvent) => { e.preventDefault(); gestisci(testo); setTesto(''); };

  const tTesto = semplice ? 'text-[30px]' : 'text-[24px]';
  const tBottone = semplice ? 'text-[24px] min-h-[72px]' : 'text-[20px] min-h-[60px]';
  const micLato = semplice ? 150 : 116;
  const r = ultima.risposta;
  const storia = voci.slice(1, -1);

  return (
    <motion.div
      role="dialog" aria-modal="true" aria-label="Assistente"
      initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 40 }} transition={{ duration: 0.22 }}
      className={`fixed inset-0 z-50 bg-notte-900 overflow-y-auto ${semplice ? 'semplice' : ''}`}
    >
      <div className="max-w-2xl mx-auto min-h-full flex flex-col px-4 pt-[max(12px,env(safe-area-inset-top))] pb-[max(20px,env(safe-area-inset-bottom))] gap-5">
        <header className="flex items-center gap-3">
          <h2 className="font-serif text-[28px] flex-1">Assistente</h2>
          <button type="button" onClick={onChiudi} className="min-h-[56px] min-w-[56px] px-5 rounded-full bg-notte-700 border border-white/15 text-[20px]" aria-label="Chiudi l'assistente">
            Chiudi ✕
          </button>
        </header>

        {/* Sottotitoli grandi dell'ultima risposta, a karaoke mentre la voce parla */}
        <section className="rounded-3xl bg-notte-700 border border-oro-300/30 p-5" aria-live="polite" data-assistente="risposta">
          <p className={`${tTesto} leading-snug font-bold`}>
            <span className="text-carta-50">{ultima.testo.slice(0, detto)}</span>
            <span className="text-carta-50/50">{ultima.testo.slice(detto)}</span>
          </p>
          {r?.fonte && (
            <p className="mt-3 text-[16px] text-[var(--testo-tenue)]">
              Fonte: {r.fonte.url ? <a className="underline" href={r.fonte.url} target="_blank" rel="noreferrer">{r.fonte.nome}</a> : r.fonte.nome}
            </p>
          )}
          {r && r.bottoni.length > 0 && !ultima.usato && !r.emergenza && (
            <div className={`mt-4 grid gap-3 ${r.bottoni.some((b) => b.tono === 'si') ? 'grid-cols-2' : 'grid-cols-1'}`}>
              {r.bottoni.map((b, i) => (
                <button key={i} type="button" onClick={() => azione(ultima, b.azione)}
                  className={`rounded-2xl px-4 py-3 font-bold ${b.tono === 'si' ? 'bg-foglia-400 text-notte-900 text-[28px] min-h-[80px]' : b.tono === 'no' ? 'bg-notte-600 border-2 border-white/30 text-[28px] min-h-[80px]' : `${tBottone} bg-notte-600 border border-white/15 text-left`}`}>
                  {b.etichetta}
                </button>
              ))}
            </div>
          )}
        </section>

        {micOk ? (
          <div className="flex flex-col items-center gap-2">
            <motion.button
              ref={micRef} type="button" onClick={ascoltaOra}
              aria-label={statoVoce === 'ascolto' ? 'Ti sto ascoltando' : 'Tocca e parla'}
              animate={statoVoce === 'ascolto' ? { scale: [1, 1.08, 1] } : { scale: 1 }}
              transition={statoVoce === 'ascolto' ? { repeat: Infinity, duration: 1.2 } : { duration: 0.2 }}
              className={`rounded-full flex items-center justify-center text-notte-900 ${statoVoce === 'ascolto' ? 'bg-movimento-400' : 'bg-oro-300'} shadow-[0_0_40px_rgba(255,211,110,0.35)]`}
              style={{ width: micLato, height: micLato }}
            >
              <IconaMic size={Math.round(micLato * 0.48)} />
            </motion.button>
            <p className="text-[20px] text-[var(--testo-tenue)]">
              {statoVoce === 'ascolto' ? 'Ti ascolto…' : statoVoce === 'parla' ? 'Sto parlando… tocca per interrompermi' : 'Tocca e parla'}
            </p>
          </div>
        ) : (
          <p className="text-[20px] text-[var(--testo-tenue)] text-center">Il microfono non è disponibile qui: scrivi la tua domanda nel campo qui sotto.</p>
        )}

        <form onSubmit={invio} className="flex gap-3">
          <label htmlFor="assistente-testo" className="sr-only">Scrivi la tua domanda</label>
          <input id="assistente-testo" ref={inputRef} value={testo} onChange={(e) => setTesto(e.target.value)}
            placeholder="Scrivi qui…" autoComplete="off" enterKeyHint="send"
            className={`flex-1 min-w-0 rounded-2xl bg-carta-50 text-notte-900 px-4 ${semplice || !micOk ? 'text-[26px] min-h-[76px]' : 'text-[22px] min-h-[64px]'} placeholder:text-notte-900/50`} />
          <button type="submit" className="rounded-2xl bg-oro-300 text-notte-900 font-bold px-5 text-[22px] min-w-[96px]" aria-label="Invia la domanda">Invia</button>
        </form>

        <section aria-label="Domande pronte">
          <p className="text-[18px] text-[var(--testo-tenue)] mb-2">Puoi chiedere:</p>
          <div className={`grid gap-3 ${semplice ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'}`}>
            {(semplice ? SUGGERIMENTI.slice(0, 4) : SUGGERIMENTI).map((s) => (
              <button key={s} type="button" onClick={() => gestisci(s)}
                className={`${tBottone} rounded-2xl bg-notte-700 border border-white/15 px-4 py-3 text-left`}>
                «{s}»
              </button>
            ))}
          </div>
        </section>

        {!semplice && storia.length > 0 && (
          <section aria-label="Conversazione" className="space-y-2">
            <p className="text-[18px] text-[var(--testo-tenue)]">Conversazione</p>
            {storia.map((v) => (
              <p key={v.id} className={`text-[18px] rounded-2xl px-4 py-2 max-w-[85%] ${v.da === 'io' ? 'ml-auto bg-oro-300/15 text-right' : 'bg-notte-700'}`}>
                {v.testo}
              </p>
            ))}
          </section>
        )}

        <p className="text-center text-[15px] text-[var(--testo-tenue)] mt-auto">
          Non sostituisce medico, farmacista o SSN. Voce sintetica. In emergenza chiama il{' '}
          <a href="tel:112" onClick={chiama112} className="font-bold text-carta-50 underline">112</a>.
        </p>
      </div>

      <AnimatePresence>
        {emergenza && (
          <motion.div
            role="alertdialog" aria-modal="true" aria-label="Emergenza: chiama il 112" data-assistente="emergenza"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] bg-rosso112 text-white overflow-y-auto"
          >
            <div className="max-w-xl mx-auto min-h-full flex flex-col items-center justify-center gap-6 px-5 py-10 text-center">
              <p className="text-[30px] font-bold leading-tight">
                {emergenza.crisi ? 'Non sei sola, non sei solo. Chiama subito il 112: rispondono sempre.' : 'Chiama subito il 112.'}
              </p>
              <a href="tel:112" onClick={chiama112} aria-label="Chiama il 112"
                className="w-full max-w-sm rounded-[32px] bg-white text-rosso112 font-bold text-[64px] leading-none py-10 shadow-2xl">
                📞 112
              </a>
              {avvisati === null ? (
                <button type="button" onClick={avvisaRete} className="w-full max-w-sm min-h-[80px] rounded-3xl bg-notte-900 text-white text-[26px] font-bold border-4 border-white/70">
                  Avvisa la mia rete
                </button>
              ) : (
                <p className="text-[24px] font-bold" role="status">
                  {avvisati.length ? `Ho avvisato ${avvisati.join(', ')}.` : 'Non hai ancora persone collegate da avvisare. Chiama il 112.'}
                </p>
              )}
              <button type="button" onClick={() => { setEmergenza(null); zitto(); }} className="min-h-[60px] px-6 rounded-full border-2 border-white/80 text-[20px]">
                Torna indietro
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
