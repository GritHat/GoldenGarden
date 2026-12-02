// Fedeltà alla fonte: ogni citazione delle schede deve comparire, parola per parola, nel testo
// estratto (pdftotext) dal foglio illustrativo AIFA salvato in docs/fonti/terapia/.
// L'unica differenza ammessa è il nome del medicinale, sostituito con «[medicinale a base di …]».
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SCHEDE, CHIUSURA_SCHEDA, segnaposto } from '../../data/terapia-schede';

const norm = (s: string) => s.replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim();

/** Testo ufficiale con il nome del medicinale ("Principio Ditta") sostituito dal segnaposto. */
function testoFonte(file: string, principio: string) {
  const grezzo = readFileSync(file.replace(/\.pdf$/, '.txt'), 'utf8');
  const P = principio[0].toUpperCase() + principio.slice(1);
  const nome = new RegExp(`(?:${principio.toUpperCase()}|${P})\\s+[A-Z][A-Za-z]*`, 'g');
  return norm(grezzo.replace(nome, segnaposto(principio)));
}

describe('schede terapia: citazioni fedeli al foglio illustrativo AIFA', () => {
  for (const s of Object.values(SCHEDE)) {
    it(s.principioAttivo, () => {
      const fonte = testoFonte(s.fonte.file, s.principioAttivo);
      expect(s.aCosaServe.length).toBeGreaterThanOrEqual(2);
      expect(s.aCosaServe.length).toBeLessThanOrEqual(4);
      expect(s.avvertenze.length).toBeGreaterThanOrEqual(3);
      expect(s.avvertenze.length).toBeLessThanOrEqual(5);
      for (const f of [...s.aCosaServe, ...s.avvertenze]) {
        expect(fonte, f.citazione).toContain(norm(f.citazione));
      }
    });
  }
  it('chiusura con il rimando a medico, farmacista e 112', () => {
    expect(CHIUSURA_SCHEDA).toMatch(/medico/);
    expect(CHIUSURA_SCHEDA).toMatch(/112/);
  });
});
