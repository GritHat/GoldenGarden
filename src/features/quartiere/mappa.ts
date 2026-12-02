// Geometria del quartiere isometrico (adattata da Cartolina Viva, ridisegnata sulla griglia di Giardino).
// La griglia ha celle 0-10 × 0-8: ogni persona abita nella cella `persona.casa`.
// Disegnato da noi: nessuna mappa o tile esterna. Seed fisso = sempre identico in demo.
import { LUOGHI, type LuogoId } from '../../data/quartiere-luoghi';

export const U = 22;
const C = Math.cos(Math.PI / 6);
const PIANO = 0.92;
/** lato di una cella in unità del mondo */
export const S = 4;
const M = 0.7; // margine: metà della strada
export const NX = 11, NY = 9;

export type P = { x: number; y: number };
export const iso = (x: number, y: number, z = 0): P => ({ x: (x - y) * C * U, y: (x + y) * 0.5 * U - z * U * PIANO });
export const pts = (a: P[]) => a.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type Finestra = { id: string; poly: string; c: P; accesa: boolean; fase: number; faccia: 'dx' | 'sx'; piano: number };
export type TipoEd = 'casa' | 'cdc' | 'anziani' | 'banco';
export type Edificio = {
  id: string; tipo: TipoEd;
  x: number; y: number; w: number; d: number; h: number;
  tetto: string; sx: string; dx: string; finestre: Finestra[];
  tenda?: string; // banchi del mercato: tettoia colorata
  tinta?: string;
};
export type Albero = { id: string; c: P; r: number; x: number; y: number; tinta: string };

const r = rng(20261202);
const hash = (s: string) => { let h = 7; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };

function edificio(id: string, x: number, y: number, w: number, d: number, h: number, tipo: TipoEd = 'casa', accensione = 0.28): Edificio {
  const r = rng(hash(id) ^ 0x5bd1e995); // ogni palazzo ha le sue finestre, sempre uguali
  const X = x + w, Y = y + d;
  const tetto = pts([iso(x, y, h), iso(X, y, h), iso(X, Y, h), iso(x, Y, h)]);
  const sx = pts([iso(x, Y, 0), iso(X, Y, 0), iso(X, Y, h), iso(x, Y, h)]);
  const dx = pts([iso(X, y, 0), iso(X, Y, 0), iso(X, Y, h), iso(X, y, h)]);
  const finestre: Finestra[] = [];
  if (tipo !== 'banco') {
    const passo = 1.05;
    for (let z = 0; z < Math.floor(h); z++) {
      for (let xx = x + 0.3; xx + 0.5 <= X - 0.2; xx += passo) {
        const a = iso(xx, Y, z + 0.3), b = iso(xx + 0.5, Y, z + 0.3), c2 = iso(xx + 0.5, Y, z + 0.78), d2 = iso(xx, Y, z + 0.78);
        finestre.push({ id: `${id}-s-${z}-${xx.toFixed(1)}`, poly: pts([a, b, c2, d2]), c: iso(xx + 0.25, Y, z + 0.54), accesa: r() < accensione, fase: Math.floor(r() * 4), faccia: 'sx', piano: z });
      }
      for (let yy = y + 0.3; yy + 0.5 <= Y - 0.2; yy += passo) {
        const a = iso(X, yy, z + 0.3), b = iso(X, yy + 0.5, z + 0.3), c2 = iso(X, yy + 0.5, z + 0.78), d2 = iso(X, yy, z + 0.78);
        finestre.push({ id: `${id}-d-${z}-${yy.toFixed(1)}`, poly: pts([a, b, c2, d2]), c: iso(X, yy + 0.25, z + 0.54), accesa: r() < accensione * 0.85, fase: Math.floor(r() * 4), faccia: 'dx', piano: z });
      }
    }
  }
  return { id, tipo, x, y, w, d, h, tetto, sx, dx, finestre };
}

const cellaDi = (x: number, y: number) => `${x},${y}`;
export const luogoDellaCella = (x: number, y: number): LuogoId | null => {
  for (const [id, l] of Object.entries(LUOGHI) as [LuogoId, (typeof LUOGHI)[LuogoId]][]) {
    if (x >= l.x && x < l.x + l.w && y >= l.y && y < l.y + l.d) return id;
  }
  return null;
};

