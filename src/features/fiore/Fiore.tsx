// Il fiore a 5 petali, in stile Material 3 "piatto e caldo" (toni tenui, niente lucidi).
// Ogni petalo è un pilastro quotidiano (core/petali.ts) e ha una SAGOMA TRATTEGGIATA: la meta del giorno.
// Il petalo cresce dentro la sua sagoma: quando la riempie, il pilastro è fatto (✓).
// Nella vista grande, dentro ogni sagoma c'è il nome e lo stato ("2 di 5", "Da segnare", "✓ fatto").
// Tema: toni chiari di giorno, toni più luminosi di notte. Stessa forma ovunque (fiore, giardino, striscia).
import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import type { PetaloId } from '../../core/model';
import { PETALI } from '../../core/petali';
import { useAspetto } from '../../core/aspetto';

export type Pienezze = Partial<Record<PetaloId, number>>;
export type EtichettePetali = Partial<Record<PetaloId, { titolo: string; stato: string; fatto: boolean }>>;

// ---------- colori tonali (giorno / notte) ----------
const TONI: Record<PetaloId, { giorno: string; notte: string }> = {
  fruttaVerdura: { giorno: '#8FAE7E', notte: '#A8D59A' },
  acqua: { giorno: '#9FBFCF', notte: '#9CC8E0' },
  cerealiLegumi: { giorno: '#E9B98B', notte: '#F2C49A' },
  movimento: { giorno: '#D9825B', notte: '#F09A72' },
  terapia: { giorno: '#B4A1CF', notte: '#C9B3F0' },
};
const TEMA = {
  giorno: { gambo: '#2F5D4E', foglia: '#7FA27A', fogliaVena: '#5E8459', cuore: '#E0B54A', seme: '#A97F22', bocciolo: '#E4E0D4', sagoma: 0.75, testo: '#1F2A24', sotto: '#4A5A50', terra: ['#CCD8BE', '#B2C4A5'], erba: '#8FAE7E' },
  notte: { gambo: '#7FB58E', foglia: '#4E8A5E', fogliaVena: '#3B6E49', cuore: '#FFD36E', seme: '#B8892A', bocciolo: '#2A3354', sagoma: 0.85, testo: '#F4F1E8', sotto: '#C9D2E6', terra: ['#1C3B30', '#24493A'], erba: '#4E8A5E' },
};

const hex = (h: string) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
export function mescola(a: string, b: string, t: number) {
  const x = hex(a), y = hex(b);
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
}

// ---------- forme ----------
/** Petalo morbido e arrotondato, base in (0,0), punta verso l'alto (y negativa). */
export function formaPetalo(L: number, W: number) {
  const f = (n: number) => n.toFixed(1);
  return `M 0 0 C ${f(W * 0.95)} ${f(-L * 0.12)} ${f(W * 0.8)} ${f(-L)} 0 ${f(-L)} C ${f(-W * 0.8)} ${f(-L)} ${f(-W * 0.95)} ${f(-L * 0.12)} 0 0 Z`;
}
const formaFoglia = (L: number) => `M 0 0 C ${L * 0.3} ${-L * 0.38} ${L * 0.75} ${-L * 0.36} ${L} 0 C ${L * 0.72} ${L * 0.3} ${L * 0.28} ${L * 0.3} 0 0 Z`;
const gambo = (H: number) => `M 0 0 C 6 ${-H * 0.32} -8 ${-H * 0.64} 0 ${-H}`;
function puntoGambo(H: number, t: number) {
  const u = 1 - t;
  return { x: 3 * u * u * t * 6 + 3 * u * t * t * -8, y: 3 * u * u * t * (-H * 0.32) + 3 * u * t * t * (-H * 0.64) + t * t * t * -H };
}
const rnd = (s: number) => { const x = Math.sin(s * 9301 + 49297) * 233280; return x - Math.floor(x); };

export type FioreProps = {
  pien: Pienezze;
  /** 0..1, media della settimana: altezza del gambo e foglie */
  crescita: number;
  dettaglio?: 'grande' | 'mini';
  /** icone nei petali (se non ci sono etichette) */
  icone?: boolean;
  /** scintille e farfalla quando un petalo arriva al 100% */
  festa?: boolean;
  fase?: number;
  /** nome e stato dentro la sagoma di ogni petalo (vista grande) */
  etichette?: EtichettePetali;
};

// misure della corolla (unità SVG)
const SAGOMA_L = 132, SAGOMA_W = 74; // la meta tratteggiata
const MIN_L = 34, MIN_W = 22; // il bocciolo a inizio giornata

