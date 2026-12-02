// Guscio dell'app: scelta di "chi sei", barra di navigazione grande, avvisi, servizi sempre attivi.
import { AnimatePresence, motion } from 'framer-motion';
import { useRete, invia } from '../core/rete';
import { impostaIo, useIo } from '../core/io';
import type { Persona } from '../core/model';
import { useSchermata, vai, type Schermata } from './nav';
import { Avvertenza } from './Sicurezza';
import { BannerApp } from './BannerApp';
import { PannelloAspetto } from './Aspetto';
import { impostaSemplice, useAspetto } from '../core/aspetto';
import { useEffect, useState } from 'react';
import { SchermataFiore, SchermataGiardino, ServiziFiore } from '../features/fiore';
import { SchermataRete, ServiziRete } from '../features/rete';
import { SchermataTerapia } from '../features/terapia';
import { SchermataQuartiere } from '../features/quartiere';
import { PulsanteAssistente } from '../features/assistente';

const VOCI: { id: Schermata; nome: string; icona: string }[] = [
  { id: 'fiore', nome: 'Il mio fiore', icona: 'M12 3c2 3 2 5 0 8-2-3-2-5 0-8Zm0 8c3-2 5-2 8 0-3 2-5 2-8 0Zm0 0c-3-2-5-2-8 0 3 2 5 2 8 0Zm0 0v10' },
  { id: 'rete', nome: 'La mia rete', icona: 'M5 6a2 2 0 1 0 0 .01M19 6a2 2 0 1 0 0 .01M12 18a2 2 0 1 0 0 .01M6.5 7.5 11 16.5M17.5 7.5 13 16.5M7 6h10' },
  { id: 'giardino', nome: 'Giardino', icona: 'M4 20h16M7 20v-6m0 0c-2 0-3-2-3-3 2 0 3 1 3 3Zm0 0c2 0 3-2 3-3-2 0-3 1-3 3Zm10 6v-8m0 0c-2 0-3-2-3-4 2 0 3 2 3 4Zm0 0c2 0 3-2 3-4-2 0-3 2-3 4Z' },
  { id: 'quartiere', nome: 'Quartiere', icona: 'M3 21V10l5-4 5 4v11M13 21V7l4-3 4 3v14M3 21h18' },
  { id: 'terapia', nome: 'Terapia', icona: 'M7 3h10v4H7zM6 7h12v14H6zM12 11v6M9 14h6' },
  { id: 'avvisi', nome: 'Notifiche', icona: 'M6 16V11a6 6 0 1 1 12 0v5l2 2H4l2-2ZM10 20a2 2 0 0 0 4 0' },
];

