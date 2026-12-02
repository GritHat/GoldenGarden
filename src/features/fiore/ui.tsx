// Pezzi d'interfaccia del fiore: avatar, scelte giganti «Ho fatto…», microfono, messaggio di conferma.
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { Id, PetaloId, Persona } from '../../core/model';
import { invia, statoCorrente } from '../../core/rete';
import { petaloDaFrase } from '../../core/petali';
import { ascolta, ascoltoDisponibile } from '../../core/ascolto';
import { parla } from '../../core/voce';
import { eCrisi, eEmergenza } from '../../core/emergenza';
import { descriviGesto, nuovoSegno, petaliDi } from './logica';

export function Avatar({ p, size = 48, anello }: { p: Persona; size?: number; anello?: boolean }) {
  return (
    <span className="inline-flex items-center justify-center rounded-full font-bold text-notte-900 shrink-0 select-none"
      style={{ width: size, height: size, background: p.colore, fontSize: size * 0.45, boxShadow: anello ? '0 0 0 3px #0B1020, 0 0 0 6px #FFD36E' : undefined }} aria-hidden>
      {p.nome[0]}
    </span>
  );
}

/** Segna un gesto e restituisce la frase di conferma. */
export function segna(persona: Id, p: PetaloId, da: Id): string {
  const s = nuovoSegno(persona, p, da);
  invia({ t: 'metti', c: 'segni', doc: s });
  const chi = statoCorrente().persone[persona];
  const per = persona === da ? '' : ` per ${chi?.nome ?? ''}`;
  return `Ho segnato ${descriviGesto(p, s.quantita)}${per}.`;
}

