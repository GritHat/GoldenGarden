// Il giardino: i fiori del mio network in un prato notturno, collegati da fili d'oro sotto terra.
import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useRete } from '../../core/rete';
import { useIo } from '../../core/io';
import type { Id } from '../../core/model';
import { pienezza } from '../../core/petali';
import { vai } from '../../shell/nav';
import { Fiore, FioreG } from './Fiore';
import { aiutantiOggi, fioriCurabili, fioritura, gestiOggi, luiLei, mediaSettimana, network, petaliDi } from './logica';
import { Avatar } from './ui';

const rnd = (s: number) => { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

function useLarghezza() {
  const ref = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(1000);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el); setW(el.clientWidth);
    return () => ro.disconnect();
  }, []);
  return { ref, w };
}

export function SchermataGiardino() {
  const { stato } = useRete();
  const io = useIo()!;
  const { ref, w } = useLarghezza();
  const [aperto, setAperto] = useState<Id | null>(null);
  const ids = useMemo(() => {
    const n = network(stato, io);
    // io al centro della prima fila
    return [...n.filter((x) => x !== io), io];
  }, [stato, io]);
  const gesti = gestiOggi(stato, ids);

  const largo = w >= 700;
  const VW = largo ? 1200 : 600;
  const VH = largo ? 640 : 860;
  const orizzonte = largo ? 230 : 250;
  // Disposizione ordinata: prima fila = io al centro e, ai lati, chi riceve più cure; seconda fila = gli altri.
  const pos = useMemo(() => {
    const out: Record<Id, { x: number; y: number; k: number }> = {};
    const altri = ids.filter((x) => x !== io).sort((x, y) => Number(!!stato.persone[y]?.attenzionata) - Number(!!stato.persone[x]?.attenzionata));
    const maxFila = largo ? 5 : 3;
    const davanti = [io, ...altri.slice(0, maxFila - 1)];
    const dietro = altri.slice(maxFila - 1, maxFila - 1 + (largo ? 6 : 4));
    // ordine dal centro verso i lati: centro, sinistra, destra, ...
    const dalCentro = (fila: Id[]) => {
      const r: Id[] = new Array(fila.length);
      const mezzo = Math.floor((fila.length - 1) / 2);
      fila.forEach((id, i) => { r[mezzo + (i % 2 ? -1 : 1) * Math.ceil(i / 2)] = id; });
      return r.filter(Boolean);
    };
    const posa = (fila: Id[], y: number, k: number, ampiezza: number) => {
      const f = dalCentro(fila);
      f.forEach((id, i) => {
        const t = f.length === 1 ? 0.5 : i / (f.length - 1);
        const x = VW / 2 + (t - 0.5) * ampiezza * (f.length === 1 ? 0 : 1);
        out[id] = { x, y: y - Math.sin(t * Math.PI) * 14, k }; // leggero arco, come su una collina
      });
    };
    posa(davanti, VH - (largo ? 110 : 130), 1, VW * (davanti.length <= 2 ? 0.45 : 0.74));
    if (dietro.length) posa(dietro, VH - (largo ? 330 : 400), 0.78, VW * (dietro.length <= 2 ? 0.4 : 0.66));
    return out;
  }, [ids, io, stato.persone, VW, VH, largo]);
  const visibili = ids.filter((id) => pos[id]);

  const fili = Object.values(stato.fili).filter((f) => pos[f.a] && pos[f.b]);
  // il filo si attacca alla base del fiore (dove esce dalla terra)
  const radice = (q: { y: number; k: number }) => q.y + 6;
  const stelle = useMemo(() => Array.from({ length: 70 }, (_, i) => ({ x: rnd(i) * VW, y: rnd(i + 99) * (orizzonte - 20), r: 0.6 + rnd(i + 7) * 1.6, d: 2 + rnd(i + 5) * 4 })), [VW, orizzonte]);
  const lucciole = useMemo(() => Array.from({ length: 18 }, (_, i) => ({ x: rnd(i + 200) * VW, y: orizzonte + 40 + rnd(i + 300) * (VH - orizzonte - 80), d: 6 + rnd(i) * 8 })), [VW, VH, orizzonte]);
  const scala = largo ? 0.78 : 0.72;
  const fs = largo ? 26 : 40;

  return (
    <section className="px-3 pt-2 pb-4 max-w-6xl mx-auto">
      <h1 className="font-serif text-[28px] sm:text-[34px] leading-tight text-center px-2">
        Il vostro giardino: <span className="text-oro-300">{gesti} {gesti === 1 ? 'gesto' : 'gesti'} di cura</span> oggi
      </h1>
      <p className="text-center text-[18px] text-[var(--testo-tenue)] mb-2">Tocca un fiore per vederlo da vicino. I fili d’oro sotto terra uniscono chi si prende cura l’uno dell’altro: più sono luminosi, più il legame è forte.</p>
      <div ref={ref} className="rounded-[28px] overflow-hidden border border-white/10 shadow-2xl">
        <svg viewBox={`0 0 ${VW} ${VH}`} className="block w-full h-auto" role="group" aria-label={`Giardino con ${ids.length} fiori`}>
          <defs>
            <linearGradient id="g-cielo" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#070B18" />
              <stop offset="0.6" stopColor="#1B2452" />
              <stop offset="1" stopColor="#4A3F6E" />
            </linearGradient>
            <linearGradient id="g-prato" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#1E4A3A" />
              <stop offset="1" stopColor="#0C2219" />
            </linearGradient>
            <radialGradient id="g-luna"><stop offset="0" stopColor="#FFF4CF" /><stop offset="1" stopColor="#FFD36E" /></radialGradient>
            <radialGradient id="g-bagliore"><stop offset="0" stopColor="#FFB547" stopOpacity="0.35" /><stop offset="1" stopColor="#FFB547" stopOpacity="0" /></radialGradient>
            <filter id="g-glow" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="4" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
          </defs>
          <rect width={VW} height={VH} fill="url(#g-cielo)" />
          <ellipse cx={VW / 2} cy={orizzonte} rx={VW * 0.7} ry={120} fill="url(#g-bagliore)" />
          {stelle.map((s, i) => (
            <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#FFF4CF">
              <animate attributeName="opacity" values="0.2;1;0.2" dur={`${s.d}s`} repeatCount="indefinite" />
            </circle>
          ))}
          <circle cx={VW - 90} cy={80} r={34} fill="url(#g-luna)" />
          <circle cx={VW - 76} cy={70} r={30} fill="#0E1430" opacity="0.9" />
          {/* colline */}
          <path d={`M0 ${orizzonte + 20} Q ${VW * 0.25} ${orizzonte - 50} ${VW * 0.5} ${orizzonte + 10} T ${VW} ${orizzonte - 10} V ${VH} H 0 Z`} fill="#15342F" />
          <path d={`M0 ${orizzonte + 60} Q ${VW * 0.3} ${orizzonte + 10} ${VW * 0.62} ${orizzonte + 55} T ${VW} ${orizzonte + 40} V ${VH} H 0 Z`} fill="url(#g-prato)" />

          {/* fili d'oro sotto terra: partono da una radice luminosa sotto il nome di ogni fiore */}
          {fili.map((f) => {
            const a = pos[f.a], b = pos[f.b];
            const ya = radice(a), yb = radice(b);
            const fondo = Math.min(VH - 12, Math.max(ya, yb) + 34 + Math.abs(a.x - b.x) * 0.22);
            const d = `M ${a.x} ${ya} Q ${(a.x + b.x) / 2} ${fondo} ${b.x} ${yb}`;
            return (
              <g key={f.id}>
                <path d={d} stroke="#050A10" strokeOpacity="0.6" strokeWidth={8 + f.forza * 3} fill="none" strokeLinecap="round" />
                <path d={d} stroke="#FFD36E" strokeOpacity={0.55 + f.forza * 0.45} strokeWidth={2.5 + f.forza * 3.5} fill="none" strokeLinecap="round" filter="url(#g-glow)" />
                <path d={d} stroke="#FFF3C9" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeDasharray="2 18">
                  <animate attributeName="stroke-dashoffset" values="40;0" dur="2.4s" repeatCount="indefinite" />
                </path>
              </g>
            );
          })}
          {/* radici: il punto dove il filo si attacca a ogni fiore */}
          {visibili.filter((id) => fili.some((f) => f.a === id || f.b === id)).map((id) => (
            <g key={`r-${id}`}>
              <circle cx={pos[id].x} cy={radice(pos[id])} r={6} fill="#FFD36E" filter="url(#g-glow)" />
            </g>
          ))}

          {/* fiori, dal fondo al davanti */}
          {[...visibili].sort((x, y) => pos[x].y - pos[y].y).map((id, i) => {
            const p = stato.persone[id];
            const { x, y, k } = pos[id];
            const media = mediaSettimana(stato, id);
            const sc = scala * k * (0.8 + 0.3 * media);
            const nome = id === io ? `${p.nome} (tu)` : p.nome;
            const lw = nome.length * fs * 0.55 + 28;
            return (
              <g key={id} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`} role="button" tabIndex={0} className="cursor-pointer outline-none"
                aria-label={`Fiore di ${p.nome}: fioritura di oggi ${Math.round(fioritura(stato, id) * 100)}%. Apri`}
                onClick={() => setAperto(id)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setAperto(id); } }}>
                <rect x={-70} y={-230 * k} width={140} height={230 * k + 40} fill="transparent" />
                <ellipse cx="0" cy="6" rx={50 * k} ry={10 * k} fill="#06140F" opacity="0.6" />
                <g transform={`scale(${sc.toFixed(3)})`}><FioreG pien={pienezza(stato, id)} crescita={media} dettaglio="mini" fase={i * 1.7} /></g>
                <g transform={`translate(0 ${30 * k}) scale(${Math.sqrt(k).toFixed(3)})`}>
                  <rect x={-lw / 2} y={-fs * 0.85} width={lw} height={fs * 1.45} rx={fs * 0.72} fill="#0B1020" fillOpacity="0.78" stroke={id === io ? '#FFD36E' : p.colore} strokeOpacity="0.8" strokeWidth="2" />
                  <text x="0" y={fs * 0.15} textAnchor="middle" fontSize={fs} fontWeight="700" fill="#FBF5E9">{nome}</text>
                </g>
              </g>
            );
          })}

          {lucciole.map((l, i) => (
            <circle key={i} r="2.6" fill="#FFE9A8" filter="url(#g-glow)">
              <animateMotion dur={`${l.d}s`} repeatCount="indefinite" path={`M ${l.x} ${l.y} q 30 -40 60 0 t -60 10 z`} />
              <animate attributeName="opacity" values="0;1;0" dur={`${l.d / 2}s`} repeatCount="indefinite" />
            </circle>
          ))}
        </svg>
      </div>
      <AnimatePresence>{aperto && stato.persone[aperto] && <Dettaglio id={aperto} onChiudi={() => setAperto(null)} />}</AnimatePresence>
    </section>
  );
}

function Dettaglio({ id, onChiudi }: { id: Id; onChiudi: () => void }) {
  const { stato } = useRete();
  const io = useIo()!;
  const p = stato.persone[id];
  const pien = pienezza(stato, id);
  const petali = petaliDi(stato, id);
  const aiutanti = aiutantiOggi(stato, id);
  const puo = fioriCurabili(stato, io).includes(id);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onChiudi(); };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [onChiudi]);
  return (
    <motion.div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-notte-900/80 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      onClick={onChiudi} role="dialog" aria-modal="true" aria-label={`Il fiore di ${p.nome}`}>
      <motion.div className="w-full max-w-lg bg-notte-800 border border-white/10 rounded-t-[32px] sm:rounded-[32px] p-5 max-h-[92vh] overflow-y-auto"
        initial={{ y: 80 }} animate={{ y: 0 }} exit={{ y: 80 }} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-3">
          <Avatar p={p} size={56} />
          <div className="flex-1">
            <h2 className="font-serif text-[28px] leading-tight">{id === io ? 'Il tuo fiore' : `Il fiore di ${p.nome}`}</h2>
            {p.descrizione && <p className="text-[18px] text-[var(--testo-tenue)]">{p.descrizione}</p>}
          </div>
          <button onClick={onChiudi} autoFocus className="min-w-[56px] min-h-[56px] rounded-full bg-notte-700 text-[22px]" aria-label="Chiudi">✕</button>
        </div>
        <div className="max-w-[260px] mx-auto">
          <Fiore pien={pien} crescita={mediaSettimana(stato, id)} icone etichetta={`Fiore di ${p.nome}`} />
        </div>
        <ul className="flex flex-wrap justify-center gap-2 text-[18px]">
          {petali.map((x) => (
            <li key={x.id} className="rounded-full px-3 py-1 border" style={{ borderColor: x.colore, background: pien[x.id] > 0 ? `${x.colore}33` : 'transparent' }}>
              <span aria-hidden>{x.icona}</span> {x.breve} {Math.round(pien[x.id] * 100)}%
            </li>
          ))}
        </ul>
        {aiutanti.length > 0 && (
          <p className="mt-3 text-[18px] text-center flex items-center justify-center gap-2 flex-wrap">
            Oggi hanno aiutato: {aiutanti.map((a) => <Avatar key={a.persona.id} p={a.persona} size={34} />)}
          </p>
        )}
        {puo ? (
          <button onClick={() => { onChiudi(); vai('fiore', id); }} className="mt-4 w-full min-h-[72px] rounded-[28px] bg-oro-300 text-notte-900 text-[24px] font-bold">
            {id === io ? 'Segna per te' : `Segna per ${luiLei(p)}`}
          </button>
        ) : (
          <p className="mt-4 text-[18px] text-center text-[var(--testo-tenue)]">Puoi segnare gesti per le persone collegate a te da un filo che ricevono le attenzioni del giardino.</p>
        )}
      </motion.div>
    </motion.div>
  );
}