function Icona({ d, size = 26 }: { d: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}

function ScegliChi() {
  const { stato } = useRete();
  const persone = Object.values(stato.persone);
  const nuova = () => {
    const nome = prompt('Come ti chiami?')?.trim();
    if (!nome) return;
    const id = nome.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + Math.random().toString(36).slice(2, 5);
    const p: Persona = { id, nome, ruolo: 'vicino', colore: `hsl(${Math.floor(Math.random() * 360)} 70% 62%)`, casa: { x: 1 + Math.floor(Math.random() * 9), y: 1 + Math.floor(Math.random() * 7) } };
    invia({ t: 'metti', c: 'persone', doc: p });
    impostaIo(id);
  };
  return (
    <main className="min-h-full flex flex-col items-center px-5 py-10 gap-6">
      <h1 className="font-serif text-[40px] leading-tight text-center">Giardino</h1>
      <p className="text-[20px] text-center text-[var(--testo-tenue)] max-w-md">Chi sei? Tocca il tuo nome.</p>
      <div className="grid grid-cols-2 gap-3 w-full max-w-md">
        {persone.map((p) => (
          <button key={p.id} onClick={() => impostaIo(p.id)} className="rounded-2xl bg-notte-700 border border-white/10 px-4 py-5 text-left active:scale-[0.98]">
            <span className="inline-flex w-12 h-12 rounded-full items-center justify-center text-[22px] font-bold text-notte-900" style={{ background: p.colore }}>{p.nome[0]}</span>
            <span className="block mt-2 text-[22px] font-bold">{p.nome}</span>
            <span className="block text-[15px] text-[var(--testo-tenue)]">{p.descrizione ?? p.ruolo}</span>
          </button>
        ))}
        <button onClick={nuova} className="rounded-2xl border-2 border-dashed border-white/25 px-4 py-5 text-[20px]">+ Sono nuovo</button>
      </div>
      <BannerApp />
      <Avvertenza />
    </main>
  );
}

function Avvisi() {
  const { stato } = useRete();
  const io = useIo();
  const lista = Object.values(stato.avvisi).filter((a) => a.per === io).sort((a, b) => b.at - a.at);
  return (
    <section className="px-5 py-6 max-w-2xl mx-auto">
      <h2 className="font-serif text-[30px] mb-4">Avvisi</h2>
      {lista.length === 0 && <p className="text-[20px] text-[var(--testo-tenue)]">Nessun avviso. Il giardino è sereno.</p>}
      <ul className="space-y-3">
        {lista.map((a) => (
          <li key={a.id} className={`rounded-2xl p-4 border ${a.letto ? 'border-white/10 bg-notte-800' : 'border-oro-300/60 bg-notte-700'}`}>
            <p className="text-[20px] font-bold">{a.titolo}</p>
            <p className="text-[18px] mt-1">{a.testo}</p>
            {a.fonte && <p className="text-[14px] mt-2 text-[var(--testo-tenue)]">Fonte: {a.fonte.url ? <a className="underline" href={a.fonte.url} target="_blank" rel="noreferrer">{a.fonte.nome}</a> : a.fonte.nome}</p>}
            {!a.letto && <button onClick={() => invia({ t: 'aggiorna', c: 'avvisi', id: a.id, patch: { letto: true } })} className="mt-3 min-h-[52px] px-5 rounded-2xl bg-oro-300 text-notte-900 text-[18px] font-bold">Ho letto</button>}
          </li>
        ))}
      </ul>
    </section>
  );
}

export function App() {
  const { stato, modo } = useRete();
  const io = useIo();
  const schermata = useSchermata();
  const me = io ? stato.persone[io] : undefined;
  const [aspettoAperto, setAspettoAperto] = useState(false);
  // la barra in basso resta sempre della stessa grandezza (già grande): con 7 voci non può crescere col testo
  const testoZoom = useAspetto().aspetto.testo;
  useEffect(() => { impostaSemplice(!!me?.semplice); }, [me?.semplice]);
  if (!io || !me) return <ScegliChi />;
  const nonLetti = Object.values(stato.avvisi).filter((a) => a.per === io && !a.letto).length;

  return (
    <div className={`min-h-full flex flex-col ${me.semplice ? 'semplice' : ''}`}>
      <a href="#contenuto" className="salta" onClick={(e) => { e.preventDefault(); document.getElementById('contenuto')?.focus(); }}>Salta al contenuto</a>
      <header role="banner" className="flex items-center gap-2 px-4 pt-[max(12px,env(safe-area-inset-top))] pb-2">
        <span className="font-serif text-[24px]">Giardino</span>
        <span className={`w-2.5 h-2.5 rounded-full ${modo === 'rete' ? 'bg-foglia-400' : 'bg-grigio-400'}`} title={modo === 'rete' ? 'collegato' : 'non collegato'} />
        <div className="flex-1" />
        <button onClick={() => setAspettoAperto(true)} className="rounded-full px-3 py-2 bg-notte-700 text-[16px] font-bold min-h-[44px]" aria-label="Aspetto: grandezza del testo e colori" aria-haspopup="dialog">Aa</button>
        <button onClick={() => impostaIo(null)} className="flex items-center gap-2 rounded-full pl-1 pr-3 py-1 bg-notte-700" aria-label="Cambia persona">
          <span className="w-8 h-8 rounded-full flex items-center justify-center font-bold text-notte-900" style={{ background: me.colore }}>{me.nome[0]}</span>
          <span className="text-[16px]">{me.nome}</span>
        </button>
      </header>

      <BannerApp />
      {me.semplice && schermata !== 'avvisi' && (() => {
        const a = Object.values(stato.avvisi).filter((x) => x.per === io && !x.letto).sort((x, y) => y.at - x.at)[0];
        return a ? (
          <div role="status" className="mx-4 mt-2 rounded-[24px] bg-carta-50 text-notte-900 p-4 shadow-lg border-2 border-oro-300">
            <p className="text-[22px] font-bold leading-snug">{a.titolo}</p>
            <p className="text-[20px] leading-snug mt-1">{a.testo}</p>
            <button onClick={() => invia({ t: 'aggiorna', c: 'avvisi', id: a.id, patch: { letto: true } })} className="mt-3 w-full min-h-[64px] rounded-2xl bg-inchiostro-800 text-white text-[22px] font-bold">Ho letto</button>
          </div>
        ) : null;
      })()}
      <main id="contenuto" tabIndex={-1} className="flex-1 pb-sicura outline-none" aria-label="Contenuto principale">
        <AnimatePresence mode="wait">
          <motion.div key={schermata} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2 }}>
            {schermata === 'fiore' && <SchermataFiore />}
            {schermata === 'rete' && <SchermataRete />}
            {schermata === 'giardino' && <SchermataGiardino />}
            {schermata === 'quartiere' && <SchermataQuartiere />}
            {schermata === 'terapia' && <SchermataTerapia />}
            {schermata === 'avvisi' && <Avvisi />}
          </motion.div>
        </AnimatePresence>
        {schermata !== 'giardino' && <div className="py-6"><Avvertenza compatta /></div>}
      </main>

      <nav style={{ zoom: 1 / testoZoom }} className="fixed bottom-0 inset-x-0 bg-notte-900/95 backdrop-blur border-t border-white/10 pb-[env(safe-area-inset-bottom)] z-30" aria-label="Sezioni">
        <ul className="flex max-w-3xl mx-auto items-end">
          {VOCI.flatMap((v, i) => [...(i === 3 ? [(
            <li key="parla" className="w-[88px] sm:w-[112px] shrink-0 flex justify-center">
              <button onClick={() => window.dispatchEvent(new Event('giardino:parla'))} aria-label="Parla con l'assistente"
                className="-mt-10 sm:-mt-12 w-[86px] h-[86px] sm:w-[104px] sm:h-[104px] rounded-full bg-oro-300 text-notte-900 border-[5px] border-notte-900 shadow-[0_8px_32px_rgba(255,211,110,0.55)] ring-4 ring-oro-300/30 flex flex-col items-center justify-center active:scale-95 transition-transform">
                <svg viewBox="0 0 24 24" className="w-9 h-9 sm:w-11 sm:h-11" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0M12 18v3" /></svg>
                <span className="text-[15px] sm:text-[17px] font-bold leading-none">Parla</span>
              </button>
            </li>
          )] : []), (
            <li key={v.id} className="flex-1 min-w-0">
              <button onClick={() => vai(v.id)} aria-current={schermata === v.id ? 'page' : undefined}
                aria-label={v.id === 'avvisi' ? `Notifiche: ${nonLetti} nuove` : undefined}
                className={`relative w-full flex flex-col items-center gap-1 py-2 px-0.5 text-[11.5px] sm:text-[14px] font-bold leading-tight text-center break-words ${schermata === v.id ? 'text-oro-300' : 'text-[var(--testo-tenue)]'}`}>
                <Icona d={v.icona} />
                {v.id === 'avvisi' && nonLetti > 0 && <span className="absolute top-1 left-1/2 ml-2 min-w-[22px] h-[22px] px-1 rounded-full bg-rosso112 text-white text-[13px] font-bold flex items-center justify-center" aria-hidden>{nonLetti}</span>}
                {me.semplice && v.id === 'rete' ? 'Le mie persone' : v.nome}
              </button>
            </li>
          )])}
        </ul>
      </nav>

      {aspettoAperto && <PannelloAspetto onChiudi={() => setAspettoAperto(false)} />}
      <ServiziRete />
      <ServiziFiore />
      <PulsanteAssistente />
    </div>
  );
}
