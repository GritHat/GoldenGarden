// Terapia: SOLO il testo scritto dal medico, parola per parola. Giardino non suggerisce, non confronta,
// non dosa, non modifica e non sospende farmaci. Mostra il testo, lo legge ad alta voce, ricorda gli orari
// e lascia segnare «Fatto» (aderenza dichiarata). «Capire a cosa serve» usa solo il foglio illustrativo AIFA.
import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useRete, invia } from '../../core/rete';
import { useIo } from '../../core/io';
import type { Id, Persona, Terapia } from '../../core/model';
import { schedaPer } from '../../data/terapia-schede';
import { CartaTerapia, BottoneAscolta, TestoMedico, segnaFatto } from './CartaTerapia';
import { CapireACosaServe } from './CapireACosaServe';
import { AggiungiTerapia } from './AggiungiTerapia';
import { IconaSpunta, momento, personeVisibili, preseDiOggi, prossimaPresa, useLettore, type Presa } from './comuni';

function Rimando() {
  return (
    <p className="rounded-2xl border border-white/10 bg-notte-800 px-4 py-3 text-[17px] leading-snug">
      Qui vedi solo ciò che ha scritto il medico. Per qualsiasi dubbio sulla terapia chiedi al tuo <b>medico</b> o al <b>farmacista</b>,
      o rivolgiti al SSN. In emergenza chiama il <a href="tel:112" className="font-bold underline text-carta-50">112</a>.
    </p>
  );
}

/** Interfaccia semplice: solo la prossima presa, il testo del medico in grandissimo, «Ascolta» e «Fatto». */
function TerapiaSemplice({ io, prese }: { io: Id; prese: Presa[] }) {
  const lettore = useLettore();
  const prossima = prossimaPresa(prese);
  if (!prese.length) {
    return (
      <section className="px-5 py-8 max-w-xl mx-auto text-center space-y-6">
        <h2 className="font-serif text-[34px]">La mia terapia</h2>
        <p className="text-[24px]">Non c'è nessuna terapia scritta dal medico.</p>
        <Rimando />
      </section>
    );
  }
  if (!prossima) {
    return (
      <section className="px-5 py-8 max-w-xl mx-auto text-center space-y-6">
        <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="mx-auto w-28 h-28 rounded-full bg-foglia-400 text-notte-900 flex items-center justify-center">
          <IconaSpunta size={64} />
        </motion.div>
        <p className="font-serif text-[34px] leading-tight">Per oggi hai segnato tutto.</p>
        <p className="text-[22px] text-[var(--testo-tenue)]">Ci rivediamo domani.</p>
        <Rimando />
      </section>
    );
  }
  const t = prossima.terapia;
  return (
    <section className="px-4 py-4 max-w-xl mx-auto space-y-5" aria-label="La prossima presa">
      <p className="text-center text-[24px]">
        Alle <b className="text-[34px] tabular-nums text-oro-300">{prossima.ora}</b> · {momento(prossima.ora)}
      </p>
      <AnimatePresence mode="wait">
        <motion.article key={`${t.id}-${prossima.ora}`} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }}
          className="rounded-[28px] bg-carta-50 text-inchiostro-800 px-5 py-6 shadow-[0_18px_40px_rgba(0,0,0,.45)]">
          <TestoMedico terapia={t} lettore={lettore} grande />
          <p className="mt-3 font-mano text-[28px] text-inchiostro-800/85">— {t.medico}</p>
        </motion.article>
      </AnimatePresence>
      <div className="grid gap-4">
        <BottoneAscolta terapia={t} lettore={lettore} grande />
        <motion.button whileTap={{ scale: 0.97 }} onClick={() => { lettore.ferma(); segnaFatto(t, prossima.ora, io); }}
          className="min-h-[96px] rounded-[28px] bg-foglia-400 text-notte-900 font-bold text-[34px] flex items-center justify-center gap-3"
          aria-label={`Fatto: ho seguito la terapia delle ${prossima.ora}`}>
          <IconaSpunta size={44} /> Fatto
        </motion.button>
      </div>
      <Rimando />
    </section>
  );
}

