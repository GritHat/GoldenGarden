// Il quartiere di notte, isometrico, con le finestre accese e i fili d'oro tra le case.
// Adattato da Cartolina Viva (ui/Quartiere.tsx), ridisegnato per la griglia di Giardino.
import { motion } from 'framer-motion';
import { createContext, memo, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { Persona } from '../../core/model';
import { LUOGHI, type LuogoId } from '../../data/quartiere-luoghi';
import {
  CENTRO_LUOGO, DETTAGLI, LAMPIONI, STAGNO, STRADE, SUOLO, SUOLO_LUOGHI, costruisciScena, curva, inquadra, type Elemento, type P,
} from './mappa';

export type FiloMappa = { id: string; a: string; b: string; forza: number; nuovo?: boolean };
export type AbbinamentoMappa = { id: string; a: string; b: string; confermato: boolean };
export type CartelloMappa = { persona: string; testo: string };

type Props = {
  persone: Persona[];
  io: string;
  fili: FiloMappa[];
  abbinamenti: AbbinamentoMappa[];
  stabili: { a: string; b: string }[];
  luoghiAccesi: LuogoId[];
  cartelli: CartelloMappa[];
  /** persone da inquadrare (zoom morbido); vuoto = tutto il quartiere */
  fuoco: string[];
  semplice?: boolean;
  className?: string;
};

const STILE = `
@keyframes q-flusso { to { stroke-dashoffset: -64; } }
@keyframes q-pulsa { 0%,100% { opacity: .55; transform: scale(.92); } 50% { opacity: 1; transform: scale(1.06); } }
@keyframes q-tremola { 0%,100% { opacity: 1; } 50% { opacity: .72; } }
.q-flusso { stroke-dasharray: 4 28; animation: q-flusso 1.6s linear infinite; }
.q-pulsa { transform-box: fill-box; transform-origin: center; animation: q-pulsa 2.6s ease-in-out infinite; }
.q-f1 { animation: q-tremola 5s ease-in-out infinite; } .q-f2 { animation: q-tremola 7s ease-in-out 1s infinite; }
.q-f3 { animation: q-tremola 9s ease-in-out 2s infinite; }
@media (prefers-reduced-motion: reduce) { .q-flusso, .q-pulsa, .q-f1, .q-f2, .q-f3 { animation: none; } }
`;

const Sfondo = memo(function Sfondo({ scena, accesi }: { scena: Elemento[]; accesi: LuogoId[] }) {
  return (
    <g>
      <polygon points={SUOLO} fill="#0E1529" />
      {STRADE.map((s, i) => <polygon key={i} points={s} fill="#0A0F1E" />)}
      {SUOLO_LUOGHI.map((l) => (
        <polygon key={l.id} points={l.poly} fill={l.fill} stroke={accesi.includes(l.id) ? LUOGHI[l.id].colore : '#22304F'} strokeOpacity={accesi.includes(l.id) ? 0.9 : 0.6} strokeWidth={accesi.includes(l.id) ? 3 : 1} style={{ transition: 'stroke .8s' }} />
      ))}
      <ellipse cx={STAGNO.c.x} cy={STAGNO.c.y} rx={STAGNO.rx} ry={STAGNO.ry} fill="#163A55" stroke="#2C5D7E" strokeWidth={1.5} />
      <ellipse cx={STAGNO.c.x - 10} cy={STAGNO.c.y - 4} rx={12} ry={3} fill="#FFE7B0" opacity={0.25} />
      {DETTAGLI.map((d, i) => <path key={i} d={d.d} stroke={d.stroke} strokeWidth={d.w} strokeDasharray={d.dash} fill="none" strokeLinecap="round" />)}
      {LAMPIONI.map((l, i) => (
        <g key={i}>
          <circle cx={l.x} cy={l.y} r={18} fill="url(#q-alone-lampione)" />
          <circle cx={l.x} cy={l.y} r={2} fill="#FFE7B0" />
        </g>
      ))}
      {scena.map((el) => {
        if (el.k === 'a') {
          return (
            <g key={el.id}>
              <ellipse cx={el.c.x} cy={el.c.y + 2} rx={el.r * 0.9} ry={el.r * 0.4} fill="#060a14" opacity={0.6} />
              <circle cx={el.c.x} cy={el.c.y - el.r * 0.9} r={el.r} fill={el.tinta} />
              <circle cx={el.c.x - el.r * 0.3} cy={el.c.y - el.r * 1.2} r={el.r * 0.5} fill="#22573F" opacity={0.7} />
            </g>
          );
        }
        if (el.tipo === 'banco') {
          return (
            <g key={el.id}>
              <polygon points={el.sx} fill="#2A2238" />
              <polygon points={el.dx} fill="#1E1A2C" />
              <polygon points={el.tetto} fill={el.tenda} opacity={0.92} />
              <polygon points={el.tetto} fill="none" stroke="#FFF2C8" strokeOpacity={0.5} strokeDasharray="3 5" />
            </g>
          );
        }
        const tinta = el.tinta ?? (el.tipo === 'cdc' ? '#16352E' : el.tipo === 'anziani' ? '#2B2440' : '#18213D');
        const tetto = el.tipo === 'cdc' ? '#1F4A3E' : el.tipo === 'anziani' ? '#3A3050' : '#273358';
        const caldo = el.tipo === 'cdc' ? '#9FF5CF' : '#F2A94E';
        return (
          <g key={el.id}>
            <polygon points={el.sx} fill={tinta} stroke="#26315A" strokeWidth={0.8} />
            <polygon points={el.dx} fill="#111833" stroke="#26315A" strokeWidth={0.8} />
            <polygon points={el.tetto} fill={tetto} stroke="#34406B" strokeWidth={0.8} />
            {el.finestre.map((f) => (
              <polygon key={f.id} points={f.poly} fill={f.accesa ? caldo : '#0D1328'}
                className={f.accesa && f.fase ? `q-f${f.fase}` : undefined}
                opacity={f.accesa ? (f.faccia === 'dx' ? 0.6 : 0.85) : 1} />
            ))}
          </g>
        );
      })}
    </g>
  );
});

// px sullo schermo per unità del viewBox: le etichette non scendono mai sotto i 18 px proiettati
const ScalaCtx = createContext(1);
function Etichetta({ p, testo, sotto, colore = '#FFD36E', dy = -30, grande = false }: { p: P; testo: string; sotto?: string; colore?: string; dy?: number; grande?: boolean }) {
  const k = useContext(ScalaCtx);
  const fs = Math.max(grande ? 22 : 16, (grande ? 21 : 18) / k);
  const fsSotto = Math.max(15, 18 / k);
  const w = Math.max(testo.length * fs, (sotto?.length ?? 0) * fsSotto) * 0.54 + 26;
  const h = sotto ? fs * 1.35 + fsSotto * 1.35 : fs * 1.6;
  return (
    <g transform={`translate(${p.x} ${p.y + dy - h})`} style={{ pointerEvents: 'none' }}>
      <path d={`M 0 ${h} L 0 ${-dy}`} stroke={colore} strokeOpacity={0.45} strokeWidth={1.2 / Math.max(k, 0.5)} />
      <rect x={-w / 2} y={0} width={w} height={h} rx={h / 2.4} fill="#0B1020" fillOpacity={0.9} stroke={colore} strokeOpacity={0.6} strokeWidth={1.2 / Math.max(k, 0.5)} />
      <text x={0} y={fs * 1.08} textAnchor="middle" fill={colore} fontSize={fs} fontWeight={700} fontFamily="Atkinson Hyperlegible, sans-serif">{testo}</text>
      {sotto && <text x={0} y={fs * 1.2 + fsSotto * 1.05} textAnchor="middle" fill="#DDE3F5" fontSize={fsSotto} fontFamily="Atkinson Hyperlegible, sans-serif">{sotto}</text>}
    </g>
  );
}

/** Scia di luce: un lampo che percorre il filo appena nato. */
function Scia({ d, durata = 1.8, ripeti = false }: { d: string; durata?: number; ripeti?: boolean }) {
  return (
    <>
      <motion.path d={d} fill="none" stroke="#FFF6D8" strokeWidth={7} strokeLinecap="round" filter="url(#q-bagliore)"
        initial={{ pathLength: 0, pathOffset: 0, opacity: 1 } as never}
        animate={{ pathLength: [0, 0.35, 0.2], pathOffset: [0, 0.55, 1], opacity: [1, 1, 0] } as never}
        transition={{ duration: durata, ease: 'easeInOut', repeat: ripeti ? Infinity : 0, repeatDelay: 0.8 }} />
      <motion.path d={d} fill="none" stroke="#FFFFFF" strokeWidth={2.5} strokeLinecap="round"
        initial={{ pathLength: 0, pathOffset: 0, opacity: 1 } as never}
        animate={{ pathLength: [0, 0.25, 0.12], pathOffset: [0, 0.6, 1], opacity: [1, 1, 0] } as never}
        transition={{ duration: durata, ease: 'easeInOut', repeat: ripeti ? Infinity : 0, repeatDelay: 0.8 }} />
    </>
  );
}

export function Mappa({ persone, io, fili, abbinamenti, stabili, luoghiAccesi, cartelli, fuoco, semplice = false, className = '' }: Props) {
  const conCasa = persone.filter((p) => p.casa);
  const chiaveCase = conCasa.map((p) => `${p.id}:${p.casa!.x},${p.casa!.y}`).join('|');
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const { scena, case: case_ } = useMemo(() => costruisciScena(conCasa.map((p) => ({ id: p.id, x: p.casa!.x, y: p.casa!.y }))), [chiaveCase]);

  const tetto = (id: string) => case_[id]?.tetto;

  // misura del contenitore: serve per l'inquadratura e per la scala delle etichette
  const box = useRef<HTMLDivElement>(null);
  const [dim, setDim] = useState({ w: 800, h: 600 });
  useEffect(() => {
    const el = box.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => { if (el.clientWidth > 0 && el.clientHeight > 0) setDim({ w: el.clientWidth, h: el.clientHeight }); });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const aspetto = dim.w / dim.h;
  const puntiFuoco = fuoco.map(tetto).filter(Boolean) as P[];
  const vb = inquadra(puntiFuoco, aspetto, semplice && puntiFuoco.length === 1 ? 760 : 620, puntiFuoco.length === 1 ? 260 : 180);
  const viewBox = vb.map((n) => n.toFixed(1)).join(' ');
  const scala = dim.w / vb[2];


  const cartelloDi = (id: string) => cartelli.find((c) => c.persona === id);
  const coinvolti = new Set([io, ...abbinamenti.flatMap((a) => [a.a, a.b]), ...stabili.flatMap((s) => [s.a, s.b]), ...cartelli.map((c) => c.persona)]);

  return (
    <div ref={box} className={`relative w-full h-full overflow-hidden ${className}`}>
      <style>{STILE}</style>
      <ScalaCtx.Provider value={scala}>
        <motion.svg
          viewBox={viewBox} initial={false} animate={{ viewBox } as never} transition={{ duration: 1.8, ease: [0.4, 0, 0.2, 1] }}
          className="absolute inset-0 w-full h-full" preserveAspectRatio="xMidYMid meet" role="img"
          aria-label="Il quartiere di notte: le case con le finestre accese, i luoghi e i fili d'oro tra le persone che si sono incontrate"
        >
          <defs>
            <radialGradient id="q-alone-lampione"><stop offset="0" stopColor="#FFD9A0" stopOpacity={0.32} /><stop offset="1" stopColor="#FFD9A0" stopOpacity={0} /></radialGradient>
            <radialGradient id="q-alone-oro"><stop offset="0" stopColor="#FFD36E" stopOpacity={0.85} /><stop offset="0.35" stopColor="#FFB547" stopOpacity={0.35} /><stop offset="1" stopColor="#FFB547" stopOpacity={0} /></radialGradient>
            <radialGradient id="q-alone-tenue"><stop offset="0" stopColor="#FFD36E" stopOpacity={0.5} /><stop offset="1" stopColor="#FFD36E" stopOpacity={0} /></radialGradient>
            {(Object.keys(LUOGHI) as LuogoId[]).map((id) => (
              <radialGradient key={id} id={`q-luogo-${id}`}><stop offset="0" stopColor={LUOGHI[id].colore} stopOpacity={0.55} /><stop offset="1" stopColor={LUOGHI[id].colore} stopOpacity={0} /></radialGradient>
            ))}
            <filter id="q-bagliore" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5" /></filter>
            <radialGradient id="q-cielo" cx="50%" cy="0%" r="90%"><stop offset="0" stopColor="#1C2750" /><stop offset="1" stopColor="#0B1020" /></radialGradient>
          </defs>
          <rect x={-3000} y={-3000} width={6000} height={6000} fill="url(#q-cielo)" />

          <Sfondo scena={scena} accesi={luoghiAccesi} />

          {/* luoghi che si illuminano */}
          {(Object.keys(LUOGHI) as LuogoId[]).map((id) => {
            const acceso = luoghiAccesi.includes(id);
            const c = CENTRO_LUOGO[id];
            return (
              <motion.g key={`luce-${id}`} initial={false} animate={{ opacity: acceso ? 1 : 0 }} transition={{ duration: 1.2 }} style={{ pointerEvents: 'none' }}>
                <ellipse cx={c.x} cy={c.y} rx={190} ry={110} fill={`url(#q-luogo-${id})`} className={acceso ? 'q-pulsa' : undefined} />
              </motion.g>
            );
          })}

          {/* fili di quartiere: chi si è già incontrato */}
          {fili.map((f, i) => {
            const A = tetto(f.a), B = tetto(f.b);
            if (!A || !B) return null;
            const d = curva(A, B, 0.28);
            const w = 1.6 + f.forza * 4.5;
            return (
              <g key={f.id}>
                <path d={d} fill="none" stroke="#FFD36E" strokeWidth={w * 3} opacity={0.18} filter="url(#q-bagliore)" />
                <motion.path d={d} fill="none" stroke="#FFD36E" strokeLinecap="round" strokeOpacity={0.5 + f.forza * 0.5}
                  initial={f.nuovo ? ({ pathLength: 0 } as never) : false} animate={{ pathLength: 1, strokeWidth: w } as never}
                  transition={{ pathLength: { duration: 1.6, ease: 'easeOut' }, strokeWidth: { duration: 1 } }} />
                <path d={d} fill="none" stroke="#FFF6D8" strokeWidth={Math.max(1.6, w * 0.6)} className="q-flusso" style={{ animationDelay: `${-i * 0.41}s` }} />
                {f.nuovo && <Scia d={d} />}
              </g>
            );
          })}

          {/* abbinamenti in corso: il filo corre tra le due case */}
          {abbinamenti.map((ab) => {
            const A = tetto(ab.a), B = tetto(ab.b);
            if (!A || !B) return null;
            const d = curva(A, B, 0.34);
            return (
              <g key={ab.id}>
                <path d={d} fill="none" stroke="#FFD36E" strokeWidth={14} opacity={0.22} filter="url(#q-bagliore)" />
                <motion.path d={d} fill="none" stroke="#FFD36E" strokeLinecap="round" strokeWidth={ab.confermato ? 4 : 2.6}
                  strokeDasharray={ab.confermato ? undefined : '10 10'}
                  initial={{ pathLength: 0 } as never} animate={{ pathLength: 1 } as never} transition={{ duration: 1.4, ease: 'easeOut' }} />
                <Scia d={d} durata={2.2} ripeti />
                <circle r={7} fill="#FFF6D8" filter="url(#q-bagliore)">
                  <animateMotion dur="2.6s" repeatCount="indefinite" path={d} keyPoints="0;1;0" keyTimes="0;0.5;1" calcMode="linear" />
                </circle>
              </g>
            );
          })}

          {/* connessioni stabili: un filo d'oro spesso */}
          {stabili.map((s) => {
            const A = tetto(s.a), B = tetto(s.b);
            if (!A || !B) return null;
            const d = curva(A, B, 0.28);
            return (
              <g key={`st-${s.a}-${s.b}`}>
                <path d={d} fill="none" stroke="#FFD36E" strokeWidth={30} opacity={0.3} filter="url(#q-bagliore)" />
                <motion.path d={d} fill="none" stroke="#FFE08A" strokeWidth={9} strokeLinecap="round" initial={{ pathLength: 0 } as never} animate={{ pathLength: 1 } as never} transition={{ duration: 1.6 }} />
                <path d={d} fill="none" stroke="#FFFFFF" strokeWidth={3} className="q-flusso" />
              </g>
            );
          })}

          {/* le case delle persone: una lanterna sul tetto */}
          {conCasa.map((p) => {
            const t = tetto(p.id);
            if (!t) return null;
            const sono = p.id === io;
            const attivo = coinvolti.has(p.id);
            return (
              <g key={`lanterna-${p.id}`}>
                {case_[p.id]?.finestra && <polygon points={case_[p.id]!.finestra!.poly} fill="#FFD36E" />}
                <circle cx={t.x} cy={t.y} r={sono ? 70 : attivo ? 52 : 30} fill={sono || attivo ? 'url(#q-alone-oro)' : 'url(#q-alone-tenue)'} className={attivo ? 'q-pulsa' : undefined} />
                <circle cx={t.x} cy={t.y} r={sono ? 11 : 8} fill={p.colore} stroke="#0B1020" strokeWidth={2.5} />
                {sono && <circle cx={t.x} cy={t.y} r={17} fill="none" stroke="#FFF2C8" strokeWidth={2.5} />}
              </g>
            );
          })}

          {/* etichette dei luoghi */}
          {(Object.keys(LUOGHI) as LuogoId[]).map((id) => (
            (!semplice || luoghiAccesi.includes(id)) && (
              <Etichetta key={`et-${id}`} p={CENTRO_LUOGO[id]} testo={LUOGHI[id].nome} colore={LUOGHI[id].colore} dy={id === 'cdc' || id === 'anziani' ? -14 : 6} grande={luoghiAccesi.includes(id)} />
            )
          ))}

          {/* nomi: io, chi è coinvolto, chi cerca compagnia; gli altri restano lanterne silenziose */}
          {conCasa.filter((p) => coinvolti.has(p.id) || !semplice).map((p) => {
            const t = tetto(p.id);
            if (!t) return null;
            const sono = p.id === io;
            const c = cartelloDi(p.id);
            return (
              <Etichetta key={`nome-${p.id}`} p={t} testo={sono ? `${p.nome} (tu)` : p.nome} sotto={c?.testo}
                colore={sono ? '#FFF2C8' : coinvolti.has(p.id) ? '#FFD36E' : '#C9D1EA'} dy={-22} grande={sono || coinvolti.has(p.id)} />
            );
          })}
        </motion.svg>
      </ScalaCtx.Provider>
    </div>
  );
}
