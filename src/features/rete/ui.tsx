// Componenti visivi della rete: volto, bottoni grandi, foglio a comparsa, registratore, lettore, scelta ora.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { Persona, PetaloId, Ricorrenza } from '../../core/model';
import { oggi } from '../../core/model';
import { PETALI } from '../../core/petali';
import { GIORNI_BREVI, iniziale } from './util';
import { MAX_SECONDI, useRegistratore } from './registratore';

/** Volto di una persona: cerchio colorato con l'iniziale, alone d'oro, pallino verde se online. */
export function Volto({ p, size = 72, online, alone, badge }: { p: Persona; size?: number; online?: boolean; alone?: boolean; badge?: number }) {
  return (
    <span className="relative inline-grid place-items-center rounded-full shrink-0"
      style={{
        width: size, height: size,
        background: `radial-gradient(circle at 35% 30%, ${p.colore}, color-mix(in srgb, ${p.colore} 55%, #0B1020))`,
        boxShadow: alone ? `0 0 0 4px #FFD36E, 0 0 32px 8px rgba(255,211,110,.55)` : `0 0 0 3px color-mix(in srgb, ${p.colore} 45%, transparent), 0 8px 24px rgba(0,0,0,.4)`,
      }} aria-hidden>
      <span className="font-serif font-semibold text-white" style={{ fontSize: size * 0.46, lineHeight: 1, textShadow: '0 2px 6px rgba(0,0,0,.35)' }}>{iniziale(p.nome)}</span>
      {online && (
        <span className="absolute rounded-full bg-[#3ddc84] ring-[3px] ring-notte-900" style={{ width: Math.max(14, size * 0.22), height: Math.max(14, size * 0.22), right: size * 0.01, top: size * 0.01 }}>
          <span className="absolute inset-0 rounded-full bg-[#3ddc84] animate-ping opacity-60" />
        </span>
      )}
      {!!badge && (
        <span className="absolute -left-1 -top-1 min-w-[28px] h-[28px] px-1.5 rounded-full bg-oro-300 text-notte-900 text-[16px] font-bold grid place-items-center">{badge}</span>
      )}
    </span>
  );
}

type Tono = 'oro' | 'verde' | 'rosso' | 'scuro' | 'chiaro';
const TONI: Record<Tono, string> = {
  oro: 'bg-oro-300 text-notte-900 shadow-[0_8px_30px_rgba(255,211,110,.35)]',
  verde: 'bg-[#2FB765] text-white shadow-[0_8px_30px_rgba(47,183,101,.35)]',
  rosso: 'bg-rosso112 text-white shadow-[0_8px_30px_rgba(215,38,61,.35)]',
  scuro: 'bg-notte-600 text-carta-50 border border-white/10',
  chiaro: 'bg-carta-50 text-notte-900',
};

export function Bottone({ children, onClick, tono = 'scuro', grande, disabled, label, className = '', type = 'button' }:
  { children: ReactNode; onClick?: () => void; tono?: Tono; grande?: boolean; disabled?: boolean; label?: string; className?: string; type?: 'button' | 'submit' }) {
  return (
    <motion.button type={type} whileTap={{ scale: 0.97 }} onClick={onClick} disabled={disabled} aria-label={label}
      className={`rounded-2xl font-bold flex items-center justify-center gap-3 disabled:opacity-40 ${grande ? 'min-h-[72px] px-6 text-[22px]' : 'min-h-[56px] px-5 text-[19px]'} ${TONI[tono]} ${className}`}>
      {children}
    </motion.button>
  );
}