export function SchermataTerapia() {
  const { stato } = useRete();
  const io = useIo();
  const [capire, setCapire] = useState<Terapia | null>(null);
  const [aggiungi, setAggiungi] = useState(false);
  const me = io ? stato.persone[io] : undefined;
  if (!io || !me) return null;

  if (me.semplice) return <TerapiaSemplice io={io} prese={preseDiOggi(stato, io)} />;

  const persone = personeVisibili(stato, io).map((id) => stato.persone[id]).filter(Boolean) as Persona[];
  // le mie terapie (se ne ho) e quelle delle persone attenzionate collegate a me da un filo
  const gruppi = persone
    .map((p) => ({ p, prese: preseDiOggi(stato, p.id), terapie: Object.values(stato.terapie).filter((t) => t.persona === p.id) }))
    .filter((g) => g.p.id !== io || g.terapie.length > 0);
  const scheda = capire ? schedaPer(capire.principioAttivo) : undefined;
  const perIniziale = gruppi.find((g) => g.p.id !== io)?.p.id ?? io;

  const cancella = (t: Terapia) => {
    const ok = window.confirm('Cancellare questa scheda da Giardino?\n\nSi cancella solo la scheda nell\'app (ad esempio se è stata inserita per errore). La terapia la decide sempre il medico.');
    if (ok) invia({ t: 'togli', c: 'terapie', id: t.id });
  };

  return (
    <section className="px-4 py-4 max-w-2xl mx-auto space-y-8">
      <header>
        <h2 className="font-serif text-[32px] leading-tight">Terapia</h2>
        <p className="text-[18px] text-[var(--testo-tenue)]">Le parole del medico, così come le ha scritte.</p>
      </header>

      {gruppi.length === 0 && <p className="text-[20px]">Non ci sono terapie scritte dal medico.</p>}

      {gruppi.map(({ p, prese, terapie }) => {
        const fatte = prese.filter((x) => x.segno).length;
        return (
          <div key={p.id} className="space-y-5">
            <div className="flex items-center gap-3">
              <span className="w-12 h-12 rounded-full flex items-center justify-center text-[22px] font-bold text-notte-900" style={{ background: p.colore }} aria-hidden>{p.nome[0]}</span>
              <div className="flex-1">
                <h3 className="font-serif text-[26px] leading-tight">{p.id === io ? 'Le mie terapie' : `Terapia di ${p.nome}`}</h3>
                {prese.length > 0 && <p className="text-[16px] text-[var(--testo-tenue)]">Oggi: {fatte} su {prese.length} segnate come fatte</p>}
              </div>
            </div>
            {terapie.length === 0 && <p className="text-[18px] text-[var(--testo-tenue)]">Nessuna terapia scritta dal medico.</p>}
            {terapie.map((t) => (
              <CartaTerapia key={t.id} terapia={t} prese={prese} io={io} persone={stato.persone}
                onCapire={() => setCapire(t)} onCancella={() => cancella(t)} />
            ))}
          </div>
        );
      })}

      <AnimatePresence mode="wait">
        {aggiungi ? (
          <AggiungiTerapia key="form" persone={persone} perIniziale={perIniziale} onFatto={() => setAggiungi(false)} />
        ) : (
          <motion.button key="btn" onClick={() => setAggiungi(true)}
            className="w-full min-h-[64px] rounded-[24px] border-2 border-dashed border-cura-400/70 text-[20px] font-bold text-cura-400">
            + Aggiungi la terapia scritta dal medico
          </motion.button>
        )}
      </AnimatePresence>

      <Rimando />

      <AnimatePresence>
        {capire && scheda && <CapireACosaServe key="capire" scheda={scheda} onChiudi={() => setCapire(null)} />}
      </AnimatePresence>
    </section>
  );
}