/** Il fiore come gruppo SVG, base del gambo in (0,0). */
export function FioreG({ pien, crescita, dettaglio = 'grande', icone = false, festa = false, fase = 0, etichette }: FioreProps) {
  const riduci = useReducedMotion();
  const notte = useAspetto().tema === 'scuro';
  const T = notte ? TEMA.notte : TEMA.giorno;
  const grande = dettaglio === 'grande';
  const visibili = PETALI.filter((p) => (pien[p.id] ?? 0) >= 0);
  const valori = visibili.map((p) => Math.max(0, Math.min(1, pien[p.id] ?? 0)));
  const media = valori.length ? valori.reduce((a, b) => a + b, 0) / valori.length : 0;
  const cr = Math.max(0, Math.min(1, crescita));
  const H = (etichette ? 105 : 170) + (etichette ? 70 : 190) * cr;
  const passo = 360 / Math.max(1, visibili.length);
  const giro = visibili.length === 4 ? 45 : 0; // 4 petali: a X, non a +
  const nFoglie = 1 + Math.round(cr * 3);
  const completi = valori.filter((v) => v >= 1).length;
  const colore = (id: PetaloId) => (notte ? TONI[id].notte : TONI[id].giorno);

  // ---- festa quando un petalo si completa ----
  const prima = useRef<Pienezze | null>(null);
  const [scoppi, setScoppi] = useState<{ k: number; ang: number; col: string }[]>([]);
  useEffect(() => {
    const prev = prima.current;
    prima.current = pien;
    if (!festa || !prev) return;
    const nuovi = visibili.map((p, i) => ({ p, i })).filter(({ p }) => (pien[p.id] ?? 0) >= 1 && (prev[p.id] ?? 0) < 1)
      .map(({ p, i }) => ({ k: Date.now() + i, ang: -90 + i * passo + giro, col: colore(p.id) }));
    if (!nuovi.length) return;
    setScoppi((v) => [...v, ...nuovi]);
    const t = setTimeout(() => setScoppi((v) => v.filter((x) => !nuovi.includes(x))), 2400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pien, festa]);

  const semi = useMemo(() => {
    const n = grande ? 34 : 14;
    return Array.from({ length: n }, (_, i) => { const a = i * 2.39996, r = Math.sqrt(i / n) * 24; return { x: Math.cos(a) * r, y: Math.sin(a) * r }; });
  }, [grande]);

  const molla = { type: 'spring', stiffness: 90, damping: 14 } as const;
  const durOsc = 6 + (fase % 3);
  const scala = etichette ? 1 : grande ? 0.82 : 1.3;

  return (
    <g>
      <g>
        {!riduci && !etichette && <animateTransform attributeName="transform" type="rotate" values="-1.2;1.2;-1.2" dur={`${durOsc}s`} begin={`${-(fase % durOsc)}s`} repeatCount="indefinite" />}
        {/* gambo pieno, arrotondato */}
        <motion.path initial={false} animate={{ d: gambo(H) }} transition={molla} fill="none" stroke={T.gambo} strokeWidth={grande ? 11 : 12} strokeLinecap="round" />
        {/* foglie piatte con nervatura */}
        {Array.from({ length: 4 }, (_, i) => {
          const pt = puntoGambo(H, 0.2 + i * 0.17);
          const lato = i % 2 === 0 ? 1 : -1;
          const L = (64 - i * 7) * (0.75 + cr * 0.35);
          const on = i < nFoglie;
          return (
            <g key={i} transform={`translate(${pt.x.toFixed(1)} ${pt.y.toFixed(1)}) scale(${lato} 1) rotate(-24)`}>
              <motion.g initial={false} animate={{ scale: on ? 1 : 0, opacity: on ? 1 : 0 }} transition={{ ...molla, delay: i * 0.06 }} style={{ originX: 0, originY: 0.5 }}>
                <path d={formaFoglia(L)} fill={T.foglia} />
                <path d={`M 3 0 Q ${L * 0.5} ${-L * 0.05} ${L * 0.88} 0`} stroke={T.fogliaVena} strokeWidth="2" fill="none" strokeLinecap="round" />
              </motion.g>
            </g>
          );
        })}

        {/* corolla */}
        <motion.g initial={false} animate={{ y: -H }} transition={molla}>
          <g transform={`scale(${scala})`}>
            {/* sagome tratteggiate: la meta di ogni petalo */}
            {(grande || etichette) && visibili.map((p, i) => (
              <g key={`s${p.id}`} transform={`rotate(${i * passo + giro})`}>
                <path d={formaPetalo(SAGOMA_L, SAGOMA_W)} fill={colore(p.id)} fillOpacity={notte ? 0.08 : 0.1} stroke={colore(p.id)} strokeOpacity={T.sagoma} strokeWidth="2.2" strokeDasharray="6 7" />
              </g>
            ))}

            {/* petali: crescono dentro la loro sagoma */}
            {visibili.map((p, i) => {
              const v = valori[i];
              const L = MIN_L + (SAGOMA_L - MIN_L) * v;
              const W = MIN_W + (SAGOMA_W - MIN_W) * v;
              const col = colore(p.id);
              return (
                <g key={p.id} transform={`rotate(${i * passo + giro})`}>
                  {/* bocciolo neutro sotto, poi il colore che sale */}
                  <path d={formaPetalo(MIN_L, MIN_W)} fill={T.bocciolo} />
                  <motion.path initial={false} animate={{ d: formaPetalo(L, W), opacity: v > 0 ? 1 : 0 }} transition={molla} fill={col} />
                  {/* tono interno più chiaro (strato tonale M3) */}
                  <motion.path initial={false} animate={{ d: formaPetalo(L * 0.62, W * 0.5), opacity: v > 0 ? 0.55 : 0 }} transition={molla} fill={mescola(col, notte ? '#0B1020' : '#FFFFFF', 0.35)} />
                  {v >= 1 && !riduci && (
                    <circle cx="0" cy={-L * 0.78} r="4" fill="#fff">
                      <animate attributeName="opacity" values="0;0.9;0" dur="2.6s" begin={`${i * 0.4}s`} repeatCount="indefinite" />
                    </circle>
                  )}
                </g>
              );
            })}

            {/* cuore ocra con i semi */}
            <motion.circle initial={false} animate={{ r: 30 + 4 * media }} transition={molla} fill={T.cuore} />
            <g>{semi.map((m, i) => <circle key={i} cx={m.x} cy={m.y} r={grande ? 1.8 : 2.4} fill={T.seme} opacity="0.8" />)}</g>

            {/* etichette nelle sagome (vista grande) */}
            {etichette && visibili.map((p, i) => {
              const e = etichette[p.id];
              if (!e) return null;
              const a = ((-90 + i * passo + giro) * Math.PI) / 180;
              const d = SAGOMA_L + 50; // fuori dalla sagoma: il testo non copre mai i petali
              const x = Math.cos(a) * d, y = Math.sin(a) * d;
              return (
                <g key={`e${p.id}`} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
                  <g style={{ paintOrder: 'stroke' }} stroke={notte ? '#0B1020' : '#FFFBF5'} strokeWidth="8" strokeLinejoin="round">
                    <text textAnchor="middle" y={-6} fontSize="31" fontWeight="700" fill={T.testo} fontFamily="Atkinson Hyperlegible, sans-serif">{e.titolo}</text>
                    <text textAnchor="middle" y={24} fontSize="25" fill={e.fatto ? (notte ? '#A8D59A' : '#2F6B3E') : T.sotto} fontWeight={e.fatto ? 700 : 400} fontFamily="Atkinson Hyperlegible, sans-serif">{e.stato}</text>
                  </g>
                </g>
              );
            })}

            {/* icone (se non ci sono etichette) */}
            {!etichette && icone && visibili.map((p, i) => {
              // l'icona sta al centro della sagoma: dentro il petallo quando cresce, nel tratteggio quando è ancora da fare
              // l'icona sta appena fuori dalla punta della sagoma del suo petalo
              const a = ((-90 + i * passo + giro) * Math.PI) / 180;
              const fs = grande ? 38 : 26;
              const d = SAGOMA_L + fs * 0.8;
              return (
                <text key={`i${p.id}`} x={(Math.cos(a) * d).toFixed(1)} y={(Math.sin(a) * d + fs * 0.35).toFixed(1)}
                  textAnchor="middle" fontSize={fs} aria-hidden opacity={valori[i] > 0 ? 1 : 0.5}
                  style={{ filter: valori[i] > 0 ? undefined : 'grayscale(1)' }}>{p.icona}</text>
              );
            })}

            {/* farfalle: una per petalo completo (max 3) */}
            {grande && !riduci && Array.from({ length: Math.min(3, completi) }, (_, i) => (
              <g key={`f${i}`}>
                <animateMotion dur={`${10 + i * 3}s`} repeatCount="indefinite" begin={`${-i * 2}s`} rotate="auto"
                  path={`M ${185 + i * 14} 0 a ${185 + i * 14} ${140 + i * 10} 0 1 ${i % 2} ${-(370 + i * 28)} 0 a ${185 + i * 14} ${140 + i * 10} 0 1 ${i % 2} ${370 + i * 28} 0`} />
                <Farfalla colore={colore(visibili[[...valori.keys()].filter((k) => valori[k] >= 1)[i] ?? 0].id)} scala={0.9} />
              </g>
            ))}

            {/* scintille quando un petalo si completa */}
            <AnimatePresence>
              {scoppi.map((b) => (
                <g key={b.k}>
                  {Array.from({ length: 18 }, (_, j) => {
                    const a = (b.ang * Math.PI) / 180 + (rnd(b.k + j) - 0.5) * 1.6;
                    const d = 110 + rnd(j * 7 + b.k) * 130;
                    const ox = Math.cos((b.ang * Math.PI) / 180) * 90, oy = Math.sin((b.ang * Math.PI) / 180) * 90;
                    return (
                      <motion.circle key={j} r={3 + rnd(j) * 4} fill={j % 3 === 0 ? T.cuore : b.col}
                        initial={{ cx: ox, cy: oy, opacity: 1 }} animate={{ cx: ox + Math.cos(a) * d, cy: oy + Math.sin(a) * d, opacity: 0 }}
                        exit={{ opacity: 0 }} transition={{ duration: 1.3 + rnd(j) * 0.5, ease: 'easeOut' }} />
                    );
                  })}
                </g>
              ))}
            </AnimatePresence>
          </g>
        </motion.g>
      </g>
    </g>
  );
}

/** Farfalla con le ali che battono (SMIL). Centro in (0,0). */
export function Farfalla({ colore, scala = 1 }: { colore: string; scala?: number }) {
  const chiaro = mescola(colore, '#ffffff', 0.45);
  return (
    <g transform={`scale(${scala}) rotate(90)`}>
      <g>
        <animateTransform attributeName="transform" type="scale" values="1 1;0.25 1;1 1" dur="0.34s" repeatCount="indefinite" />
        <path d="M 0 -2 C -14 -20 -26 -12 -20 0 C -26 10 -12 18 0 4 Z" fill={colore} />
        <path d="M 0 -2 C 14 -20 26 -12 20 0 C 26 10 12 18 0 4 Z" fill={colore} />
        <circle cx="-12" cy="-6" r="2.6" fill={chiaro} />
        <circle cx="12" cy="-6" r="2.6" fill={chiaro} />
      </g>
      <ellipse cx="0" cy="1" rx="2.2" ry="9" fill="#2F3A33" />
    </g>
  );
}

/** Piccola collina d'erba piatta sotto il fiore grande. */
export function Prato({ larghezza = 220 }: { larghezza?: number }) {
  const notte = useAspetto().tema === 'scuro';
  const T = notte ? TEMA.notte : TEMA.giorno;
  const fili = useMemo(() => Array.from({ length: 14 }, (_, i) => ({ x: (rnd(i + 1) - 0.5) * larghezza * 0.9, h: 14 + rnd(i + 40) * 22, c: rnd(i + 90) * 10 - 5 })), [larghezza]);
  return (
    <g>
      <ellipse cx="0" cy="10" rx={larghezza * 0.64} ry="24" fill={T.terra[0]} />
      <ellipse cx="0" cy="6" rx={larghezza * 0.46} ry="15" fill={T.terra[1]} />
      {fili.map((f, i) => (
        <path key={i} d={`M ${f.x} 6 Q ${f.x + f.c * 0.4} ${-f.h * 0.5} ${f.x + f.c} ${-f.h}`} stroke={T.erba} strokeWidth="3" strokeLinecap="round" fill="none" />
      ))}
    </g>
  );
}

/** Fiore autonomo in un <svg> responsivo. */
export function Fiore({ etichetta, larghezza, ...p }: FioreProps & { etichetta: string; larghezza?: number | string }) {
  const grande = (p.dettaglio ?? 'grande') === 'grande';
  const cr = Math.max(0, Math.min(1, p.crescita));
  const H = (p.etichette ? 105 : 170) + (p.etichette ? 70 : 190) * cr;
  const top = Math.round(H + (p.etichette ? 230 : grande ? 185 : 150));
  const meta = p.etichette ? 300 : grande ? 215 : 150;
  return (
    <svg viewBox={`${-meta} ${-top} ${meta * 2} ${top + (p.etichette ? Math.max(40, SAGOMA_L + 50 + 40 - H) : grande ? Math.max(40, (SAGOMA_L + 50) * 0.82 - H + 30) : 40)}`} width={larghezza ?? '100%'} role="img" aria-label={etichetta} className="overflow-visible block mx-auto" style={{ maxWidth: '100%' }}>
      {grande && <Prato larghezza={240} />}
      <FioreG {...p} />
    </svg>
  );
}
