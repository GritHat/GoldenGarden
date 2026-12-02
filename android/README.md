# Giardino — app Android

Guscio nativo (Kotlin, WebView) che apre l'app servita dal computer della demo su `http://<ip>:5190/`.
Aggiunge il ponte `window.GiardinoNativo` (vedi `src/core/nativo.ts`): notifiche, allarmi ricorrenti con
chiamata a tutto schermo («Leo ti chiama»), riconoscimento vocale e voce in italiano, composizione del numero.

## Compilare
```
npm run android
```
Produce `dist-android/Giardino.apk` (build debug firmata con la chiave debug: WebView ispezionabile da `chrome://inspect`).
Strumenti come in FarmaScudo: SDK in `~/Android/Sdk` (o `ANDROID_HOME`), JDK in `~/.local/share/fs-tools/jdk21`
(o `JAVA_HOME`), Gradle in `~/.local/share/fs-tools/gradle-*`. La prima build scarica le dipendenze (serve internet).

## Installare
- Dal telefono, nella stessa Wi-Fi del computer: apri `http://<ip>:5190/Giardino.apk` e installa
  (consenti «origini sconosciute» al browser quando richiesto).
- Oppure con il cavo: `adb install -r dist-android/Giardino.apk`.

## Collegare
- Al primo avvio scrivi l'indirizzo del computer (`192.168.1.20:5190`) e tocca **Collega**.
  L'indirizzo viene ricordato.
- Funzionano anche i link `giardino://connetti?server=IP:PORTA` e `http://<ip>:5190/?…` (scegli «Apri con Giardino»).
- Se il computer non risponde, l'app torna alla schermata dell'indirizzo.

Permessi chiesti: notifiche (Android 13+), microfono (voce e chiamate WebRTC).
Le chiamate programmate sono salvate sul telefono e ripianificate dopo il riavvio.
