// Il giardino: i fiori del mio network in un prato notturno, collegati da fili d'oro sotto terra.
import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useAspetto } from '../../core/aspetto';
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
  const notte = useAspetto().tema === 'scuro';
  const FILO = notte ? '#FFD36E' : '#1E6FD9';
  const ids = useMemo(() => {
    const n = network(stato, io);
    // io al centro della prima fila
    return [...n.filter((x) => x !== io), io];
  }, [stato, io]);
  const gesti = gestiOggi(stato, ids);

  const largo = w >= 700;
  const VW = largo ? 1200 : 600;
  const VH = largo ? 760 : 900;
  const orizzonte = largo ? 150 : 170;
  // Disposizione ad anelli: io al centro del prato, poi chi è collegato a me (anello 1),
  // poi chi è collegato a loro (anello 2) vicino alla propria persona. I fili diventano raggi: niente grovigli.
  const { pos, padre } = useMemo(() => {
    const out: Record<Id, { x: number; y: number; k: number }> = {};
    const padre: Record<Id, Id> = {};
    const vicini = (id: Id) => Object.values(stato.fili).flatMap((f) => (f.a === id ? [f.b] : f.b === id ? [f.a] : [])).filter((x) => ids.includes(x));
    // albero BFS da me
    const livelli: Id[][] = [[io]];
    const visto = new Set<Id>([io]);
    while (livelli[livelli.length - 1].length && livelli.length < 5) {
      const prossimo: Id[] = [];
      for (const genitore of livelli[livelli.length - 1]) {
        for (const v of vicini(genitore).sort()) if (!visto.has(v)) { visto.add(v); padre[v] = genitore; prossimo.push(v); }
      }
      if (!prossimo.length) break;
      livelli.push(prossimo);
    }
    const anelli = livelli.length - 1;
    // Albero che cresce verso l'alto: io in basso davanti; ogni generazione una fila più su (e più lontana).
    // Ogni fila si distende su TUTTA la larghezza, nello stesso ordine dei genitori: i rami non si incrociano.
    // Le file con pochi fiori si sfalsano a zig-zag, così nomi e fiori non si impilano in colonna.
    const margine = largo ? 110 : 80;
    const yBasso = VH - (largo ? 130 : 175), yAlto = orizzonte + (largo ? 110 : 130);
    const passo = anelli ? (yBasso - yAlto) / anelli : 0;
    const L = VW - 2 * margine;
    let ordinePrima: Id[] = [io];
    livelli.forEach((fila, l) => {
      const ordinata = l === 0 ? [io] : [...fila].sort((x, y) => ordinePrima.indexOf(padre[x]) - ordinePrima.indexOf(padre[y]) || x.localeCompare(y));
      const n = ordinata.length;
      // con pochi fiori la fila è più stretta e spostata a zig-zag (sinistra, destra...) rispetto al centro
      const largh = n === 1 ? 0 : L * Math.min(1, 0.45 + n * 0.14);
      const sfalsa = l === 0 ? 0 : (n <= 2 ? L * 0.22 : L * 0.06) * (l % 2 ? -1 : 1);
      const centro = Math.min(VW - margine - largh / 2, Math.max(margine + largh / 2, VW / 2 + sfalsa));
      ordinata.forEach((id, i) => {
        const x = n === 1 ? centro : centro - largh / 2 + (largh * i) / (n - 1);
        // nella stessa fila, fiori alterni un po' più su/giù: le etichette non si toccano
        const y = yBasso - l * passo - (n > 2 && i % 2 ? passo * 0.28 : 0);
        out[id] = { x, y, k: 1 - 0.12 * l };
      });
      ordinePrima = ordinata;
    });
    return { pos: out, padre };
  }, [ids, io, stato.fili, VW, VH, orizzonte]);
  const visibili = ids.filter((id) => pos[id]);

  const fili = Object.values(stato.fili).filter((f) => pos[f.a] && pos[f.b]);
  const stelle = useMemo(() => Array.from({ length: 70 }, (_, i) => ({ x: rnd(i) * VW, y: rnd(i + 99) * (orizzonte - 20), r: 0.6 + rnd(i + 7) * 1.6, d: 2 + rnd(i + 5) * 4 })), [VW, orizzonte]);
  const lucciole = useMemo(() => Array.from({ length: 18 }, (_, i) => ({ x: rnd(i + 200) * VW, y: orizzonte + 40 + rnd(i + 300) * (VH - orizzonte - 80), d: 6 + rnd(i) * 8 })), [VW, VH, orizzonte]);
  const scala = largo ? 0.78 : 0.72;
  const fs = largo ? 26 : 32;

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
              <stop offset="0" stopColor={notte ? '#070B18' : '#9FD4F5'} />
              <stop offset="0.6" stopColor={notte ? '#1B2452' : '#CBE8FA'} />
              <stop offset="1" stopColor={notte ? '#4A3F6E' : '#F3F9EC'} />
            </linearGradient>
            <linearGradient id="g-prato" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={notte ? '#1E4A3A' : '#9ED07F'} />
              <stop offset="1" stopColor={notte ? '#0C2219' : '#6FB35A'} />
            </linearGradient>
            <radialGradient id="g-luna"><stop offset="0" stopColor="#FFF4CF" /><stop offset="1" stopColor="#FFD36E" /></radialGradient>
            <radialGradient id="g-bagliore"><stop offset="0" stopColor="#FFB547" stopOpacity="0.35" /><stop offset="1" stopColor="#FFB547" stopOpacity="0" /></radialGradient>
            <filter id="g-glow" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="4" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
          </defs>
          <rect width={VW} height={VH} fill="url(#g-cielo)" />
          <ellipse cx={VW / 2} cy={orizzonte} rx={VW * 0.7} ry={120} fill="url(#g-bagliore)" />
          {notte && stelle.map((s, i) => (
            <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#FFF4CF">
              <animate attributeName="opacity" values="0.2;1;0.2" dur={`${s.d}s`} repeatCount="indefinite" />
            </circle>
          ))}
          {notte ? (<>
            <circle cx={VW - 90} cy={80} r={34} fill="url(#g-luna)" />
            <circle cx={VW - 76} cy={70} r={30} fill="#0E1430" opacity="0.9" />
          </>) : (<>
            <circle cx={VW - 100} cy={86} r={60} fill="#FFE9A8" opacity="0.45" />
            <circle cx={VW - 100} cy={86} r={38} fill="#FFD36E" />
            <ellipse cx={170} cy={92} rx={70} ry={22} fill="#FFFFFF" opacity="0.9" />
            <ellipse cx={215} cy={78} rx={46} ry={22} fill="#FFFFFF" opacity="0.9" />
          </>)}
          {/* colline */}
          <path d={`M0 ${orizzonte + 20} Q ${VW * 0.25} ${orizzonte - 50} ${VW * 0.5} ${orizzonte + 10} T ${VW} ${orizzonte - 10} V ${VH} H 0 Z`} fill={notte ? '#15342F' : '#B7DD94'} />
          <path d={`M0 ${orizzonte + 60} Q ${VW * 0.3} ${orizzonte + 10} ${VW * 0.62} ${orizzonte + 55} T ${VW} ${orizzonte + 40} V ${VH} H 0 Z`} fill="url(#g-prato)" />

          {/* fili d'oro: i rami (da me verso gli altri) sono raggi luminosi; i legami tra loro sono tratteggi tenui */}
          {fili.map((f) => {
            const a = pos[f.a], b = pos[f.b];
            const ramo = padre[f.a] === f.b || padre[f.b] === f.a;
            const cx = VW / 2, cy = pos[io].y;
            const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
            // i legami "di lato" si piegano verso l'esterno del cerchio, lontano dai raggi
            const ox = ramo ? 0 : (mx - cx) * 0.35, oy = ramo ? 0 : (my - cy) * 0.35;
            const d = `M ${a.x} ${a.y + 6} Q ${mx + ox} ${my + oy + 6} ${b.x} ${b.y + 6}`;
            return ramo ? (
              <g key={f.id}>
                <path d={d} stroke={notte ? '#050A10' : '#FFFFFF'} strokeOpacity={notte ? 0.45 : 0.7} strokeWidth={7 + f.forza * 3} fill="none" strokeLinecap="round" />
                <path d={d} stroke={FILO} strokeOpacity={0.6 + f.forza * 0.4} strokeWidth={2.5 + f.forza * 3.5} fill="none" strokeLinecap="round" filter="url(#g-glow)" />
                <path d={d} stroke="#FFF3C9" strokeWidth="1.6" fill="none" strokeLinecap="round" strokeDasharray="2 18">
                  <animate attributeName="stroke-dashoffset" values="40;0" dur="2.4s" repeatCount="indefinite" />
                </path>
              </g>
            ) : (
              <path key={f.id} d={d} stroke={FILO} strokeOpacity="0.55" strokeWidth="2" strokeDasharray="4 8" fill="none" strokeLinecap="round" />
            );
          })}
          {visibili.map((id) => <circle key={`r-${id}`} cx={pos[id].x} cy={pos[id].y + 6} r={id === io ? 8 : 5} fill={FILO} filter="url(#g-glow)" />)}

          {/* fiori, dal fondo al davanti */}
          {[...visibili].sort((x, y) => pos[x].y - pos[y].y).map((id, i) => {
            const p = stato.persone[id];
            const { x, y, k } = pos[id];
            const media = mediaSettimana(stato, id);
            const sc = scala * k * (0.8 + 0.3 * media) * (visibili.length > 9 ? 0.7 : visibili.length > 6 ? 0.82 : 0.92);
            const nome = id === io ? `${p.nome} (tu)` : p.nome;
            const lw = nome.length * fs * 0.55 + 28;
            return (
              <g key={id} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`} role="button" tabIndex={0} className="cursor-pointer outline-none"
                aria-label={`Fiore di ${p.nome}: fioritura di oggi ${Math.round(fioritura(stato, id) * 100)}%. Apri`}
                onClick={() => setAperto(id)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setAperto(id); } }}>
                <rect x={-70} y={-230 * k} width={140} height={230 * k + 40} fill="transparent" />
                <ellipse cx="0" cy="6" rx={50 * k} ry={10 * k} fill={notte ? '#06140F' : '#4E8A3E'} opacity={notte ? 0.6 : 0.35} />
                <g transform={`scale(${sc.toFixed(3)})`}><FioreG pien={pienezza(stato, id)} crescita={media} dettaglio="mini" fase={i * 1.7} /></g>
                <g transform={`translate(0 ${30 * k}) scale(${Math.sqrt(k).toFixed(3)})`}>
                  <rect x={-lw / 2} y={-fs * 0.85} width={lw} height={fs * 1.45} rx={fs * 0.72} fill={notte ? '#0B1020' : '#FFFFFF'} fillOpacity={notte ? 0.78 : 0.95} stroke={id === io ? (notte ? '#FFD36E' : '#7A5900') : p.colore} strokeOpacity="0.8" strokeWidth="2" />
                  <text x="0" y={fs * 0.15} textAnchor="middle" fontSize={fs} fontWeight="700" fill={notte ? '#FBF5E9' : '#1F1B16'}>{nome}</text>
                </g>
              </g>
            );
          })}

          {notte && lucciole.map((l, i) => (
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
