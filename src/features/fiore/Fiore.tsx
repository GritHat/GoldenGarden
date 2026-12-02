// Il fiore a 5 petali: ogni petalo è un pilastro quotidiano (core/petali.ts).
// Petali chiusi e grigi a 0, si aprono e si colorano con la pienezza del giorno.
// Gambo e foglie crescono con la media della settimana. Farfalle e scintille quando un petalo si completa.
// Disegnato tutto in SVG; le oscillazioni usano SMIL (leggero, ruota intorno all'origine locale).
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import type { PetaloId } from '../../core/model';
import { PETALI } from '../../core/petali';

export type Pienezze = Partial<Record<PetaloId, number>>;

// ---------- colori ----------
const hex = (h: string) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
export function mescola(a: string, b: string, t: number) {
  const x = hex(a), y = hex(b);
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}
const GRIGIO = '#8A92AC';
const GRIGIO_SCURO = '#4A5170';

// ---------- forme ----------
/** Petalo con la base in (0,0) e la punta verso l'alto (y negativa), con una piccola tacca. */
export function formaPetalo(L: number, W: number) {
  const f = (n: number) => n.toFixed(1);
  return `M 0 0 C ${f(W * 0.62)} ${f(-L * 0.1)} ${f(W * 0.7)} ${f(-L * 0.7)} ${f(W * 0.17)} ${f(-L * 0.98)} Q 0 ${f(-L * 0.9)} ${f(-W * 0.17)} ${f(-L * 0.98)} C ${f(-W * 0.7)} ${f(-L * 0.7)} ${f(-W * 0.62)} ${f(-L * 0.1)} 0 0 Z`;
}
const formaFoglia = (L: number) => `M 0 0 C ${L * 0.25} ${-L * 0.32} ${L * 0.7} ${-L * 0.36} ${L} 0 C ${L * 0.7} ${L * 0.3} ${L * 0.25} ${L * 0.26} 0 0 Z`;
const gambo = (H: number) => `M 0 0 C 10 ${-H * 0.3} -14 ${-H * 0.62} 0 ${-H}`;
/** punto sul gambo a frazione t (stessa curva di `gambo`) */
function puntoGambo(H: number, t: number) {
  const u = 1 - t;
  const x = 3 * u * u * t * 10 + 3 * u * t * t * -14;
  const y = 3 * u * u * t * (-H * 0.3) + 3 * u * t * t * (-H * 0.62) + t * t * t * -H;
  return { x, y };
}

const rnd = (s: number) => { const x = Math.sin(s * 9301 + 49297) * 233280; return x - Math.floor(x); };

export type FioreProps = {
  pien: Pienezze;
  /** 0..1, media della settimana: altezza del gambo e foglie */
  crescita: number;
  /** 'grande' (schermata del fiore) o 'mini' (giardino, striscia) */
  dettaglio?: 'grande' | 'mini';
  /** mostra le icone nei petali */
  icone?: boolean;
  /** abilita scintille e farfalle quando un petalo arriva al 100% */
  festa?: boolean;
  /** fase dell'oscillazione, per non far muovere tutti i fiori insieme */
  fase?: number;
};

