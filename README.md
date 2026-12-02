# Giardino

> Ci prendiamo cura gli uni degli altri, un filo d'oro alla volta.

Giardino collega familiari, amici e vicini perché si prendano cura gli uni degli altri, soprattutto delle persone anziane, fragili o sole. Beautiful Hack 2026, giorno 2 «Long Life Hack».

- **La rete:** ogni persona è un nodo e i fili d'oro sono i legami. Si tocca un nodo per lasciare un messaggio vocale o un promemoria, per chiamare subito o per programmare una chiamata pre-registrata, anche ricorrente.
- **Il fiore:** 5 petali come i pilastri quotidiani delle linee guida ufficiali (CREA 2018, ISS, OMS): frutta e verdura, acqua, cereali e legumi, movimento, costanza nella terapia. Chiunque nella rete può segnare un gesto fatto, e il fiore cresce. Insieme si forma un giardino.
- **I petali grigi:** se un petalo resta grigio, la rete riceve un consiglio pratico da una fonte ufficiale.
- **Il quartiere:** vista isometrica. Chi vive solo, con un tocco, trova chi ha lo stesso bisogno (una passeggiata, un pranzo). Quando il legame diventa stabile, le due persone entrano l'una nella rete dell'altra.
- **La terapia:** si vede solo il testo scritto dal medico, parola per parola. A richiesta c'è una sintesi semplice estratta dal foglio illustrativo pubblico AIFA, con ogni frase legata alla sua citazione.
- **L'assistente:** vocale e chat, a regole e in locale. Non dà consigli su farmaci o sintomi e rimanda sempre a medico, farmacista e 112.

## Avvio
```bash
npm install
npm run dev        # http://0.0.0.0:5190 — i telefoni sulla stessa rete aprono http://<ip>:5190
npm start          # build + preview sulla stessa porta
npm run android    # APK in dist-android/Giardino.apk, servito su /Giardino.apk
```
Lo stato condiviso (WebSocket `/rete`) è salvato in `data/stato.json`. Per azzerarlo: `curl -X POST http://localhost:5190/api/reset`.

## Regole rispettate
Il progetto è non commerciale e non mostra marchi né nomi commerciali di farmaci. È open source con licenza PolyForm Noncommercial e non fa diagnosi né stima del rischio. Affianca medico e farmacista, mai al loro posto, e in emergenza rimanda al 112. Non interviene sui farmaci e usa solo fonti ufficiali con dati sintetici.

Architettura e contratti: [docs/ARCHITETTURA.md](docs/ARCHITETTURA.md).
