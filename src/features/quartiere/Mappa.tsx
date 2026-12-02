// Il quartiere di notte, isometrico, con le finestre accese e i fili d'oro tra le case.
// Adattato da Cartolina Viva (ui/Quartiere.tsx), ridisegnato per la griglia di Giardino.
import { motion } from 'framer-motion';
import { createContext, memo, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { Persona } from '../../core/model';
import { useAspetto } from '../../core/aspetto';
import { LUOGHI, type LuogoId } from '../../data/quartiere-luoghi';
import {
  CENTRO_LUOGO, STAGNO, STRADE, SUOLO, SUOLO_LUOGHI, costruisciScena, curva, inquadra, type Elemento, type P,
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
  /** tocco sulla spilla di una persona (per accettare la sua proposta) */
  onTocca?: (id: string) => void;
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

const Sfondo = memo(function Sfondo({ scena, accesi, importanti, notte }: { scena: Elemento[]; accesi: LuogoId[]; importanti: Set<string>; notte: boolean }) {
  return (
    <g>
      <polygon points={SUOLO} fill={notte ? '#0E1529' : '#CFE6B4'} />
      {STRADE.map((s, i) => <polygon key={i} points={s} fill={notte ? '#0A0F1E' : '#EDE6D6'} />)}
      {SUOLO_LUOGHI.map((l) => (
        <polygon key={l.id} points={l.poly} fill={LUOGHI[l.id].colore} fillOpacity={accesi.includes(l.id) ? (notte ? 0.35 : 0.55) : (notte ? 0.12 : 0.28)}
          stroke={LUOGHI[l.id].colore} strokeOpacity={accesi.includes(l.id) ? 1 : 0.5} strokeWidth={accesi.includes(l.id) ? 4 : 1.5} style={{ transition: 'all .8s' }} />
      ))}
      <ellipse cx={STAGNO.c.x} cy={STAGNO.c.y} rx={STAGNO.rx} ry={STAGNO.ry} fill={notte ? '#163A55' : '#8FCDEB'} stroke={notte ? '#2C5D7E' : '#5FA8CF'} strokeWidth={1.5} />
      <ellipse cx={STAGNO.c.x - 10} cy={STAGNO.c.y - 4} rx={12} ry={3} fill="#FFFFFF" opacity={0.6} />
      {scena.map((el) => {
        if (el.k === 'a') {
          return (
            <g key={el.id}>
              <ellipse cx={el.c.x} cy={el.c.y + 2} rx={el.r * 0.9} ry={el.r * 0.4} fill="#6E8F55" opacity={0.35} />
              <circle cx={el.c.x} cy={el.c.y - el.r * 0.9} r={el.r} fill={notte ? '#1E4A35' : '#5FAE6A'} />
              <circle cx={el.c.x - el.r * 0.3} cy={el.c.y - el.r * 1.2} r={el.r * 0.5} fill={notte ? '#22573F' : '#8AD08F'} opacity={0.85} />
            </g>
          );
        }
        if (el.tipo === 'banco') {
          return (
            <g key={el.id}>
              <polygon points={el.sx} fill="#E8D7BD" />
              <polygon points={el.dx} fill="#D6C1A2" />
              <polygon points={el.tetto} fill={el.tenda} opacity={0.95} />
            </g>
          );
        }
        const [muro, ombra, tetto] = notte
          ? (el.tipo === 'cdc' ? ['#16352E', '#0F2722', '#1F4A3E'] : el.tipo === 'anziani' ? ['#2B2440', '#1E1A2C', '#3A3050'] : ['#18213D', '#111833', '#273358'])
          : (el.tipo === 'cdc' ? ['#DDF3EA', '#BFE3D4', '#3FA98A'] : el.tipo === 'anziani' ? ['#EFE5F7', '#D9C9EA', '#9A7BC8'] : ['#F6EAD6', '#E4CFAE', '#D9785A']);
        // le case di chi non usa Giardino restano sullo sfondo, tenui: meno confusione
        const sfondo = el.tipo === 'casa' && !importanti.has(el.id);
        return (
          <g key={el.id} opacity={sfondo ? (notte ? 0.7 : 0.38) : 1}>
            <polygon points={el.sx} fill={muro} stroke={notte ? '#26315A' : '#B89C7A'} strokeWidth={0.6} />
            <polygon points={el.dx} fill={ombra} stroke={notte ? '#26315A' : '#B89C7A'} strokeWidth={0.6} />
            <polygon points={el.tetto} fill={tetto} stroke={notte ? '#34406B' : '#A9573F'} strokeWidth={0.6} />
            {el.finestre.map((f) => notte
              ? <polygon key={f.id} points={f.poly} fill={f.accesa ? (el.tipo === 'cdc' ? '#9FF5CF' : '#F2A94E') : '#0D1328'} className={f.accesa && f.fase ? `q-f${f.fase}` : undefined} opacity={f.accesa ? (f.faccia === 'dx' ? 0.6 : 0.9) : 1} />
              : <polygon key={f.id} points={f.poly} fill="#A9D3EE" opacity={f.faccia === 'dx' ? 0.75 : 1} />)}
          </g>
        );
      })}
    </g>
  );
});

// px sullo schermo per unità del viewBox: le etichette non scendono mai sotto i 18 px proiettati
const ScalaCtx = createContext(1);
// riquadro visibile della mappa: le etichette non escono mai dai bordi
const VistaCtx = createContext<[number, number, number, number]>([-5000, -5000, 10000, 10000]);
function Etichetta({ p, testo, sotto, colore = '#FFD36E', dy = -30, grande = false }: { p: P; testo: string; sotto?: string; colore?: string; dy?: number; grande?: boolean }) {
  const k = useContext(ScalaCtx);
  const notte = useAspetto().tema === 'scuro';
  const fs = Math.max(grande ? 22 : 16, (grande ? 21 : 18) / k);
  const fsSotto = Math.max(15, 18 / k);
  const w = Math.max(testo.length * fs, (sotto?.length ?? 0) * fsSotto) * 0.54 + 26;
  const h = sotto ? fs * 1.35 + fsSotto * 1.35 : fs * 1.6;
  const [vx, vy, vw, vh] = useContext(VistaCtx);
  const m = 8 / Math.max(k, 0.3);
  const x = Math.min(vx + vw - w / 2 - m, Math.max(vx + w / 2 + m, p.x));
  let top = p.y + dy - h;
  if (top < vy + m) top = p.y + 24; // non c'è spazio sopra: l'etichetta va sotto il punto
  top = Math.min(vy + vh - h - m, top);
  return (
    <g transform={`translate(${x} ${top})`} style={{ pointerEvents: 'none' }}>
      <path d={`M ${p.x - x} ${top < p.y ? h : 0} L ${p.x - x} ${p.y - top}`} stroke={colore} strokeOpacity={0.45} strokeWidth={1.2 / Math.max(k, 0.5)} />
      <rect x={-w / 2} y={0} width={w} height={h} rx={h / 2.4} fill={notte ? '#0B1020' : '#FFFFFF'} fillOpacity={0.94} stroke={colore} strokeWidth={2.5 / Math.max(k, 0.5)} />
      <text x={0} y={fs * 1.08} textAnchor="middle" fill={notte ? colore : '#1E2A5A'} fontSize={fs} fontWeight={700} fontFamily="Atkinson Hyperlegible, sans-serif">{testo}</text>
      {sotto && <text x={0} y={fs * 1.2 + fsSotto * 1.05} textAnchor="middle" fill={notte ? '#DDE3F5' : '#3A4566'} fontSize={fsSotto} fontFamily="Atkinson Hyperlegible, sans-serif">{sotto}</text>}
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

export function Mappa({ persone, io, fili, abbinamenti, stabili, luoghiAccesi, cartelli, fuoco, semplice = false, className = '', onTocca }: Props) {
  const conCasa = persone.filter((p) => p.casa);
  const chiaveCase = conCasa.map((p) => `${p.id}:${p.casa!.x},${p.casa!.y}`).join('|');
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const { scena, case: case_ } = useMemo(() => costruisciScena(conCasa.map((p) => ({ id: p.id, x: p.casa!.x, y: p.casa!.y }))), [chiaveCase]);

  const notte = useAspetto().tema === 'scuro';
  const FILO = notte ? '#FFD36E' : '#1E6FD9';
  const tetto = (id: string) => case_[id]?.tetto;
  const importanti = useMemo(() => new Set(Object.values(case_).map((c) => c?.edificio.id).filter(Boolean) as string[]), [case_]);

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
  const puntiFuoco = (!semplice && fuoco.length <= 1 ? [] : fuoco.map(tetto).filter(Boolean)) as P[];
  const vb = inquadra(puntiFuoco, aspetto, semplice && puntiFuoco.length === 1 ? 760 : 680, puntiFuoco.length === 1 ? 300 : 240);
  const viewBox = vb.map((n) => n.toFixed(1)).join(' ');
  const scala = dim.w / vb[2];


  const cartelloDi = (id: string) => cartelli.find((c) => c.persona === id);
  const [vedo, setVedo] = useState<string | null>(null);
  // solo chi è legato a me in questo momento (abbinamento o legame stabile): niente folla di nomi
  const conMe = new Set([...abbinamenti, ...stabili].filter((x) => x.a === io || x.b === io).flatMap((x) => [x.a, x.b]).filter((id) => id !== io));

  return (
    <div ref={box} className={`relative w-full h-full overflow-hidden ${className}`}>
      <style>{STILE}</style>
      <ScalaCtx.Provider value={scala}>
      <VistaCtx.Provider value={vb}>
        <motion.svg
          viewBox={viewBox} initial={false} animate={{ viewBox } as never} transition={{ duration: 1.8, ease: [0.4, 0, 0.2, 1] }}
          className="absolute inset-0 w-full h-full" preserveAspectRatio="xMidYMid meet" role="group"
          aria-label="Il quartiere: le case dei vicini, i luoghi e i fili d'oro tra le persone che si fanno compagnia"
        >
          <defs>
            <radialGradient id="q-alone-lampione"><stop offset="0" stopColor="#FFD9A0" stopOpacity={0.32} /><stop offset="1" stopColor="#FFD9A0" stopOpacity={0} /></radialGradient>
            <radialGradient id="q-alone-oro"><stop offset="0" stopColor="#FFD36E" stopOpacity={0.85} /><stop offset="0.35" stopColor="#FFB547" stopOpacity={0.35} /><stop offset="1" stopColor="#FFB547" stopOpacity={0} /></radialGradient>
            <radialGradient id="q-alone-tenue"><stop offset="0" stopColor="#FFD36E" stopOpacity={0.5} /><stop offset="1" stopColor="#FFD36E" stopOpacity={0} /></radialGradient>
            {(Object.keys(LUOGHI) as LuogoId[]).map((id) => (
              <radialGradient key={id} id={`q-luogo-${id}`}><stop offset="0" stopColor={LUOGHI[id].colore} stopOpacity={0.55} /><stop offset="1" stopColor={LUOGHI[id].colore} stopOpacity={0} /></radialGradient>
            ))}
            <filter id="q-bagliore" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5" /></filter>
            <linearGradient id="q-cielo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={notte ? '#1C2750' : '#BFE3F7'} /><stop offset="1" stopColor={notte ? '#0B1020' : '#EAF6FB'} /></linearGradient>
          </defs>
          <rect x={-3000} y={-3000} width={6000} height={6000} fill="url(#q-cielo)" />

          <Sfondo scena={scena} accesi={luoghiAccesi} importanti={importanti} notte={notte} />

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
                <path d={d} fill="none" style={{ stroke: FILO }} strokeWidth={w * 3} opacity={0.18} filter="url(#q-bagliore)" />
                <motion.path d={d} fill="none" style={{ stroke: FILO }} strokeLinecap="round" strokeOpacity={0.6 + f.forza * 0.4}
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
                <path d={d} fill="none" style={{ stroke: FILO }} strokeWidth={14} opacity={0.22} filter="url(#q-bagliore)" />
                <motion.path d={d} fill="none" style={{ stroke: FILO }} strokeLinecap="round" strokeWidth={ab.confermato ? 6 : 4}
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
                <path d={d} fill="none" style={{ stroke: FILO }} strokeWidth={30} opacity={0.3} filter="url(#q-bagliore)" />
                <motion.path d={d} fill="none" style={{ stroke: FILO }} strokeWidth={10} strokeLinecap="round" initial={{ pathLength: 0 } as never} animate={{ pathLength: 1 } as never} transition={{ duration: 1.6 }} />
                <path d={d} fill="none" stroke="#FFFFFF" strokeWidth={3} className="q-flusso" />
              </g>
            );
          })}

          {/* le persone: una spilla con l'iniziale sopra la casa */}
          {conCasa.map((p) => {
            const t = tetto(p.id);
            if (!t) return null;
            const sono = p.id === io;
            const attivo = conMe.has(p.id);
            const r = sono ? 40 : attivo ? 34 : 27;
            const cerca = !!cartelloDi(p.id);
            return (
              <g key={`pin-${p.id}`} style={{ cursor: 'pointer' }} role="button" tabIndex={0}
                aria-label={`${sono ? 'La tua casa' : p.nome}${cartelloDi(p.id) ? `: ${cartelloDi(p.id)!.testo}` : ''}`}
                onPointerEnter={() => setVedo(p.id)} onPointerLeave={() => setVedo((v) => (v === p.id ? null : v))}
                onClick={() => { setVedo(p.id); if (!sono) onTocca?.(p.id); }} onKeyDown={(e) => { if ((e.key === 'Enter' || e.key === ' ') && !sono) { e.preventDefault(); onTocca?.(p.id); } }} onFocus={() => setVedo(p.id)} onBlur={() => setVedo(null)}>
                {(sono || attivo) && <circle cx={t.x} cy={t.y - r} r={r * 2.6} fill="url(#q-alone-oro)" className="q-pulsa" />}
                <path d={`M ${t.x} ${t.y} l ${-r * 0.55} ${-r * 0.9} h ${r * 1.1} z`} fill={sono ? '#E3A21A' : p.colore} />
                <circle cx={t.x} cy={t.y - r * 1.5} r={r} fill={p.colore} stroke={sono ? '#E3A21A' : '#FFFFFF'} strokeWidth={sono ? 5 : 3} />
                <text x={t.x} y={t.y - r * 1.5 + r * 0.38} textAnchor="middle" fontSize={r * 1.05} fontWeight={700} fill="#FFFFFF" fontFamily="Fraunces, serif">{sono ? 'Tu' : p.nome[0]}</text>
                {cerca && !sono && (
                  <g transform={`translate(${t.x + r * 0.9} ${t.y - r * 2.5})`}>
                    <circle r={r * 0.55} fill="#FFFFFF" stroke="#E3A21A" strokeWidth={2} className="q-pulsa" />
                    <text y={r * 0.2} textAnchor="middle" fontSize={r * 0.6} fontWeight={700} fill="#E3A21A">?</text>
                  </g>
                )}
                <circle cx={t.x} cy={t.y - r * 1.5} r={Math.max(r, 30)} fill="transparent" />
              </g>
            );
          })}

          {/* luoghi: nome solo quando sono coinvolti o al tocco */}
          {(Object.keys(LUOGHI) as LuogoId[]).map((id) => (
            <g key={`luogo-${id}`} onPointerEnter={() => setVedo(`L:${id}`)} onPointerLeave={() => setVedo((v) => (v === `L:${id}` ? null : v))}
              onClick={() => setVedo((v) => (v === `L:${id}` ? null : `L:${id}`))} style={{ cursor: 'pointer' }}>
              <circle cx={CENTRO_LUOGO[id].x} cy={CENTRO_LUOGO[id].y} r={50} fill="transparent" />
              {vedo === `L:${id}` && <Etichetta p={CENTRO_LUOGO[id]} testo={LUOGHI[id].nome} colore={LUOGHI[id].colore} dy={6} grande />}
            </g>
          ))}

          {/* nomi: io, chi è legato a me ora, oppure chi tocchi */}
          {conCasa.filter((p) => p.id === io || conMe.has(p.id) || vedo === p.id).map((p) => {
            const t = tetto(p.id);
            if (!t) return null;
            const sono = p.id === io;
            const c = cartelloDi(p.id);
            const r = sono ? 40 : 34;
            return (
              <Etichetta key={`nome-${p.id}`} p={{ x: t.x, y: t.y - r * 2.5 }} testo={sono ? 'La tua casa' : p.nome} sotto={vedo === p.id ? c?.testo : undefined}
                colore={sono ? '#E3A21A' : p.colore} dy={-4} grande />
            );
          })}
        </motion.svg>
      </VistaCtx.Provider>
      </ScalaCtx.Provider>
    </div>
  );
}
