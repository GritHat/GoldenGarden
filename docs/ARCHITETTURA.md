# Giardino — architettura e regole per chi sviluppa

**Giardino** collega familiari, amici e vicini perché si prendano cura gli uni degli altri, soprattutto delle persone anziane, fragili o sole.
- Ogni persona è un **nodo** e i legami sono **fili d'oro**.
- Ogni persona ha un **fiore** a 5 petali: frutta e verdura, acqua, cereali e legumi, movimento, terapia.
- Il network insieme forma un **giardino**.

## Comandi
- `npm run dev`: sviluppo su http://0.0.0.0:5190 (WebSocket `/rete` sulla stessa porta).
- `npm start`: build, poi preview sulla porta 5190.
- Controllo dei tipi senza toccare `dist`: `npx tsc -p tsconfig.app.json --noEmit`.
- Per provare in parallelo ad altri: `GIARDINO_STATO=/tmp/<tuo>.json npx vite --port <porta tua> --strictPort`.

## File comuni (NON modificarli: se serve qualcosa, scrivilo nel tuo report finale)
- `src/core/model.ts`: tipi condivisi (Persona, Filo, Segno, Messaggio, Promemoria, Terapia, Richiesta, Incontro, Avviso) e `nuovoId`, `oggi`.
- `src/core/stato.ts`: riduttore. Azioni generiche:
  - `{t:'metti', c, doc}`, `{t:'aggiorna', c, id, patch}`, `{t:'togli', c, id}`;
  - per dati propri di una funzione: `{t:'mettiExtra', c:'<tua-chiave>', doc}` e `{t:'togliExtra', c, id}`, salvati in `stato.extra[c]`.
- `src/core/rete.ts`:
  - `useRete()` restituisce `{stato, modo, online, invia}`;
  - `invia(azione)`;
  - `segnala(aPersona|'*', tipo, dati)` e `suSegnale(fn)` per i segnali effimeri (WebRTC, squilli), che non vengono salvati;
  - `statoCorrente()`.
- `src/core/io.ts`: `useIo()` e `ioCorrente()` danno l'id della persona che usa il dispositivo.
- `src/core/petali.ts`: `PETALI` (obiettivi e fonti), `obiettivo()`, `pienezza()`, `segniDelGiorno()`, `petaloDaFrase()`.
- `src/core/voce.ts`: `parla(testo, {onParola, onFine})` (TTS web o nativo) e `zitto()`.
- `src/core/ascolto.ts`: `ascolta()` restituisce una Promise con la frase in italiano (Web Speech o nativo Android); c'è anche `ascoltoDisponibile()`.
- `src/core/nativo.ts`: ponte Android `window.GiardinoNativo` (notifica, programma, annulla, ascolta, parla, chiama) ed eventi `suNativo()`. Nel browser è null: serve sempre un ripiego web.
- `src/core/emergenza.ts`: `eEmergenza(testo)` ed `eCrisi(testo)`. Con frasi di emergenza si mostra solo il 112, senza interpretare nulla.
- `src/shell/*`: guscio, navigazione (`vai('terapia')`, `dettaglio()`), avvisi, `<Avvertenza/>`.
- `src/data/seme.ts`: persone, fili, terapie e promemoria di esempio, tutti inventati.

## Le tue cartelle
Ogni funzione vive solo in `src/features/<nome>/`. Dati statici propri in `src/data/<nome>-*.ts`; documenti e fonti in `docs/fonti/<nome>/`.

`src/features/<nome>/index.tsx` deve continuare a esportare gli stessi nomi del segnaposto: il guscio li importa.

| Funzione | Esporta |
|---|---|
| rete | `SchermataRete`, `ServiziRete` |
| fiore | `SchermataFiore`, `SchermataGiardino`, `ServiziFiore` |
| terapia | `SchermataTerapia` |
| assistente | `PulsanteAssistente` |
| quartiere | `SchermataQuartiere` |

Puoi importare da un'altra funzione **solo** ciò che quella esporta in `index.tsx`. Per componenti riusabili crea `src/features/<nome>/condivisi.ts` e dichiaralo nel report.

## Design system
- Notte (`notte-900` #0B1020) e carta (#FBF5E9), filo d'oro `oro-300` #FFD36E.
- Petali: `foglia-400` frutta e verdura, `acqua-400`, `grano-400` cereali e legumi, `movimento-400`, `cura-400` terapia.
- Font: Atkinson Hyperlegible per l'interfaccia, Fraunces per i titoli, Caveat per la scrittura a mano.
- Framer Motion per i movimenti, SVG per fiori, fili e quartiere.

**Accessibilità prima di tutto.** Il target sono anziani e persone con disabilità:
- testo ≥ 18 px (≥ 22 px con `persona.semplice`), aree di tocco ≥ 56 px, contrasto AA;
- `aria-label` su tutto, utilizzabile da tastiera;
- se `persona.semplice` è vero: **un solo bottone grande** e la voce, niente menu nascosti.

Da riusare (copia e adatta, non importare da fuori repo):
- `/home/hat/Desktop/beautiful hack/day_2/challenge_1/demo/src`: Cartolina Viva (quartiere isometrico, fili d'oro, agente a regole, voce);
- `/home/hat/Desktop/beautiful hack/day_2/challenge_2/demo/src`: Lettera Viva (frasi ancorate alla fonte, barra di fedeltà, stampa);
- `/home/hat/Desktop/beautiful hack/day_2/challenge_3/demo/src`: FILO (Fiore dei 5 colori, Filo, Avatar, ChiamataInArrivo, Telefonata, verifica frase-per-fonte).

## Regole dell'hackathon (vincolanti: ogni violazione esclude il progetto)
1. **Non commerciale:** niente pubblicità, vendita, marketing.
2. **Nessun marchio** (nemmeno i promotori) e **nessun nome commerciale di farmaci**: solo il principio attivo.
3. **Open source non commerciale:** PolyForm Noncommercial, file LICENSE.
4. **NON diagnostica:** informa, orienta, ricorda, collega. Non fa diagnosi, non stima il rischio individuale, non interpreta sintomi o parametri clinici.
5. **Accanto al medico e al farmacista, mai al loro posto:** per ogni dubbio rimanda a loro o al SSN; in emergenza al 112.
6. **Nessun intervento sui farmaci:** non suggerisce, confronta, dosa, modifica o sospende farmaci, integratori o vaccini. La terapia mostrata è **solo il testo scritto dal medico**.
7. **Nessuna scorciatoia:** non vende, non indica dove comprare, non confronta prezzi.
8. **Solo fonti ufficiali, dati aperti o sintetici:** nessun dato sanitario reale. Persone e luoghi sono inventati.

Lingua dell'interfaccia: italiano semplice, frasi brevi, niente gergo.
