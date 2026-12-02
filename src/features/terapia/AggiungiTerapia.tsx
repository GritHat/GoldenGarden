// Un familiare o chi aiuta copia (o detta) il testo scritto dal medico, parola per parola.
// Giardino non propone né completa nulla: salva solo ciò che viene copiato.
import { useState } from 'react';
import { motion } from 'framer-motion';
import { invia } from '../../core/rete';
import { ascolta, ascoltoDisponibile } from '../../core/ascolto';
import type { Id, Persona, Terapia } from '../../core/model';
import { nuovoId, oggi } from '../../core/model';
import { SCHEDE } from '../../data/terapia-schede';

export function AggiungiTerapia({ persone, perIniziale, onFatto }: { persone: Persona[]; perIniziale: Id; onFatto: () => void }) {
  const [per, setPer] = useState<Id>(perIniziale);
  const [testo, setTesto] = useState('');
  const [medico, setMedico] = useState('');
  const [principio, setPrincipio] = useState('');
  const [orari, setOrari] = useState<string[]>(['08:00']);
  const [ascoltando, setAscoltando] = useState(false);
  const [errore, setErrore] = useState('');

  const detta = async () => {
    setAscoltando(true);
    const frase = await ascolta();
    setAscoltando(false);
    if (frase) setTesto((t) => (t ? `${t.trim()} ${frase}` : frase));
  };

  const salva = () => {
    const ore = [...new Set(orari.filter((o) => /^\d{2}:\d{2}$/.test(o)))].sort();
    if (!testo.trim()) return setErrore('Copia il testo scritto dal medico.');
    if (!ore.length) return setErrore('Aggiungi almeno un orario.');
    const t: Terapia = {
      id: nuovoId('t-'), persona: per, testoMedico: testo.trim(),
      medico: medico.trim() || 'Medico curante',
      principioAttivo: principio.trim().toLowerCase() || undefined,
      orari: ore, dal: oggi(),
    };
    invia({ t: 'metti', c: 'terapie', doc: t });
    onFatto();
  };

  const campo = 'w-full rounded-2xl bg-notte-800 border-2 border-white/15 focus:border-oro-300 px-4 py-3 text-[20px] text-carta-50 placeholder:text-[var(--testo-tenue)]';

  return (
    <motion.form
      initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 12 }}
      onSubmit={(e) => { e.preventDefault(); salva(); }}
      className="rounded-[28px] bg-notte-700 border border-white/10 px-4 py-5 space-y-5"
      aria-label="Aggiungi la terapia scritta dal medico"
    >
      <h3 className="font-serif text-[26px]">Aggiungi la terapia scritta dal medico</h3>

      {persone.length > 1 && (
        <fieldset>
          <legend className="text-[18px] mb-2">Per chi è?</legend>
          <div className="flex flex-wrap gap-2">
            {persone.map((p) => (
              <button type="button" key={p.id} onClick={() => setPer(p.id)} aria-pressed={per === p.id}
                className={`min-h-[56px] rounded-full pl-1.5 pr-4 flex items-center gap-2 text-[19px] border-2 ${per === p.id ? 'border-oro-300 bg-notte-600' : 'border-white/15'}`}>
                <span className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-notte-900" style={{ background: p.colore }}>{p.nome[0]}</span>
                {p.nome}
              </button>
            ))}
          </div>
        </fieldset>
      )}

      <div>
        <label htmlFor="ter-testo" className="block text-[18px] mb-2">Testo del medico</label>
        <p className="mb-2 rounded-xl bg-oro-300/15 border border-oro-300/60 text-oro-300 px-3 py-2 text-[18px] font-bold" role="note">
          Copia esattamente ciò che ha scritto il medico.
        </p>
        <textarea id="ter-testo" value={testo} onChange={(e) => setTesto(e.target.value)} rows={4} className={campo}
          placeholder="Incolla o detta qui, parola per parola" />
        {ascoltoDisponibile() && (
          <button type="button" onClick={detta} disabled={ascoltando}
            className="mt-2 min-h-[56px] rounded-2xl border-2 border-white/20 px-4 text-[18px]">
            {ascoltando ? 'Ti ascolto…' : '🎙 Detta il testo'}
          </button>
        )}
      </div>

      <div>
        <label htmlFor="ter-medico" className="block text-[18px] mb-2">Chi l'ha scritto</label>
        <input id="ter-medico" value={medico} onChange={(e) => setMedico(e.target.value)} className={campo} placeholder="Es. medico di famiglia" />
      </div>

      <div>
        <label htmlFor="ter-principio" className="block text-[18px] mb-1">Principio attivo <span className="text-[var(--testo-tenue)]">(facoltativo)</span></label>
        <p className="text-[15px] text-[var(--testo-tenue)] mb-2">Solo il principio attivo, non il nome commerciale. Se non lo sai, chiedi al farmacista.</p>
        <input id="ter-principio" list="ter-principi" value={principio} onChange={(e) => setPrincipio(e.target.value)} className={campo} placeholder="Es. metformina" autoComplete="off" />
        <datalist id="ter-principi">{Object.keys(SCHEDE).map((k) => <option key={k} value={k} />)}</datalist>
      </div>

      <fieldset>
        <legend className="text-[18px] mb-2">Orari indicati dal medico</legend>
        <ul className="space-y-2">
          {orari.map((o, i) => (
            <li key={i} className="flex gap-2 items-center">
              <input type="time" value={o} aria-label={`Orario ${i + 1}`} className={`${campo} max-w-[180px]`}
                onChange={(e) => setOrari((xs) => xs.map((x, k) => (k === i ? e.target.value : x)))} />
              {orari.length > 1 && (
                <button type="button" onClick={() => setOrari((xs) => xs.filter((_, k) => k !== i))} className="min-h-[56px] min-w-[56px] rounded-2xl border-2 border-white/15 text-[18px]" aria-label={`Togli l'orario ${o}`}>✕</button>
              )}
            </li>
          ))}
        </ul>
        <button type="button" onClick={() => setOrari((xs) => [...xs, '20:00'])} className="mt-2 min-h-[56px] rounded-2xl border-2 border-dashed border-white/25 px-4 text-[18px]">+ Aggiungi un orario</button>
      </fieldset>

      {errore && <p className="text-[18px] text-ambra-400" role="alert">{errore}</p>}

      <div className="flex flex-wrap gap-3">
        <button type="submit" className="min-h-[56px] rounded-2xl bg-oro-300 text-notte-900 font-bold text-[20px] px-6">Salva</button>
        <button type="button" onClick={onFatto} className="min-h-[56px] rounded-2xl border-2 border-white/20 px-5 text-[19px]">Annulla</button>
      </div>
      <p className="text-[15px] text-[var(--testo-tenue)]">Giardino mostra solo questo testo. Per ogni dubbio sulla terapia chiedi al medico o al farmacista.</p>
    </motion.form>
  );
}
