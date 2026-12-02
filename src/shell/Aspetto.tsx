// Pannello «Aspetto»: dimensione del testo, tema chiaro/scuro, contrasto, animazioni.
// Ogni scelta vale per questo dispositivo ed è subito visibile.
import { useEffect, useRef } from 'react';
import { impostaAspetto, useAspetto, type Aspetto } from '../core/aspetto';

function Scelta<T extends string | number | boolean>({ titolo, valore, opzioni, onScegli }: { titolo: string; valore: T; opzioni: { v: T; nome: string; esempio?: string }[]; onScegli: (v: T) => void }) {
  return (
    <fieldset className="mt-5">
      <legend className="text-[20px] font-bold mb-2">{titolo}</legend>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,150px),1fr))] gap-2" role="radiogroup" aria-label={titolo}>
        {opzioni.map((o) => (
          <button key={String(o.v)} role="radio" aria-checked={valore === o.v} onClick={() => onScegli(o.v)}
            className={`min-h-[60px] rounded-2xl border-2 px-3 py-2 text-[18px] font-bold text-left ${valore === o.v ? 'border-oro-300 bg-oro-300 text-notte-900' : 'border-white/20 bg-notte-700'}`}>
            {valore === o.v ? '✓ ' : ''}{o.nome}{o.esempio && <span className="block font-normal text-[15px] opacity-80">{o.esempio}</span>}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

export function PannelloAspetto({ onChiudi }: { onChiudi: () => void }) {
  const { aspetto } = useAspetto();
  const chiudi = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    chiudi.current?.focus();
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onChiudi(); };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [onChiudi]);
  const metti = (p: Partial<Aspetto>) => impostaAspetto(p);
  return (
    <div className="fixed inset-0 z-[60] bg-black/50 flex items-end sm:items-center justify-center" onClick={onChiudi}>
      <div role="dialog" aria-modal="true" aria-labelledby="titolo-aspetto" onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-lg max-h-[calc(92dvh/var(--zoom,1))] overflow-y-auto overscroll-contain rounded-t-[28px] sm:rounded-[28px] bg-notte-800 border border-white/15 p-5 pb-8">
        <div className="flex items-center justify-between">
          <h2 id="titolo-aspetto" className="font-serif text-[30px]">Aspetto</h2>
          <button ref={chiudi} onClick={onChiudi} className="min-w-[56px] min-h-[56px] rounded-full bg-notte-700 text-[22px]" aria-label="Chiudi le impostazioni">✕</button>
        </div>
        <Scelta titolo="Grandezza del testo e dei bottoni" valore={aspetto.testo} onScegli={(v) => metti({ testo: v })}
          opzioni={[{ v: 1, nome: 'Normale' }, { v: 1.15, nome: 'Grande' }, { v: 1.3, nome: 'Molto grande' }, { v: 1.5, nome: 'Grandissimo' }]} />
        <Scelta titolo="Colori" valore={aspetto.tema} onScegli={(v) => metti({ tema: v })}
          opzioni={[{ v: 'chiaro', nome: 'Giorno', esempio: 'sfondo chiaro' }, { v: 'scuro', nome: 'Notte', esempio: 'sfondo scuro' }, { v: 'auto', nome: 'Automatico', esempio: 'giorno se l’interfaccia è semplice' }]} />
        <Scelta titolo="Contrasto" valore={aspetto.contrasto} onScegli={(v) => metti({ contrasto: v })}
          opzioni={[{ v: false, nome: 'Normale' }, { v: true, nome: 'Alto', esempio: 'testi e bordi più marcati' }]} />
        <Scelta titolo="Movimenti sullo schermo" valore={aspetto.animazioni} onScegli={(v) => metti({ animazioni: v })}
          opzioni={[{ v: true, nome: 'Sì' }, { v: false, nome: 'Ridotti', esempio: 'niente animazioni' }]} />
      </div>
    </div>
  );
}
