// Montato sempre: agli orari di controllo crea gli avvisi dei petali grigi con un consiglio da fonte ufficiale.
// Con ?demo=1 mostra «Simula sera» (controllo subito) e «Semina settimana» (gesti di esempio, sintetici).
import { useEffect, useState } from 'react';
import { invia, statoCorrente, useRete } from '../../core/rete';
import { ioCorrente } from '../../core/io';
import { oggi } from '../../core/model';
import { PETALI, obiettivo } from '../../core/petali';
import { ORARI_CONTROLLO, avvisiPetaliGrigi, giornoFa, network } from './logica';

/** Esegue il controllo dei petali grigi adesso. Restituisce quanti avvisi ha creato. */
export function controllaPetaliGrigi(): number {
  const nuovi = avvisiPetaliGrigi(statoCorrente());
  nuovi.forEach((a) => invia({ t: 'metti', c: 'avvisi', doc: a }));
  return nuovi.length;
}

const ora = () => { const d = new Date(); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
const demo = () => new URLSearchParams(location.search).get('demo') === '1';

/** Gesti sintetici negli ultimi 6 giorni per il network di chi usa il dispositivo (solo demo). */
function seminaSettimana() {
  const io = ioCorrente(); if (!io) return;
  const s = statoCorrente();
  const persone = network(s, io);
  persone.forEach((pid, pi) => {
    for (let g = 1; g <= 6; g++) {
      const giorno = giornoFa(g);
      PETALI.forEach((p, k) => {
        const ob = obiettivo(s, pid, p.id); if (ob <= 0) return;
        const x = Math.sin((pi + 1) * 12.9 + g * 7.3 + k * 3.1) * 0.5 + 0.5;
        const q = Math.round(ob * Math.min(1, 0.25 + x * 0.95) / p.passo) * p.passo;
        if (q <= 0) return;
        const id = `demo-${pid}-${giorno}-${p.id}`;
        invia({ t: 'metti', c: 'segni', doc: { id, persona: pid, petalo: p.id, quantita: q, giorno, at: new Date(giorno + 'T12:00').getTime(), da: pid } });
      });
    }
  });
}

export function ServiziFiore() {
  const { modo } = useRete();
  const [esito, setEsito] = useState('');
  useEffect(() => {
    if (modo === 'connessione') return; // aspetta lo stato vero
    const giro = () => {
      const g = oggi(), h = ora();
      for (const o of ORARI_CONTROLLO) {
        if (h < o) continue;
        const k = `giardino:fiore:controllo:${g}:${o}`;
        try { if (localStorage.getItem(k)) continue; localStorage.setItem(k, '1'); } catch { /* */ }
        controllaPetaliGrigi();
      }
    };
    giro();
    const t = setInterval(giro, 30_000);
    return () => clearInterval(t);
  }, [modo]);

  if (!demo()) return null;
  return (
    <div className="fixed left-3 top-[64px] z-30 flex gap-2 opacity-70 hover:opacity-100" aria-label="Comandi della demo">
      <button onClick={() => { const n = controllaPetaliGrigi(); setEsito(`Controllo fatto: ${n} ${n === 1 ? 'avviso' : 'avvisi'}`); setTimeout(() => setEsito(''), 4000); }}
        className="min-h-[56px] rounded-full px-5 bg-inchiostro-800 border border-oro-300/60 text-[18px] shadow-xl" aria-label="Simula sera: controlla subito i petali grigi">
        🌙 Simula sera
      </button>
      <button onClick={() => { seminaSettimana(); setEsito('Settimana di esempio seminata'); setTimeout(() => setEsito(''), 4000); }}
        className="min-h-[56px] rounded-full px-5 bg-inchiostro-800 border border-foglia-400/60 text-[18px] shadow-xl" aria-label="Semina una settimana di gesti di esempio">
        🌱 Semina settimana
      </button>
      {esito && <p className="rounded-2xl bg-carta-50 text-notte-900 px-4 py-2 text-[18px] font-bold" aria-live="polite">{esito}</p>}
    </div>
  );
}