// ---------- conferma ----------
export function useConferma() {
  const [testo, setTesto] = useState<{ t: string; k: number; emergenza?: boolean } | null>(null);
  const timer = useRef<number>();
  const mostra = (t: string, emergenza = false) => {
    setTesto({ t, k: Date.now(), emergenza });
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setTesto(null), emergenza ? 20000 : 4200);
  };
  useEffect(() => () => clearTimeout(timer.current), []);
  const vista = (
    <div className="fixed inset-x-0 bottom-[104px] z-40 flex justify-center px-4 pointer-events-none" aria-live="polite">
      <AnimatePresence>
        {testo && (
          <motion.div key={testo.k} initial={{ y: 30, opacity: 0, scale: 0.95 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: 20, opacity: 0 }}
            className={`pointer-events-auto max-w-lg rounded-3xl px-6 py-4 text-[20px] font-bold shadow-2xl border ${testo.emergenza ? 'bg-rosso112 border-white/40 text-white' : 'bg-carta-50 text-notte-900 border-oro-300'}`}>
            {testo.t}
            {testo.emergenza && (
              <a href="tel:112" className="mt-3 flex items-center justify-center min-h-[64px] rounded-2xl bg-white text-rosso112 text-[26px]" aria-label="Chiama il 112">Chiama il 112</a>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
  return { mostra, vista };
}

// ---------- le 5 scelte giganti ----------
export function SceltaGesti({ aperta, persona, io, onChiudi, onFatto }: { aperta: boolean; persona: Persona; io: Id; onChiudi: () => void; onFatto: (frase: string, p: PetaloId) => void }) {
  const primo = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!aperta) return;
    primo.current?.focus();
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onChiudi(); };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [aperta, onChiudi]);
  const lista = petaliDi(statoCorrente(), persona.id);
  const perChi = persona.id === io ? 'Cosa hai fatto?' : `Cosa ha fatto ${persona.nome}?`;
  return (
    <AnimatePresence>
      {aperta && (
        <motion.div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-notte-900/80 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          onClick={onChiudi} role="dialog" aria-modal="true" aria-label={perChi}>
          <motion.div className="w-full max-w-xl bg-notte-800 border border-white/10 rounded-t-[32px] sm:rounded-[32px] p-5 pb-[max(20px,env(safe-area-inset-bottom))] max-h-[92vh] overflow-y-auto"
            initial={{ y: 80 }} animate={{ y: 0 }} exit={{ y: 80 }} transition={{ type: 'spring', stiffness: 260, damping: 26 }} onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-serif text-[28px]">{perChi}</h2>
              <button onClick={onChiudi} className="min-w-[56px] min-h-[56px] rounded-full bg-notte-700 text-[22px]" aria-label="Chiudi">✕</button>
            </div>
            <div className="grid gap-3">
              {lista.map((p, i) => (
                <motion.button key={p.id} ref={i === 0 ? primo : undefined}
                  initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} whileTap={{ scale: 0.97 }}
                  onClick={() => onFatto(segna(persona.id, p.id, io), p.id)}
                  className="flex items-center gap-4 min-h-[84px] rounded-3xl px-5 text-left text-notte-900 shadow-lg"
                  style={{ background: `linear-gradient(135deg, ${p.colore}, ${p.colore}cc)` }}
                  aria-label={`Segna ${descriviGesto(p.id, p.passo)}${persona.id === io ? '' : ` per ${persona.nome}`}`}>
                  <span className="text-[40px] leading-none" aria-hidden>{p.icona}</span>
                  <span className="flex-1">
                    <span className="block text-[24px] font-bold leading-tight">{p.nome}</span>
                    <span className="block text-[18px] opacity-80">{p.id === 'terapia' ? 'come scritto dal medico' : `+ ${p.passo} ${p.id === 'movimento' ? 'minuti' : p.passo === 1 ? (p.id === 'acqua' ? 'bicchiere' : 'porzione') : p.unita}`}</span>
                  </span>
                  <span className="text-[34px] font-bold" aria-hidden>+</span>
                </motion.button>
              ))}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ---------- microfono ----------
export function useMicrofono(persona: Persona | undefined, io: Id, mostra: (t: string, emergenza?: boolean) => void) {
  const [ascolto, setAscolto] = useState(false);
  const [sentito, setSentito] = useState('');
  const avvia = async () => {
    if (!persona || ascolto) return;
    if (!ascoltoDisponibile()) {
      const t = 'Il microfono non è disponibile qui. Usa il bottone «Ho fatto…».';
      mostra(t); parla(t); return;
    }
    setAscolto(true); setSentito('');
    const frase = await ascolta();
    setAscolto(false);
    setSentito(frase);
    if (!frase) { const t = 'Non ho sentito bene. Riprova, per esempio: «ho bevuto un bicchiere d’acqua».'; mostra(t); parla(t); return; }
    if (eEmergenza(frase) || eCrisi(frase)) {
      const t = 'Se è un’emergenza, chiama subito il 112.';
      mostra(t, true); parla(t); return;
    }
    const p = petaloDaFrase(frase);
    if (!p || !petaliDi(statoCorrente(), persona.id).some((x) => x.id === p)) {
      const t = 'Non ho capito quale gesto segnare. Prova a dire: «ho mangiato una mela» o «ho camminato».';
      mostra(t); parla(t); return;
    }
    const conferma = segna(persona.id, p, io);
    const voce = conferma.replace('1 porzione', 'una porzione').replace('1 bicchiere', 'un bicchiere');
    mostra(conferma); parla(voce);
  };
  return { ascolto, sentito, avvia };
}

export function BottoneMicrofono({ ascolto, onClick, grande }: { ascolto: boolean; onClick: () => void; grande?: boolean }) {
  const d = grande ? 96 : 84;
  return (
    <motion.button onClick={onClick} whileTap={{ scale: 0.94 }} aria-label={ascolto ? 'Ti sto ascoltando' : 'Parla: dimmi cosa hai fatto'} aria-pressed={ascolto}
      className="relative shrink-0 rounded-full flex items-center justify-center text-notte-900 shadow-xl"
      style={{ width: d, height: d, background: ascolto ? '#F08A5D' : '#FBF5E9' }}>
      {ascolto && (
        <motion.span className="absolute inset-0 rounded-full border-4 border-movimento-400" animate={{ scale: [1, 1.5], opacity: [0.8, 0] }} transition={{ duration: 1.2, repeat: Infinity }} />
      )}
      <svg width={d * 0.42} height={d * 0.42} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
        <rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor" />
        <path d="M5 11a7 7 0 0 0 14 0M12 18v3M8 21h8" />
      </svg>
    </motion.button>
  );
}
