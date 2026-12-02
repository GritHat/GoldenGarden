// «Capire a cosa serve»: sintesi semplice tratta SOLO dal foglio illustrativo ufficiale AIFA.
// Ogni frase semplice ha un filo d'oro che porta alla sua citazione ufficiale (fedeltà alla fonte).
// Non parla di dosi né di come prendere il medicinale: per quello c'è il testo del medico.
import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CHIUSURA_SCHEDA, type FraseFonte, type SchedaTerapia } from '../../data/terapia-schede';
import { IconaAltoparlante, Karaoke, useLettore } from './comuni';

const TITOLO_A = 'A cosa serve';
const TITOLO_B = 'Avvertenze pratiche da tenere a mente';

/** Citazione con il segnaposto «[medicinale a base di …]» evidenziato. */
function Citazione({ testo }: { testo: string }) {
  const parti = testo.split(/(\[medicinale a base di [^\]]+\])/g);
  return (
    <>
      {parti.map((p, i) =>
        p.startsWith('[medicinale a base di') ? (
          <span key={i} className="not-italic rounded px-1 bg-inchiostro-800/10 text-inchiostro-800/80 text-[0.92em]" title="Nome commerciale sostituito">{p}</span>
        ) : (
          <span key={i}>{p}</span>
        ),
      )}
    </>
  );
}