/** Rettangolo (in unità del mondo) di un gruppo di celle, già senza le strade. */
const rett = (cx: number, cy: number, w = 1, d = 1) => ({ x: cx * S + M, y: cy * S + M, w: w * S - 2 * M, d: d * S - 2 * M });
const polRett = (q: { x: number; y: number; w: number; d: number }) => pts([iso(q.x, q.y), iso(q.x + q.w, q.y), iso(q.x + q.w, q.y + q.d), iso(q.x, q.y + q.d)]);

// ---- Scena fissa: luoghi, palazzi di riempimento, alberi ----
const edifici: Edificio[] = [];
const alberi: Albero[] = [];
const albero = (x: number, y: number, tinta = '#14362B') => alberi.push({ id: `t${alberi.length}`, c: iso(x, y, 0), r: 8 + r() * 6, x, y, tinta });

// Luoghi a terra (poligoni) e loro elementi
export const SUOLO_LUOGHI: { id: LuogoId; poly: string; fill: string }[] = [];
export const DETTAGLI: { d: string; stroke: string; w: number; dash?: string }[] = [];
export const STAGNO = (() => {
  const q = rett(LUOGHI.parco.x, LUOGHI.parco.y, LUOGHI.parco.w, LUOGHI.parco.d);
  const c = iso(q.x + q.w * 0.68, q.y + q.d * 0.62);
  return { c, rx: 46, ry: 22 };
})();

{
  const p = LUOGHI.parco, q = rett(p.x, p.y, p.w, p.d);
  SUOLO_LUOGHI.push({ id: 'parco', poly: polRett(q), fill: '#123326' });
  const a = iso(q.x, q.y + q.d * 0.3), b = iso(q.x + q.w * 0.45, q.y + q.d * 0.9), c = iso(q.x + q.w, q.y + q.d * 0.15);
  DETTAGLI.push({ d: `M ${a.x} ${a.y} Q ${b.x} ${b.y} ${c.x} ${c.y}`, stroke: '#3B5A49', w: 7 });
  for (let k = 0; k < 14; k++) {
    const x = q.x + 0.5 + r() * (q.w - 1), y = q.y + 0.5 + r() * (q.d - 1);
    if (Math.hypot(x - (q.x + q.w * 0.68), (y - (q.y + q.d * 0.62)) * 1.6) < 2.2) continue;
    albero(x, y, k % 3 ? '#14402F' : '#1B4C38');
  }
}
{
  const o = LUOGHI.orto, q = rett(o.x, o.y, o.w, o.d);
  SUOLO_LUOGHI.push({ id: 'orto', poly: polRett(q), fill: '#2A2216' });
  for (let k = 0; k < 7; k++) {
    const yy = q.y + 0.7 + k * ((q.d - 1.4) / 6);
    const a = iso(q.x + 0.6, yy), b = iso(q.x + q.w - 2.2, yy);
    DETTAGLI.push({ d: `M ${a.x} ${a.y} L ${b.x} ${b.y}`, stroke: k % 2 ? '#4E8F3A' : '#6DB34A', w: 3.2, dash: '5 4' });
  }
  edifici.push(edificio('orto-capanno', q.x + q.w - 1.7, q.y + 0.6, 1.3, 1.3, 0.9, 'casa', 0));
  edifici[edifici.length - 1].tinta = '#3A2B1C';
}
{
  const m = LUOGHI.mercato, q = rett(m.x, m.y, m.w, m.d);
  SUOLO_LUOGHI.push({ id: 'mercato', poly: polRett(q), fill: '#221C2E' });
  const tende = ['#E76F51', '#F5B942', '#5BC27A', '#4FB3E8', '#D46A9A', '#F08A5D'];
  let k = 0;
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
    const bx = q.x + 0.5 + i * 2.2, by = q.y + 0.8 + j * 3.2;
    const e = edificio(`banco-${i}-${j}`, bx, by, 1.5, 1.2, 0.55, 'banco');
    e.tenda = tende[k++ % tende.length];
    edifici.push(e);
  }
}
{
  const c = LUOGHI.cdc, q = rett(c.x, c.y, c.w, c.d);
  SUOLO_LUOGHI.push({ id: 'cdc', poly: polRett(q), fill: '#10241F' });
  edifici.push(edificio('cdc', q.x + 0.4, q.y + 0.4, q.w - 0.8, q.d - 2.4, 2, 'cdc', 0.8));
  albero(q.x + 1.2, q.y + q.d - 0.8, '#1B4C38'); albero(q.x + q.w - 1.2, q.y + q.d - 0.8, '#1B4C38');
}
{
  const a = LUOGHI.anziani, q = rett(a.x, a.y, a.w, a.d);
  SUOLO_LUOGHI.push({ id: 'anziani', poly: polRett(q), fill: '#1A1A2A' });
  edifici.push(edificio('anziani', q.x + 0.2, q.y + 0.2, q.w - 0.4, q.d - 0.4, 1.6, 'anziani', 0.9));
}