/** Il fiore come gruppo SVG, con la base del gambo in (0,0). Altezza massima circa 560 unità. */
export function FioreG({ pien, crescita, dettaglio = 'grande', icone = false, festa = false, fase = 0 }: FioreProps) {
  const uid = useId().replace(/:/g, '');
  const riduci = useReducedMotion();
  const grande = dettaglio === 'grande';
  const visibili = PETALI.filter((p) => (pien[p.id] ?? 0) >= 0);
  const valori = visibili.map((p) => Math.max(0, pien[p.id] ?? 0));
  const oggiMedia = valori.length ? valori.reduce((a, b) => a + b, 0) / valori.length : 0;
  const cr = Math.max(0, Math.min(1, crescita));
  const H = 170 + 200 * cr; // altezza del gambo
  const s = 0.72 + 0.18 * cr + 0.14 * oggiMedia; // scala della corolla
  const passo = 360 / Math.max(1, visibili.length);
  const nFoglie = 1 + Math.round(cr * 4);
  const completi = valori.filter((v) => v >= 1).length;
  const tuttoFiorito = valori.length > 0 && completi === valori.length;

  // ---- feste quando un petalo si completa ----
  const prima = useRef<Pienezze | null>(null);
  const [scoppi, setScoppi] = useState<{ k: number; p: PetaloId; ang: number; col: string }[]>([]);
  useEffect(() => {
    const prev = prima.current;
    prima.current = pien;
    if (!festa || !prev) return;
    const nuovi = visibili
      .map((p, i) => ({ p, i }))
      .filter(({ p }) => (pien[p.id] ?? 0) >= 1 && (prev[p.id] ?? 0) < 1)
      .map(({ p, i }) => ({ k: Date.now() + i, p: p.id, ang: -90 + i * passo, col: p.colore }));
    if (!nuovi.length) return;
    setScoppi((v) => [...v, ...nuovi]);
    const t = setTimeout(() => setScoppi((v) => v.filter((x) => !nuovi.includes(x))), 2600);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pien, festa]);

  const semi = useMemo(() => {
    const n = grande ? 55 : 21;
    return Array.from({ length: n }, (_, i) => {
      const a = i * 2.39996;
      const r = Math.sqrt(i / n) * 21;
      return { x: Math.cos(a) * r, y: Math.sin(a) * r, r: 1.3 + (i / n) * 1.4 };
    });
  }, [grande]);

  const molla = { type: 'spring', stiffness: 90, damping: 13 } as const;
  const durOsc = 5 + (fase % 3);

  return (
    <g>
      <defs>
        <linearGradient id={`${uid}gambo`} x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#1F6B3C" />
          <stop offset="1" stopColor="#5BC27A" />
        </linearGradient>
        <linearGradient id={`${uid}foglia`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#2F8F53" />
          <stop offset="1" stopColor="#8FE0A4" />
        </linearGradient>
        <radialGradient id={`${uid}cuore`} cx="0.4" cy="0.35" r="0.75">
          <stop offset="0" stopColor="#FFF4CF" />
          <stop offset="0.45" stopColor="#FFD36E" />
          <stop offset="1" stopColor="#C7861E" />
        </radialGradient>
        <radialGradient id={`${uid}alone`}>
          <stop offset="0" stopColor="#FFD36E" stopOpacity="0.55" />
          <stop offset="0.5" stopColor="#FFB547" stopOpacity="0.16" />
          <stop offset="1" stopColor="#FFB547" stopOpacity="0" />
        </radialGradient>
        {visibili.map((p) => (
          <linearGradient key={`g${p.id}`} id={`${uid}g${p.id}`} x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor={mescola(GRIGIO_SCURO, p.colore, 0.15)} />
            <stop offset="1" stopColor={mescola(GRIGIO, p.colore, 0.3)} />
          </linearGradient>
        ))}
        {visibili.map((p) => (
          <linearGradient key={p.id} id={`${uid}${p.id}`} x1="0" y1="1" x2="0" y2="0">
            <stop offset="0" stopColor={mescola(p.colore, '#1a1030', 0.35)} />
            <stop offset="0.45" stopColor={p.colore} />
            <stop offset="1" stopColor={mescola(p.colore, '#ffffff', 0.45)} />
          </linearGradient>
        ))}
        {grande && (
          <filter id={`${uid}morbido`} x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="6" />
          </filter>
        )}
      </defs>

      {/* oscillazione dell'intera pianta intorno alla base */}
      <g>
        {!riduci && <animateTransform attributeName="transform" type="rotate" values={`-1.6;1.6;-1.6`} dur={`${durOsc}s`} begin={`${-(fase % durOsc)}s`} repeatCount="indefinite" />}
        {/* gambo */}
        <motion.path initial={false} animate={{ d: gambo(H) }} transition={molla} fill="none" stroke={`url(#${uid}gambo)`} strokeWidth={grande ? 9 : 10} strokeLinecap="round" />
        {/* foglie */}
        {Array.from({ length: 5 }, (_, i) => {
          const t = 0.18 + i * 0.15;
          const pt = puntoGambo(H, t);
          const lato = i % 2 === 0 ? 1 : -1;
          const L = (58 - i * 6) * (0.7 + cr * 0.4);
          const on = i < nFoglie;
          return (
            <g key={i} transform={`translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)}) scale(${lato} 1) rotate(-28)`}>
              <motion.g initial={false} animate={{ scale: on ? 1 : 0, opacity: on ? 1 : 0 }} transition={{ ...molla, delay: i * 0.08 }} style={{ originX: 0, originY: 0.5 }}>
                <path d={formaFoglia(L)} fill={`url(#${uid}foglia)`} />
                <path d={`M 2 0 Q ${L * 0.5} ${-L * 0.06} ${L * 0.92} 0`} stroke="#1F6B3C" strokeOpacity="0.6" strokeWidth="1.6" fill="none" />
              </motion.g>
            </g>
          );
        })}

        {/* corolla */}
        <motion.g initial={false} animate={{ y: -H }} transition={molla}>
          <g transform={`scale(${s.toFixed(3)})`}>
            {/* alone */}
            <motion.circle r={grande ? 175 : 150} fill={`url(#${uid}alone)`} initial={false} animate={{ opacity: 0.15 + oggiMedia * 0.85 }} transition={{ duration: 0.8 }} />
            <g>
              {!riduci && <animateTransform attributeName="transform" type="rotate" values="-3;3;-3" dur={`${durOsc * 1.3}s`} begin={`${-(fase % 4)}s`} repeatCount="indefinite" />}

              {/* petali di sfondo: si moltiplicano con la fioritura del giorno */}
              {visibili.map((p, i) => {
                const ang = -90 + i * passo + passo / 2 + 90;
                const v = (valori[i] + valori[(i + 1) % valori.length]) / 2;
                return (
                  <g key={`b${p.id}`} transform={`rotate(${ang})`}>
                    <motion.path initial={false} animate={{ d: formaPetalo(60 + 40 * v, 40 + 16 * v), opacity: v > 0 ? 0.25 + v * 0.55 : 0 }} transition={molla}
                      fill={mescola(p.colore, PETALI.find((q) => q.id === visibili[(i + 1) % visibili.length].id)!.colore, 0.5)} />
                  </g>
                );
              })}

              {/* petali principali */}
              {visibili.map((p, i) => {
                const v = valori[i];
                const ang = -90 + i * passo + 90;
                const aperto = v > 0;
                const L = aperto ? 78 + 46 * v : 66;
                const W = aperto ? 54 + 26 * v : 32;
                return (
                  <g key={p.id} transform={`rotate(${ang})`}>
                    {/* meta: contorno tratteggiato del petalo pieno */}
                    {grande && v < 1 && <path d={formaPetalo(124, 80)} fill="none" stroke={p.colore} strokeOpacity="0.4" strokeWidth="2" strokeDasharray="5 7" />}
                    <motion.path initial={false} animate={{ d: formaPetalo(L, W) }} transition={molla} fill={`url(#${uid}g${p.id})`} stroke="#ffffff" strokeOpacity="0.12" strokeWidth="1.5" />
                    <motion.path initial={false} animate={{ d: formaPetalo(L, W), opacity: aperto ? 0.55 + 0.45 * v : 0 }} transition={molla} fill={`url(#${uid}${p.id})`} />
                    {/* venature */}
                    <motion.path initial={false} animate={{ d: `M 0 -8 Q 3 ${-L * 0.5} 0 ${-L * 0.84}`, opacity: aperto ? 0.45 : 0.25 }} transition={molla} stroke="#ffffff" strokeWidth="1.6" fill="none" strokeLinecap="round" />
                    {/* secondo strato quando il petalo è pieno */}
                    <motion.path initial={false} animate={{ d: formaPetalo(v >= 1 ? 82 : 30, v >= 1 ? 44 : 10), opacity: v >= 1 ? 0.55 : 0 }} transition={{ ...molla, delay: 0.15 }} fill={mescola(p.colore, '#ffffff', 0.55)} />
                    {/* luccichio sul petalo completo */}
                    {v >= 1 && !riduci && (
                      <circle cx="0" cy={-L * 0.72} r="4" fill="#fff">
                        <animate attributeName="opacity" values="0;0.9;0" dur="2.4s" begin={`${i * 0.4}s`} repeatCount="indefinite" />
                      </circle>
                    )}
                  </g>
                );
              })}

              {/* cuore con i semi a spirale */}
              <motion.circle initial={false} animate={{ r: 30 + 6 * oggiMedia }} transition={molla} fill={`url(#${uid}cuore)`} />
              <g opacity="0.75">
                {semi.map((m, i) => <circle key={i} cx={m.x * (1 + oggiMedia * 0.2)} cy={m.y * (1 + oggiMedia * 0.2)} r={m.r} fill="#8A5A12" />)}
              </g>
              {tuttoFiorito && !riduci && (
                <circle r="36" fill="none" stroke="#FFF4CF" strokeWidth="2">
                  <animate attributeName="r" values="36;70" dur="2.2s" repeatCount="indefinite" />
                  <animate attributeName="opacity" values="0.7;0" dur="2.2s" repeatCount="indefinite" />
                </circle>
              )}
            </g>

            {/* icone dritte nei petali */}
            {icone && visibili.map((p, i) => {
              const a = ((-90 + i * passo) * Math.PI) / 180;
              const v = valori[i];
              const d = v > 0 ? 62 + 18 * v : 40;
              return (
                <motion.text key={`i${p.id}`} initial={false} animate={{ x: Math.cos(a) * d, y: Math.sin(a) * d + 9, opacity: v > 0 ? 1 : 0.55 }} transition={molla}
                  textAnchor="middle" fontSize={v > 0 ? 28 : 20} aria-hidden style={{ filter: v > 0 ? undefined : 'grayscale(1)' }}>
                  {p.icona}
                </motion.text>
              );
            })}

            {/* farfalle che girano intorno al fiore: una per petalo completo (max 3) */}
            {grande && !riduci && Array.from({ length: Math.min(3, completi) }, (_, i) => (
              <g key={`f${i}`}>
                <animateMotion dur={`${9 + i * 3}s`} repeatCount="indefinite" begin={`${-i * 2}s`} rotate="auto"
                  path={`M ${150 + i * 18} 0 a ${150 + i * 18} ${105 + i * 14} 0 1 ${i % 2} ${-(300 + i * 36)} 0 a ${150 + i * 18} ${105 + i * 14} 0 1 ${i % 2} ${300 + i * 36} 0`} />
                <Farfalla colore={valori.length ? visibili[[...valori.keys()].filter((k) => valori[k] >= 1)[i] ?? 0].colore : '#FFD36E'} scala={0.9} />
              </g>
            ))}

            {/* scintille e farfalla quando un petalo si completa */}
            <AnimatePresence>
              {scoppi.map((b) => (
                <g key={b.k}>
                  {Array.from({ length: 22 }, (_, j) => {
                    const a = (b.ang * Math.PI) / 180 + (rnd(b.k + j) - 0.5) * 1.8;
                    const d = 120 + rnd(j * 7 + b.k) * 150;
                    const ox = Math.cos((b.ang * Math.PI) / 180) * 100, oy = Math.sin((b.ang * Math.PI) / 180) * 100;
                    return (
                      <motion.circle key={j} r={3 + rnd(j) * 5} fill={j % 3 === 0 ? '#FFF4CF' : b.col}
                        initial={{ cx: ox, cy: oy, opacity: 1 }} animate={{ cx: ox + Math.cos(a) * d, cy: oy + Math.sin(a) * d, opacity: 0 }}
                        exit={{ opacity: 0 }} transition={{ duration: 1.4 + rnd(j) * 0.6, ease: 'easeOut' }} />
                    );
                  })}
                  <motion.g initial={{ x: Math.cos((b.ang * Math.PI) / 180) * 90, y: Math.sin((b.ang * Math.PI) / 180) * 90, opacity: 0 }}
                    animate={{ x: Math.cos((b.ang * Math.PI) / 180) * 320, y: -300, opacity: [0, 1, 1, 0] }} transition={{ duration: 2.5, ease: 'easeInOut' }}>
                    <Farfalla colore={b.col} scala={1.3} />
                  </motion.g>
                </g>
              ))}
            </AnimatePresence>
          </g>
        </motion.g>
      </g>
    </g>
  );
}

/** Farfalla con le ali che battono (SMIL). Centro in (0,0), muso verso destra. */
export function Farfalla({ colore, scala = 1 }: { colore: string; scala?: number }) {
  const chiaro = mescola(colore, '#ffffff', 0.4);
  return (
    <g transform={`scale(${scala}) rotate(90)`}>
      <g>
        <animateTransform attributeName="transform" type="scale" values="1 1;0.25 1;1 1" dur="0.32s" repeatCount="indefinite" />
        <path d="M 0 -2 C -14 -20 -26 -12 -20 0 C -26 10 -12 18 0 4 Z" fill={colore} stroke={chiaro} strokeWidth="1.2" />
        <path d="M 0 -2 C 14 -20 26 -12 20 0 C 26 10 12 18 0 4 Z" fill={colore} stroke={chiaro} strokeWidth="1.2" />
        <circle cx="-12" cy="-6" r="2.6" fill={chiaro} />
        <circle cx="12" cy="-6" r="2.6" fill={chiaro} />
      </g>
      <ellipse cx="0" cy="1" rx="2.2" ry="9" fill="#2A1E12" />
      <path d="M -1 -8 Q -4 -15 -7 -16 M 1 -8 Q 4 -15 7 -16" stroke="#2A1E12" strokeWidth="1.1" fill="none" />
    </g>
  );
}

/** Ciuffo d'erba con terra, per il fiore grande. */
export function Prato({ larghezza = 220 }: { larghezza?: number }) {
  const fili = useMemo(() => Array.from({ length: 26 }, (_, i) => ({ x: (rnd(i + 1) - 0.5) * larghezza, h: 18 + rnd(i + 40) * 34, c: rnd(i + 90) * 12 - 6 })), [larghezza]);
  return (
    <g>
      <ellipse cx="0" cy="8" rx={larghezza * 0.62} ry="22" fill="#0E2A22" />
      <ellipse cx="0" cy="4" rx={larghezza * 0.52} ry="14" fill="#173F2E" />
      {fili.map((f, i) => (
        <path key={i} d={`M ${f.x - 3} 6 Q ${f.x + f.c * 0.4} ${-f.h * 0.5} ${f.x + f.c} ${-f.h} Q ${f.x + f.c * 0.2} ${-f.h * 0.5} ${f.x + 3} 6 Z`} fill={i % 3 ? '#2F8F53' : '#5BC27A'} opacity={0.85} />
      ))}
    </g>
  );
}

/** Fiore autonomo in un <svg> responsivo. */
export function Fiore({ etichetta, larghezza, ...p }: FioreProps & { etichetta: string; larghezza?: number | string }) {
  const grande = (p.dettaglio ?? 'grande') === 'grande';
  const H = 170 + 200 * Math.max(0, Math.min(1, p.crescita));
  const top = Math.round(H + (grande ? 200 : 150));
  return (
    <svg viewBox={grande ? `-230 ${-top} 460 ${top + 40}` : `-170 ${-top} 340 ${top + 30}`} width={larghezza ?? '100%'} role="img" aria-label={etichetta} className="overflow-visible block mx-auto" style={{ maxWidth: '100%' }}>
      {grande && <Prato larghezza={240} />}
      <FioreG {...p} />
    </svg>
  );
}