function FraseConFilo({ f, n, aperta, onApri, lettura }: {
  f: FraseFonte; n: string; aperta: boolean; onApri: () => void;
  lettura: { attiva: boolean; pos: number } | null;
}) {
  const ref = useRef<HTMLLIElement>(null);
  useEffect(() => { if (lettura?.attiva) ref.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, [lettura?.attiva]);
  return (
    <li ref={ref} className="relative">
      <button
        onClick={onApri}
        aria-expanded={aperta}
        aria-label={`${f.testo} ${aperta ? 'Nascondi' : 'Mostra'} la frase ufficiale da cui deriva.`}
        className={`w-full text-left flex gap-3 items-start rounded-2xl px-4 py-4 min-h-[56px] border transition-colors ${
          lettura?.attiva ? 'border-oro-300 bg-notte-600' : aperta ? 'border-oro-300/50 bg-notte-700' : 'border-white/10 bg-notte-800'
        }`}
      >
        <span className="relative mt-[6px] shrink-0 w-[18px] h-[18px] rounded-full border-2 border-oro-300 flex items-center justify-center" aria-hidden>
          <motion.span className="block w-2 h-2 rounded-full bg-oro-300" animate={{ scale: aperta || lettura?.attiva ? 1 : 0.4 }} />
        </span>
        <span className="flex-1 text-[21px] leading-snug">
          {lettura ? <Karaoke testo={f.testo} pos={lettura.pos} attivo={lettura.attiva} /> : f.testo}
        </span>
        <span className="shrink-0 text-[14px] mt-1 text-oro-300 whitespace-nowrap" aria-hidden>{aperta ? 'fonte ▴' : `fonte ${n} ▾`}</span>
      </button>
      <AnimatePresence initial={false}>
        {aperta && (
          <motion.div
            key="cit"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
            className="overflow-hidden"
          >
            <div className="relative pl-[38px] pt-1 pb-2">
              {/* il filo d'oro: dalla frase semplice alla riga ufficiale */}
              <svg className="absolute left-[16px] top-0 h-full w-[26px] overflow-visible" viewBox="0 0 26 100" preserveAspectRatio="none" aria-hidden>
                <motion.path
                  d="M7 -6 C 7 30, 22 40, 14 62 C 8 78, 12 88, 20 96"
                  fill="none" stroke="#FFD36E" strokeWidth={3} strokeLinecap="round" vectorEffect="non-scaling-stroke"
                  style={{ filter: 'drop-shadow(0 0 4px rgba(255,211,110,.75))' }}
                  initial={{ pathLength: 0 } as never} animate={{ pathLength: 1 } as never} transition={{ duration: 0.6, ease: 'easeInOut' }}
                />
              </svg>
              <motion.blockquote
                initial={{ y: 8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.35, duration: 0.3 }}
                className="mt-2 rounded-xl bg-carta-50 text-inchiostro-800 px-4 py-3 shadow-[0_6px_20px_rgba(0,0,0,.35)] border-l-4 border-oro-400"
              >
                <p className="text-[13px] font-bold uppercase tracking-wider text-inchiostro-800/70">Testo ufficiale · foglio illustrativo AIFA</p>
                <p className="mt-1 font-serif italic text-[18px] leading-snug">«<Citazione testo={f.citazione} />»</p>
              </motion.blockquote>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </li>
  );
}

export function CapireACosaServe({ scheda, onChiudi }: { scheda: SchedaTerapia; onChiudi: () => void }) {
  const frasi = useMemo(() => [...scheda.aCosaServe, ...scheda.avvertenze], [scheda]);
  const [aperte, setAperte] = useState<Set<number>>(new Set());
  const lettore = useLettore();
  const chiudiRef = useRef<HTMLButtonElement>(null);

  // testo letto ad alta voce e posizione di ogni frase al suo interno
  const { testo, offset } = useMemo(() => {
    let t = `Capire a cosa serve: ${scheda.principioAttivo}. ${TITOLO_A}. `;
    const off: number[] = [];
    scheda.aCosaServe.forEach((f) => { off.push(t.length); t += f.testo + ' '; });
    t += `${TITOLO_B}. `;
    scheda.avvertenze.forEach((f) => { off.push(t.length); t += f.testo + ' '; });
    off.push(t.length);
    t += CHIUSURA_SCHEDA;
    return { testo: t, offset: off };
  }, [scheda]);
  const iLetta = lettore.attivo ? offset.findIndex((o, i) => lettore.pos >= o && lettore.pos < (offset[i + 1] ?? Infinity)) : -1;

  // durante la lettura il filo della frase letta si apre da solo
  useEffect(() => {
    if (iLetta >= 0 && iLetta < frasi.length) setAperte((s) => (s.has(iLetta) ? s : new Set(s).add(iLetta)));
  }, [iLetta, frasi.length]);

  useEffect(() => {
    chiudiRef.current?.focus();
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onChiudi();
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const tutte = aperte.size === frasi.length;
  const apri = (i: number) => setAperte((s) => { const n = new Set(s); if (n.has(i)) n.delete(i); else n.add(i); return n; });
  const lettura = (i: number) => (lettore.attivo ? { attiva: i === iLetta, pos: lettore.pos - offset[i] } : null);

  return (
    <motion.div
      role="dialog" aria-modal="true" aria-label={`Capire a cosa serve: ${scheda.principioAttivo}`}
      className="fixed inset-0 z-50 bg-notte-900/95 backdrop-blur overflow-y-auto"
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
    >
      <motion.div className="max-w-2xl mx-auto px-4 pt-[max(16px,env(safe-area-inset-top))] pb-28" initial={{ y: 24 }} animate={{ y: 0 }} exit={{ y: 24 }}>
        <div className="flex items-start gap-3">
          <div className="flex-1">
            <p className="text-[16px] text-cura-400 font-bold">Capire a cosa serve</p>
            <h2 className="font-serif text-[34px] leading-tight capitalize">{scheda.principioAttivo}</h2>
          </div>
          <button ref={chiudiRef} onClick={() => { lettore.ferma(); onChiudi(); }} className="min-h-[56px] min-w-[56px] rounded-full bg-notte-700 border border-white/15 px-4 text-[18px]" aria-label="Chiudi e torna alla terapia">
            Chiudi ✕
          </button>
        </div>

        <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-oro-300/15 border border-oro-300/50 text-oro-300 px-3 py-1.5 text-[15px] font-bold">
          Sintesi da documenti pubblici AIFA · non sostituisce il medico
        </p>
        {scheda.daVerificare && (
          <p className="mt-2 inline-flex items-center gap-2 rounded-full bg-ambra-400/20 border border-ambra-400 text-ambra-400 px-3 py-1.5 text-[15px] font-bold ml-0">
            ⚠ Da verificare: fonte non ancora controllata
          </p>
        )}

        <div className="mt-4 flex flex-wrap gap-3">
          <button
            onClick={() => (lettore.attivo ? lettore.ferma() : lettore.leggi(testo))}
            className="min-h-[56px] rounded-2xl bg-oro-300 text-notte-900 font-bold text-[20px] px-5 flex items-center gap-2"
            aria-label={lettore.attivo ? 'Ferma la lettura' : 'Ascolta la sintesi'}
          >
            <IconaAltoparlante attivo={lettore.attivo} /> {lettore.attivo ? 'Ferma' : 'Ascolta la sintesi'}
          </button>
          <button
            onClick={() => setAperte(tutte ? new Set() : new Set(frasi.map((_, i) => i)))}
            className="min-h-[56px] rounded-2xl border-2 border-oro-300/60 text-oro-300 font-bold text-[18px] px-4"
            aria-pressed={tutte}
          >
            {tutte ? 'Nascondi le fonti' : 'Mostra tutte le fonti'}
          </button>
        </div>

        {/* barra di fedeltà: quante frasi semplici hanno la loro frase ufficiale */}
        <div className="mt-4 rounded-2xl bg-notte-800 border border-white/10 px-4 py-3">
          <div className="flex justify-between text-[15px]">
            <span>Frasi legate al testo ufficiale</span>
            <span className="font-bold text-oro-300">{frasi.filter((f) => f.citazione).length} su {frasi.length}</span>
          </div>
          <div className="mt-2 h-2 rounded-full bg-white/10 overflow-hidden" aria-hidden>
            <motion.div className="h-full bg-oro-300" initial={{ width: 0 }} animate={{ width: `${(100 * frasi.filter((f) => f.citazione).length) / frasi.length}%` }} transition={{ duration: 0.8 }} />
          </div>
          <p className="mt-2 text-[14px] text-[var(--testo-tenue)]">Tocca una frase per vedere il filo che la lega alle parole ufficiali.</p>
        </div>

        <h3 className="mt-6 font-serif text-[26px]">{TITOLO_A}</h3>
        <ul className="mt-3 space-y-3">
          {scheda.aCosaServe.map((f, i) => (
            <FraseConFilo key={i} f={f} n={String(i + 1)} aperta={aperte.has(i)} onApri={() => apri(i)} lettura={lettura(i)} />
          ))}
        </ul>

        <h3 className="mt-7 font-serif text-[26px]">{TITOLO_B}</h3>
        <ul className="mt-3 space-y-3">
          {scheda.avvertenze.map((f, k) => {
            const i = scheda.aCosaServe.length + k;
            return <FraseConFilo key={i} f={f} n={String(i + 1)} aperta={aperte.has(i)} onApri={() => apri(i)} lettura={lettura(i)} />;
          })}
        </ul>

        <div className="mt-7 rounded-2xl border-2 border-cura-400/60 bg-notte-800 px-4 py-4">
          <p className="text-[20px] leading-snug">
            {lettore.attivo && iLetta === frasi.length ? <Karaoke testo={CHIUSURA_SCHEDA} pos={lettore.pos - offset[frasi.length]} attivo /> : CHIUSURA_SCHEDA}
          </p>
          <p className="mt-2 text-[16px] text-[var(--testo-tenue)]">
            Qui non trovi dosi né istruzioni su come prenderlo: quelle le decide il medico. Per qualsiasi domanda su dosi,
            orari o altri medicinali, chiedi al medico o al farmacista. Emergenza: <a href="tel:112" className="font-bold text-carta-50 underline">112</a>.
          </p>
        </div>

        <div className="mt-5 text-[14px] text-[var(--testo-tenue)] leading-relaxed">
          <p>
            Fonte: <a href={scheda.fonte.url} target="_blank" rel="noreferrer" className="underline text-carta-50">{scheda.fonte.nome}</a>
          </p>
          <p>Documento reso disponibile da AIFA il {scheda.fonte.data}. Il nome commerciale è sostituito da «[medicinale a base di {scheda.principioAttivo}]».</p>
        </div>
      </motion.div>
    </motion.div>
  );
}