/** Celle di riempimento: palazzine o alberi, decisi una volta sola (seed fisso). */
type Riempimento = { cella: string; tipo: 'palazzo' | 'giardino'; h: number };
const RIEMPIMENTO: Riempimento[] = [];
for (let x = 0; x < NX; x++) for (let y = 0; y < NY; y++) {
  if (luogoDellaCella(x, y)) continue;
  RIEMPIMENTO.push({ cella: cellaDi(x, y), tipo: r() < 0.8 ? 'palazzo' : 'giardino', h: 1.4 + Math.floor(r() * 4) * 0.8 });
}
const ALTEZZE_RIEMPIMENTO = Object.fromEntries(RIEMPIMENTO.map((q) => [q.cella, q]));

export type Casa = { persona: string; cella: P; tetto: P; finestra: Finestra | null; edificio: Edificio };

/** Costruisce la scena con le case delle persone al loro posto. Pura e memoizzabile. */
export function costruisciScena(case_: { id: string; x: number; y: number }[]) {
  const occupate = new Map<string, string>();
  for (const c of case_) if (!occupate.has(cellaDi(c.x, c.y))) occupate.set(cellaDi(c.x, c.y), c.id);
  const lista: Edificio[] = [...edifici];
  const alb: Albero[] = [...alberi];
  const casePersone: Record<string, Casa> = {};
  const rr = rng(4242);
  for (const q of RIEMPIMENTO) {
    const [x, y] = q.cella.split(',').map(Number);
    if (occupate.has(q.cella)) continue;
    const z = rett(x, y);
    if (q.tipo === 'palazzo') lista.push(edificio(`b${x}-${y}`, z.x + 0.15, z.y + 0.15, z.w - 0.3, z.d - 0.3, q.h, 'casa', 0.2));
    else for (let k = 0; k < 3; k++) alb.push({ id: `g${x}-${y}-${k}`, c: iso(z.x + 0.6 + rr() * (z.w - 1.2), z.y + 0.6 + rr() * (z.d - 1.2)), r: 8 + rr() * 5, x: z.x + 1, y: z.y + 1, tinta: '#14362B' });
  }
  for (const c of case_) {
    const x = Math.max(0, Math.min(NX - 1, Math.round(c.x))), y = Math.max(0, Math.min(NY - 1, Math.round(c.y)));
    // chi abita nella stessa cella o dentro un luogo: casa più piccola, spostata di lato
    const prima = occupate.get(cellaDi(x, y)) === c.id && !luogoDellaCella(x, y);
    const z = rett(x, y);
    const h = 2 + (hash(c.id) % 3) * 0.8;
    const ed = prima
      ? edificio(`casa-${c.id}`, z.x + 0.35, z.y + 0.35, z.w - 0.7, z.d - 0.7, Math.max(h, ALTEZZE_RIEMPIMENTO[cellaDi(x, y)]?.h ?? 0), 'casa', 0.25)
      : edificio(`casa-${c.id}`, z.x + 0.2 + (hash(c.id) % 2) * 1.2, z.y + 0.2, 1.2, 1.2, 1.6, 'casa', 0.3);
    // la sua finestra: la più alta sulla facciata di sinistra, sempre accesa
    const fs = ed.finestre.filter((f) => f.faccia === 'sx');
    const top = Math.max(...fs.map((f) => f.piano), 0);
    const finestra = fs.filter((f) => f.piano === top)[Math.floor(fs.filter((f) => f.piano === top).length / 2)] ?? null;
    if (finestra) finestra.accesa = true;
    lista.push(ed);
    casePersone[c.id] = { persona: c.id, cella: { x, y }, tetto: iso(ed.x + ed.w / 2, ed.y + ed.d / 2, ed.h + 0.15), finestra, edificio: ed };
  }
  const scena = ordinaPittore<Elemento>([
    ...lista.map((e) => ({ ...e, k: 'e' as const })),
    ...alb.map((a) => ({ ...a, k: 'a' as const, w: 0.05, d: 0.05 })),
  ]);
  return { scena, case: casePersone };
}

