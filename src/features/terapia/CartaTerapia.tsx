// La terapia come una grande carta: SOLO il testo del medico, parola per parola, tra virgolette.
// Sotto, gli orari di oggi con «Fatto»: è un'aderenza dichiarata da chi la segna, non un controllo medico.
import { motion } from 'framer-motion';
import { invia } from '../../core/rete';
import type { Id, Persona, Terapia } from '../../core/model';
import { nuovoId, oggi } from '../../core/model';
import { schedaPer } from '../../data/terapia-schede';
import { IconaAltoparlante, IconaSpunta, Karaoke, momento, oraDi, useLettore, type Presa, type SegnoTerapia } from './comuni';

const PREFISSO = 'Il medico ha scritto: ';

export function segnaFatto(terapia: Terapia, ora: string, da: Id) {
  const s: SegnoTerapia = {
    id: nuovoId('s-'), persona: terapia.persona, petalo: 'terapia', quantita: 1,
    giorno: oggi(), at: Date.now(), da, terapia: terapia.id, orario: ora,
  };
  invia({ t: 'metti', c: 'segni', doc: s });
}

/** Testo del medico tra virgolette, con karaoke durante «Ascolta». */
export function TestoMedico({ terapia, lettore, grande = false }: { terapia: Terapia; lettore: ReturnType<typeof useLettore>; grande?: boolean }) {
  return (
    <blockquote className={`font-serif leading-snug ${grande ? 'text-[34px]' : 'text-[26px]'}`} aria-label={`Testo del medico: ${terapia.testoMedico}`}>
      <span className="text-cura-400 font-bold" aria-hidden>«</span>
      <Karaoke testo={terapia.testoMedico} pos={lettore.pos - PREFISSO.length} attivo={lettore.attivo} tenue="opacity-35" />
      <span className="text-cura-400 font-bold" aria-hidden>»</span>
    </blockquote>
  );
}

export function BottoneAscolta({ terapia, lettore, grande = false }: { terapia: Terapia; lettore: ReturnType<typeof useLettore>; grande?: boolean }) {
  return (
    <button
      onClick={() => (lettore.attivo ? lettore.ferma() : lettore.leggi(PREFISSO + terapia.testoMedico))}
      className={`rounded-2xl bg-inchiostro-800 text-carta-50 font-bold flex items-center justify-center gap-2 ${grande ? 'min-h-[80px] text-[26px] px-6' : 'min-h-[56px] text-[20px] px-5'}`}
      aria-label={lettore.attivo ? 'Ferma la lettura' : 'Ascolta il testo del medico'}
    >
      <IconaAltoparlante size={grande ? 34 : 26} attivo={lettore.attivo} /> {lettore.attivo ? 'Ferma' : 'Ascolta'}
    </button>
  );
}

export function CartaTerapia({ terapia, prese, io, persone, onCapire, onCancella }: {
  terapia: Terapia; prese: Presa[]; io: Id; persone: Record<Id, Persona>;
  onCapire: () => void; onCancella: () => void;
}) {
  const lettore = useLettore();
  const scheda = schedaPer(terapia.principioAttivo);
  const mie = prese.filter((p) => p.terapia.id === terapia.id);

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 16, rotate: -0.6 }} animate={{ opacity: 1, y: 0, rotate: 0 }}
      className="relative rounded-[28px] bg-carta-50 text-inchiostro-800 px-5 pt-6 pb-5 shadow-[0_18px_40px_rgba(0,0,0,.45)]"
      style={{ backgroundImage: 'repeating-linear-gradient(0deg, transparent 0 37px, rgba(30,42,90,.06) 37px 38px)' }}
      aria-label={`Terapia scritta da ${terapia.medico}`}
    >
      <div className="absolute -top-3 left-6 rounded-full bg-cura-400 text-notte-900 text-[14px] font-bold px-3 py-1">Scritto dal medico</div>

      <TestoMedico terapia={terapia} lettore={lettore} />
      <p className="mt-3 font-mano text-[26px] text-inchiostro-800/85">— {terapia.medico}</p>
      {terapia.principioAttivo && <p className="mt-1 text-[16px] text-inchiostro-800/75">Principio attivo: <b>{terapia.principioAttivo}</b></p>}

      <div className="mt-4 flex flex-wrap gap-3">
        <BottoneAscolta terapia={terapia} lettore={lettore} />
        {scheda && (
          <button onClick={onCapire} className="min-h-[56px] rounded-2xl border-2 border-inchiostro-800 text-inchiostro-800 font-bold text-[19px] px-4" aria-label={`Capire a cosa serve: ${scheda.principioAttivo}`}>
            Capire a cosa serve
          </button>
        )}
      </div>

      <h4 className="mt-5 text-[16px] font-bold uppercase tracking-wider text-inchiostro-800/70">Oggi</h4>
      <ul className="mt-2 space-y-2">
        {mie.map((p) => {
          const chi = p.segno ? persone[p.segno.da] : undefined;
          return (
            <li key={p.ora} className={`flex items-center gap-3 rounded-2xl px-3 py-2 border-2 ${p.segno ? 'border-foglia-600/60 bg-foglia-400/15' : 'border-inchiostro-800/15 bg-white/60'}`}>
              <span className="font-bold text-[24px] tabular-nums w-[78px]">{p.ora}</span>
              <span className="flex-1 text-[17px] leading-tight">
                {p.segno ? (
                  <>Fatto{p.segno.at ? ` alle ${oraDi(p.segno.at)}` : ''}{chi ? ` · segnato da ${chi.id === io ? 'te' : chi.nome}` : ''}</>
                ) : (
                  <span className="text-inchiostro-800/75">{momento(p.ora)}</span>
                )}
              </span>
              {p.segno ? (
                <button
                  onClick={() => invia({ t: 'togli', c: 'segni', id: p.segno!.id })}
                  className="min-h-[56px] rounded-xl px-3 text-[15px] underline text-inchiostro-800/80"
                  aria-label={`Annulla il fatto delle ${p.ora}`}
                >
                  Annulla
                </button>
              ) : (
                <button
                  onClick={() => segnaFatto(terapia, p.ora, io)}
                  className="min-h-[56px] rounded-xl bg-foglia-600 text-white font-bold text-[20px] px-4 flex items-center gap-1.5"
                  aria-label={`Segna come fatto: ${p.ora}`}
                >
                  <IconaSpunta size={22} /> Fatto
                </button>
              )}
            </li>
          );
        })}
      </ul>
      <p className="mt-2 text-[14px] text-inchiostro-800/70">«Fatto» lo segna chi c'è: è un promemoria, non un controllo medico.</p>

      <div className="mt-3 flex justify-end">
        <button onClick={onCancella} className="min-h-[48px] text-[14px] text-inchiostro-800/70 underline px-2" aria-label="Cancella questa scheda da Giardino">
          Cancella questa scheda
        </button>
      </div>
    </motion.article>
  );
}