/** Foglio che sale dal basso, a tutta larghezza su telefono. Esc o tocco fuori per chiudere. */
export function Foglio({ aperto, onChiudi, titolo, children }: { aperto: boolean; onChiudi: () => void; titolo: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!aperto) return;
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onChiudi(); };
    window.addEventListener('keydown', k);
    ref.current?.focus();
    return () => window.removeEventListener('keydown', k);
  }, [aperto, onChiudi]);
  return (
    <AnimatePresence>
      {aperto && (
        <motion.div className="fixed inset-0 z-40 flex items-end sm:items-center justify-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onChiudi} />
          <motion.div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={titolo}
            initial={{ y: 60, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 60, opacity: 0 }} transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            className="relative w-full sm:max-w-xl max-h-[92vh] overflow-y-auto rounded-t-[28px] sm:rounded-[28px] bg-notte-800 border border-oro-300/20 shadow-[0_-10px_60px_rgba(0,0,0,.5)] px-5 pt-4 pb-[max(24px,env(safe-area-inset-bottom))] outline-none">
            <div className="mx-auto mb-3 h-1.5 w-12 rounded-full bg-white/20" />
            <button onClick={onChiudi} aria-label="Chiudi" className="absolute right-3 top-3 w-14 h-14 rounded-full bg-notte-700 text-[26px] grid place-items-center">✕</button>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** Lettore di un messaggio vocale: un tasto grande Play/Pausa e la barra di avanzamento. */
export function Lettore({ src, durata, label = 'Ascolta il messaggio', onFine }: { src: string; durata?: number; label?: string; onFine?: () => void }) {
  const a = useRef<HTMLAudioElement | null>(null);
  const [va, setVa] = useState(false);
  const [pos, setPos] = useState(0);
  useEffect(() => () => { a.current?.pause(); }, []);
  const tocca = () => {
    if (!a.current) {
      const el = new Audio(src);
      el.ontimeupdate = () => setPos(el.duration && isFinite(el.duration) ? el.currentTime / el.duration : el.currentTime / (durata || 60));
      el.onended = () => { setVa(false); setPos(1); onFine?.(); };
      el.onpause = () => setVa(false);
      el.onplay = () => setVa(true);
      a.current = el;
    }
    if (va) a.current.pause(); else a.current.play().catch(() => setVa(false));
  };
  return (
    <div className="flex items-center gap-3 w-full">
      <motion.button whileTap={{ scale: 0.92 }} onClick={tocca} aria-label={va ? 'Pausa' : label}
        className="w-14 h-14 shrink-0 rounded-full bg-oro-300 text-notte-900 grid place-items-center text-[22px] shadow-[0_0_20px_rgba(255,211,110,.35)]">
        {va ? '❚❚' : '▶'}
      </motion.button>
      <div className="flex-1 h-3 rounded-full bg-white/10 overflow-hidden">
        <div className="h-full bg-oro-300 transition-[width] duration-200" style={{ width: `${Math.round(pos * 100)}%` }} />
      </div>
      {durata ? <span className="text-[17px] text-[var(--testo-tenue)] tabular-nums w-12 text-right">{durata}s</span> : null}
    </div>
  );
}

/** Registratore completo: registra, ferma, ascolta, rifai. Chiama onPronto con l'audio (o null se rifatto). */
export function Registratore({ onPronto }: { onPronto: (audio: string | null, durata: number) => void }) {
  const r = useRegistratore();
  useEffect(() => { onPronto(r.fase === 'fatto' ? r.audio : null, r.durata); /* eslint-disable-line */ }, [r.fase, r.audio]);
  if (r.fase === 'errore') return <p className="text-[18px] text-ambra-400">Il microfono non è disponibile su questo dispositivo. Puoi scrivere il messaggio qui sotto.</p>;
  return (
    <div className="rounded-3xl bg-notte-900/60 border border-white/10 p-4 flex flex-col items-center gap-3">
      {r.fase === 'pronto' && (
        <>
          <motion.button whileTap={{ scale: 0.92 }} onClick={r.avvia} aria-label="Inizia a registrare"
            className="w-28 h-28 rounded-full bg-rosso112 text-white grid place-items-center shadow-[0_0_0_8px_rgba(215,38,61,.2),0_0_40px_rgba(215,38,61,.4)]">
            <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg>
          </motion.button>
          <p className="text-[19px]">Tocca e parla. Massimo {MAX_SECONDI} secondi.</p>
        </>
      )}
      {r.fase === 'registra' && (
        <>
          <motion.button onClick={r.ferma} aria-label="Ferma la registrazione"
            animate={{ boxShadow: [`0 0 0 ${8 + r.livello * 30}px rgba(215,38,61,.25)`] }} transition={{ duration: 0.1 }}
            className="w-28 h-28 rounded-full bg-rosso112 text-white grid place-items-center">
            <span className="w-9 h-9 rounded-md bg-white" />
          </motion.button>
          <p className="text-[24px] font-bold tabular-nums" aria-live="polite">● {r.secondi}s / {MAX_SECONDI}s</p>
          <p className="text-[18px] text-[var(--testo-tenue)]">Tocca il quadrato per finire.</p>
        </>
      )}
      {r.fase === 'fatto' && r.audio && (
        <>
          <Lettore src={r.audio} durata={r.durata} label="Riascolta" />
          <button onClick={r.rifai} className="min-h-[56px] px-4 text-[18px] underline text-[var(--testo-tenue)]">Rifai la registrazione</button>
        </>
      )}
    </div>
  );
}

export type SceltaOrario = { ora: string; ricorrenza: Ricorrenza };

/** Ora + ricorrenza (una volta / ogni giorno / giorni della settimana). */
export function ScegliOrario({ valore, onCambia }: { valore: SceltaOrario; onCambia: (v: SceltaOrario) => void }) {
  const tipo = valore.ricorrenza.tipo;
  const giorni = valore.ricorrenza.tipo === 'giorni' ? valore.ricorrenza.giorni : [];
  const opz: { id: Ricorrenza['tipo']; nome: string }[] = [{ id: 'una-volta', nome: 'Una volta' }, { id: 'ogni-giorno', nome: 'Ogni giorno' }, { id: 'giorni', nome: 'Alcuni giorni' }];
  const setTipo = (t: Ricorrenza['tipo']) => onCambia({ ...valore, ricorrenza: t === 'una-volta' ? { tipo: 'una-volta', data: oggi() } : t === 'ogni-giorno' ? { tipo: 'ogni-giorno' } : { tipo: 'giorni', giorni: [1, 2, 3, 4, 5] } });
  return (
    <div className="space-y-3">
      <label className="flex items-center gap-3 text-[20px]">
        <span className="font-bold">Ora</span>
        <input type="time" value={valore.ora} onChange={(e) => onCambia({ ...valore, ora: e.target.value })} aria-label="Ora"
          className="min-h-[56px] rounded-2xl bg-notte-900 border border-white/15 px-4 text-[24px] font-bold tabular-nums text-carta-50" />
      </label>
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Quando si ripete">
        {opz.map((o) => (
          <button key={o.id} role="radio" aria-checked={tipo === o.id} onClick={() => setTipo(o.id)}
            className={`min-h-[56px] px-4 rounded-2xl text-[18px] font-bold border ${tipo === o.id ? 'bg-oro-300 text-notte-900 border-oro-300' : 'bg-notte-900 border-white/15'}`}>{o.nome}</button>
        ))}
      </div>
      {valore.ricorrenza.tipo === 'una-volta' && (
        <label className="flex items-center gap-3 text-[18px]">
          <span>Giorno</span>
          <input type="date" value={valore.ricorrenza.data} min={oggi()} onChange={(e) => onCambia({ ...valore, ricorrenza: { tipo: 'una-volta', data: e.target.value || oggi() } })}
            className="min-h-[56px] rounded-2xl bg-notte-900 border border-white/15 px-3 text-[20px] text-carta-50" aria-label="Giorno" />
        </label>
      )}
      {tipo === 'giorni' && (
        <div className="grid grid-cols-7 gap-1.5" role="group" aria-label="Giorni della settimana">
          {[1, 2, 3, 4, 5, 6, 0].map((g) => {
            const on = giorni.includes(g);
            return (
              <button key={g} aria-pressed={on} onClick={() => onCambia({ ...valore, ricorrenza: { tipo: 'giorni', giorni: on ? giorni.filter((x) => x !== g) : [...giorni, g] } })}
                className={`min-h-[56px] rounded-xl text-[16px] font-bold border ${on ? 'bg-oro-300 text-notte-900 border-oro-300' : 'bg-notte-900 border-white/15'}`}>{GIORNI_BREVI[g]}</button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function ScegliPetalo({ valore, onCambia }: { valore?: PetaloId; onCambia: (p?: PetaloId) => void }) {
  return (
    <div>
      <p className="text-[18px] mb-2">Quando fa «Fatto», si colora un petalo? <span className="text-[var(--testo-tenue)]">(facoltativo)</span></p>
      <div className="flex flex-wrap gap-2">
        <button aria-pressed={!valore} onClick={() => onCambia(undefined)} className={`min-h-[56px] px-4 rounded-2xl text-[17px] border ${!valore ? 'bg-carta-50 text-notte-900 border-carta-50 font-bold' : 'bg-notte-900 border-white/15'}`}>Nessuno</button>
        {PETALI.map((p) => (
          <button key={p.id} aria-pressed={valore === p.id} onClick={() => onCambia(p.id)}
            className="min-h-[56px] px-4 rounded-2xl text-[17px] border flex items-center gap-2"
            style={valore === p.id ? { background: p.colore, color: '#0B1020', borderColor: p.colore, fontWeight: 700 } : { background: '#0B1020', borderColor: 'rgba(255,255,255,.15)' }}>
            <span aria-hidden>{p.icona}</span>{p.breve}
          </button>
        ))}
      </div>
    </div>
  );
}

export function Campo({ etichetta, valore, onCambia, righe = 1, segnaposto }: { etichetta: string; valore: string; onCambia: (s: string) => void; righe?: number; segnaposto?: string }) {
  const cls = 'w-full rounded-2xl bg-notte-900 border border-white/15 px-4 py-3 text-[20px] text-carta-50 placeholder:text-white/30';
  return (
    <label className="block">
      <span className="block text-[18px] font-bold mb-1.5">{etichetta}</span>
      {righe > 1
        ? <textarea rows={righe} value={valore} onChange={(e) => onCambia(e.target.value)} placeholder={segnaposto} className={cls} />
        : <input value={valore} onChange={(e) => onCambia(e.target.value)} placeholder={segnaposto} className={`${cls} min-h-[56px]`} />}
    </label>
  );
}