// Strade lungo tutti i bordi delle celle; lampioni agli incroci.
export const STRADE: string[] = [];
export const LAMPIONI: P[] = [];
const LX = NX * S, LY = NY * S;
for (let k = 0; k <= NX; k++) STRADE.push(pts([iso(k * S - M, -M), iso(k * S + M, -M), iso(k * S + M, LY + M), iso(k * S - M, LY + M)]));
for (let k = 0; k <= NY; k++) STRADE.push(pts([iso(-M, k * S - M), iso(LX + M, k * S - M), iso(LX + M, k * S + M), iso(-M, k * S + M)]));
for (let i = 0; i <= NX; i += 1) for (let j = 0; j <= NY; j += 1) if ((i + j) % 2 === 0) LAMPIONI.push(iso(i * S + M * 0.9, j * S + M * 0.9, 0.5));
export const SUOLO = pts([iso(-M * 3, -M * 3), iso(LX + M * 3, -M * 3), iso(LX + M * 3, LY + M * 3), iso(-M * 3, LY + M * 3)]);

/** Punto di riferimento di un luogo (centro, un po' sollevato) e il suo poligono a terra. */
export const CENTRO_LUOGO: Record<LuogoId, P> = Object.fromEntries(
  (Object.keys(LUOGHI) as LuogoId[]).map((id) => {
    const l = LUOGHI[id];
    const alto = id === 'cdc' || id === 'anziani' ? 2.4 : 0.6;
    return [id, iso((l.x + l.w / 2) * S, (l.y + l.d / 2) * S, alto)];
  }),
) as Record<LuogoId, P>;

// Ordine del pittore per scatole isometriche: prima chi sta dietro.
type Scatola = { x: number; y: number; w: number; d: number };
const dietro = (a: Scatola, b: Scatola) => b.x >= a.x + a.w - 1e-6 || b.y >= a.y + a.d - 1e-6;
function ordinaPittore<T extends Scatola>(lista: T[]): T[] {
  const resto = [...lista].sort((a, b) => a.x + a.y - (b.x + b.y));
  const out: T[] = [];
  while (resto.length) {
    const i = resto.findIndex((a) => !resto.some((b) => b !== a && dietro(b, a) && !dietro(a, b)));
    out.push(...resto.splice(i < 0 ? 0 : i, 1));
  }
  return out;
}
export type Elemento = ({ k: 'e' } & Edificio) | ({ k: 'a'; w: number; d: number } & Albero);

/** Limiti del disegno intero (in unità del viewBox). */
export const LIMITI = (() => {
  const a = iso(-M * 3, LY + M * 3), b = iso(LX + M * 3, -M * 3), top = iso(-M * 3, -M * 3, 5), bot = iso(LX + M * 3, LY + M * 3);
  return { x0: a.x - 20, x1: b.x + 20, y0: top.y - 90, y1: bot.y + 20 };
})();

// Filo curvo da A a B, alzato verso l'alto come un filo teso tra i tetti.
export function curva(a: P, b: P, alza = 0.3): string {
  const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
  const dist = Math.hypot(b.x - a.x, b.y - a.y);
  return `M ${a.x.toFixed(1)} ${a.y.toFixed(1)} Q ${mx.toFixed(1)} ${(my - dist * alza - 30).toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
}

/** Inquadratura: un viewBox che contiene i punti, con le proporzioni del contenitore. */
export function inquadra(punti: P[], aspetto: number, minW = 560, margine = 160): [number, number, number, number] {
  if (!punti.length) {
    const w = LIMITI.x1 - LIMITI.x0, h = LIMITI.y1 - LIMITI.y0;
    const cx = (LIMITI.x0 + LIMITI.x1) / 2, cy = (LIMITI.y0 + LIMITI.y1) / 2;
    let W = w, H = h;
    if (W / H > aspetto) H = W / aspetto; else W = H * aspetto;
    // su schermi stretti non serve tutto il quartiere: si taglia un po' ai lati
    if (aspetto < 1) { W = Math.max(w * 0.62, H * aspetto); H = W / aspetto; if (H > h * 1.05) { H = h * 1.05; W = H * aspetto; } }
    return [cx - W / 2, cy - H / 2, W, H];
  }
  const xs = punti.map((p) => p.x), ys = punti.map((p) => p.y);
  let x0 = Math.min(...xs) - margine, x1 = Math.max(...xs) + margine, y0 = Math.min(...ys) - margine * 1.4, y1 = Math.max(...ys) + margine * 1.7; // spazio sotto per il testo che spiega
  let W = Math.max(x1 - x0, minW), H = y1 - y0;
  if (W / H > aspetto) H = W / aspetto; else W = H * aspetto;
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  x0 = cx - W / 2; y0 = cy - H / 2;
  return [x0, y0, W, H];
}
