// La schermata del fiore: il fiore grande, «Ho fatto…», il microfono, chi ha aiutato, gli ultimi 7 giorni.
import type { PetaloId } from '../../core/model';
import { useCallback, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { useRete } from '../../core/rete';
import { useIo } from '../../core/io';
import { obiettivo, pienezza, segniDelGiorno } from '../../core/petali';
import { dettaglio } from '../../shell/nav';
import { Fiore } from './Fiore';
import { aiutantiOggi, fioriCurabili, mediaSettimana, petaliDi, striscia } from './logica';
import { useAspetto } from '../../core/aspetto';
import { Avatar, SceltaGesti, segna, useConferma, useMicrofono } from './ui';

const GIORNI = ['dom', 'lun', 'mar', 'mer', 'gio', 'ven', 'sab'];

// Titoli dei bottoni nell'interfaccia semplice: dicono subito cosa si conta
const TITOLI: Record<PetaloId, string> = {
  fruttaVerdura: 'Porzioni di frutta e verdura',
  cerealiLegumi: 'Porzioni di cereali e legumi',
  movimento: 'Minuti di movimento',
  acqua: 'Bicchieri d’acqua',
  terapia: 'Terapia',
};

export function SchermataFiore() {
  const { stato } = useRete();
  const io = useIo()!;
  const me = stato.persone[io];
  const curabili = fioriCurabili(stato, io);
  const [scelto, setScelto] = useState<string>(() => { const d = dettaglio(); return d && curabili.includes(d) ? d : io; });
  const chi = me?.semplice ? io : curabili.includes(scelto) ? scelto : io;
  const persona = stato.persone[chi];
  const [aperta, setAperta] = useState(false);
  const { mostra, vista } = useConferma();
  const aspettoTesto = useAspetto().aspetto.testo;
  const mic = useMicrofono(persona, io, mostra);
  const chiudi = useCallback(() => setAperta(false), []);

  const pien = useMemo(() => pienezza(stato, chi), [stato, chi]);
  const media = useMemo(() => mediaSettimana(stato, chi), [stato, chi]);
  if (!me || !persona) return null;
  const mio = chi === io;
  const petali = petaliDi(stato, chi);
  const aperti = petali.filter((p) => pien[p.id] > 0).length;
  const semplice = !!me.semplice;
  const testoGrande = aspettoTesto >= 1.3; // testo molto grande: un bottone per riga, le parole non si spezzano
  const etichetta = `Fiore di ${persona.nome}: ${petali.map((p) => `${p.nome} ${Math.round(pien[p.id] * 100)}%`).join(', ')}`;

  const azioni = (
    <div className="flex items-center gap-4 w-full max-w-md mx-auto">
      <motion.button whileTap={{ scale: 0.97 }} onClick={() => setAperta(true)}
        className="flex-1 min-h-[96px] rounded-[32px] bg-oro-300 text-notte-900 text-[30px] font-bold shadow-[0_10px_40px_-10px_rgba(255,211,110,0.7)]"
        aria-label={mio ? 'Ho fatto… segna un gesto' : `Segna un gesto per ${persona.nome}`}>
        {mio ? 'Ho fatto…' : `Ha fatto…`}
      </motion.button>
    </div>
  );

  return (
    <section className={`px-4 pt-2 pb-6 max-w-6xl mx-auto ${semplice ? 'text-[22px]' : ''}`}>
      {!semplice && curabili.length > 1 && (
        <div className="mb-3">
          <p className="text-[18px] text-[var(--testo-tenue)] mb-2">Di chi è il fiore</p>
          <div className="flex gap-2 overflow-x-auto pb-1" role="radiogroup" aria-label="Di chi è il fiore">
            {curabili.map((id) => {
              const p = stato.persone[id];
              const on = id === chi;
              return (
                <button key={id} role="radio" aria-checked={on} onClick={() => setScelto(id)}
                  className={`flex items-center gap-2 min-h-[56px] rounded-full pl-1.5 pr-4 text-[18px] shrink-0 border ${on ? 'bg-carta-50 text-notte-900 border-oro-300' : 'bg-notte-700 border-white/10'}`}>
                  <Avatar p={p} size={44} />
                  {id === io ? 'Il mio' : p.nome}
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className={semplice ? 'w-full mx-auto flex flex-col items-center gap-3 md:grid md:grid-cols-[1.35fr_1fr] md:gap-8 md:items-stretch md:min-h-[calc(100dvh/var(--zoom,1)-275px)]' : 'lg:grid lg:grid-cols-[1.1fr_1fr] lg:gap-10 lg:items-center'}>
        <div className={`w-full ${semplice ? "md:flex md:flex-col md:justify-center" : ""}`}>
          <h1 className="font-serif text-[34px] leading-tight text-center">{mio ? 'Il tuo fiore' : `Il fiore di ${persona.nome}`}</h1>
          <p className="text-center text-[19px] text-[var(--testo-tenue)]">
            {aperti === 0 ? 'Oggi i petali aspettano il primo gesto' : aperti === petali.length ? 'Oggi è tutto fiorito!' : `${aperti} petali su ${petali.length} aperti oggi`}
          </p>
          <div className={`mx-auto w-full ${semplice ? "max-w-none [&_svg]:max-h-[calc(20vh/var(--zoom,1))] md:[&_svg]:max-h-none md:[&_svg]:h-[calc(58dvh/var(--zoom,1))]" : "max-w-[520px]"} -mt-2`}>
            <Fiore pien={pien} crescita={media} festa icone etichetta={etichetta} />
          </div>
          {mic.sentito && <p className="text-center text-[18px] mt-3 text-[var(--testo-tenue)]">Ho sentito: «{mic.sentito}»</p>}
        </div>

          {semplice && (
            <div className="mt-1 w-full md:mt-0 md:h-full md:min-h-0 md:flex md:flex-col md:justify-center">
              {/* Interfaccia semplice: un tocco = un gesto segnato. Niente menu intermedi. */}
              <p className="text-center text-[22px] font-bold mb-2">Tocca quello che hai fatto</p>
              <div className={`grid ${testoGrande ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-2'} gap-3 md:flex-1 md:auto-rows-[minmax(110px,1fr)]`}>
                {petali.map((p) => {
                  const ob = obiettivo(stato, chi, p.id);
                  const fatto = Math.min(ob, segniDelGiorno(stato, chi).filter((x) => x.petalo === p.id).reduce((n, x) => n + x.quantita, 0));
                  return (
                    <motion.button key={p.id} whileTap={{ scale: 0.96 }} onClick={() => mostra(segna(chi, p.id, io))}
                      aria-label={`Ho fatto: ${TITOLI[p.id]}. Oggi ${fatto} di ${ob}`}
                      className={`min-h-[64px] rounded-[24px] border-4 bg-notte-700 flex flex-row md:flex-col items-center justify-start md:justify-center gap-2 md:gap-0.5 px-3 md:px-2 py-1.5 text-left md:text-center ${p.id === 'terapia' ? (testoGrande ? 'sm:col-span-2' : 'col-span-2 justify-center') : ''}`}
                      style={{ borderColor: p.colore }}>
                      <span className="text-[26px] md:text-[32px] leading-none shrink-0" aria-hidden>{p.icona}</span>
                      <span className="flex flex-col md:items-center">
                        <span className="text-[16px] md:text-[22px] font-bold leading-tight">{TITOLI[p.id]}</span>
                        <span className="text-[16px] md:text-[17px] text-[var(--testo-tenue)]">{fatto} di {ob}</span>
                      </span>
                    </motion.button>
                  );
                })}
              </div>
            </div>
          )}
        {!semplice && (
          <div className="space-y-5 mt-4 lg:mt-0">
            {azioni}
            <ul className="grid gap-2" aria-label="Petali di oggi">
              {petali.map((p) => {
                const ob = obiettivo(stato, chi, p.id);
                const fatto = segniDelGiorno(stato, chi).filter((s) => s.petalo === p.id).reduce((n, s) => n + s.quantita, 0);
                return (
                  <li key={p.id} className="flex items-center gap-3 rounded-2xl bg-notte-800/80 border border-white/5 px-4 py-2.5">
                    <span className="text-[28px]" aria-hidden>{p.icona}</span>
                    <div className="flex-1">
                      <div className="flex justify-between text-[18px]"><span className="font-bold">{p.nome}</span><span className="text-[var(--testo-tenue)]">{Math.min(fatto, ob)} di {ob} {p.unita}</span></div>
                      <div className="h-2.5 rounded-full bg-white/10 mt-1.5 overflow-hidden">
                        <motion.div className="h-full rounded-full" style={{ background: p.colore }} initial={false} animate={{ width: `${pien[p.id] * 100}%` }} />
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
            <Aiutanti chi={chi} />
            <Striscia chi={chi} />
            <p className="text-[16px] text-[var(--testo-tenue)]">Si contano solo i gesti segnati. Obiettivi dalle linee guida CREA 2018 e OMS 2020; la terapia è quella scritta dal medico.</p>
          </div>
        )}
      </div>

      <SceltaGesti aperta={aperta} persona={persona} io={io} onChiudi={chiudi} onFatto={(f) => { setAperta(false); mostra(f); }} />
      {vista}
    </section>
  );
}

function Aiutanti({ chi }: { chi: string }) {
  const { stato } = useRete();
  const lista = aiutantiOggi(stato, chi);
  return (
    <div>
      <h2 className="font-serif text-[22px] mb-2">Chi ha aiutato oggi</h2>
      {lista.length === 0 ? <p className="text-[18px] text-[var(--testo-tenue)]">Ancora nessuno. Il primo gesto può essere il tuo.</p> : (
        <ul className="flex flex-wrap gap-3">
          {lista.map(({ persona, n }) => (
            <li key={persona.id} className="flex items-center gap-2 rounded-full bg-notte-700 pl-1 pr-4 py-1 text-[18px]">
              <Avatar p={persona} size={40} /> {persona.nome} <span className="text-[var(--testo-tenue)]">· {n} {n === 1 ? 'gesto' : 'gesti'}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Striscia({ chi }: { chi: string }) {
  const { stato } = useRete();
  const giorni = striscia(stato, chi);
  return (
    <div>
      <h2 className="font-serif text-[22px] mb-1">Gli ultimi 7 giorni</h2>
      <ol className="grid grid-cols-7 gap-1">
        {giorni.map((g, i) => {
          const d = new Date(g.giorno + 'T12:00');
          return (
            <li key={g.giorno} className={`rounded-2xl flex flex-col items-center pb-1 ${i === 6 ? 'bg-white/5 ring-1 ring-oro-300/40' : ''}`}>
              <Fiore pien={g.pien} crescita={g.fior} dettaglio="mini" fase={i} etichetta={`${GIORNI[d.getDay()]} ${d.getDate()}: fioritura ${Math.round(g.fior * 100)}%`} />
              <span className="text-[16px] text-[var(--testo-tenue)]">{i === 6 ? 'oggi' : GIORNI[d.getDay()]}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
