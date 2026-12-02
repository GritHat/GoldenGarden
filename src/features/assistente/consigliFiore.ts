// Se l'agente "fiore" ha scritto src/data/fiore-consigli.ts, ne leggo i consigli (con fonte).
// import.meta.glob non fallisce se il file non esiste: in quel caso restano solo i miei.
import type { PetaloId } from '../../core/model';
import { PETALI } from '../../core/petali';
import type { Consiglio } from '../../data/assistente-consigli';

const moduli = import.meta.glob('../../data/fiore-consigli.ts');
const ID = new Set<string>(PETALI.map((p) => p.id));

function estrai(x: unknown, petalo: PetaloId | null, out: Consiglio[], prof = 0) {
  if (prof > 3 || !x || typeof x !== 'object') return;
  if (Array.isArray(x)) { x.forEach((v) => estrai(v, petalo, out, prof + 1)); return; }
  const o = x as Record<string, unknown>;
  const testo = [o.testo, o.frase, o.consiglio].find((v) => typeof v === 'string') as string | undefined;
  const p = (typeof o.petalo === 'string' && ID.has(o.petalo) ? o.petalo : petalo) as PetaloId | null;
  const f = o.fonte as { nome?: unknown; url?: unknown } | undefined;
  if (testo && p && f && typeof f.nome === 'string') {
    out.push({ petalo: p, testo, fonte: { nome: f.nome, url: typeof f.url === 'string' ? f.url : '' } });
    return;
  }
  for (const [k, v] of Object.entries(o)) estrai(v, ID.has(k) ? (k as PetaloId) : petalo, out, prof + 1);
}

let cache: Promise<Consiglio[]> | null = null;
export function consigliFiore(): Promise<Consiglio[]> {
  if (!cache) {
    cache = (async () => {
      try {
        const carica = Object.values(moduli)[0];
        if (!carica) return [];
        const out: Consiglio[] = [];
        estrai(await carica(), null, out);
        // solo frasi brevi e generiche
        return out.filter((c) => c.testo.length <= 220 && !/\b(dos[ei]|compress|farmac|pastigl)/i.test(c.testo));
      } catch {
        return [];
      }
    })();
  }
  return cache;
}
