package app.giardino

import android.Manifest
import android.annotation.SuppressLint
import android.content.Intent
import android.content.pm.ApplicationInfo
import android.content.pm.PackageManager
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.speech.RecognitionListener
import android.speech.RecognizerIntent
import android.speech.SpeechRecognizer
import android.speech.tts.TextToSpeech
import android.text.InputType
import android.util.TypedValue
import android.view.Gravity
import android.view.KeyEvent
import android.view.View
import android.view.inputmethod.EditorInfo
import android.webkit.*
import android.widget.Button
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import androidx.activity.ComponentActivity
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.webkit.WebViewAssetLoader
import org.json.JSONObject
import java.util.Locale

/**
 * Guscio nativo di Giardino: apre in una WebView l'app servita dal computer della demo (http://<server>:5190/)
 * e aggiunge ciò che il browser non sa fare bene: allarmi con chiamata a tutto schermo, notifiche, voce, telefono.
 * Ponte JS: window.GiardinoNativo (vedi src/core/nativo.ts); eventi verso la pagina con window.giardinoDaNativo(tipo, json).
 */
class MainActivity : ComponentActivity() {
    private lateinit var web: WebView
    private var riprovatoHttp = false
    private var tts: TextToSpeech? = null
    private var ttsPronta = false
    private var daDire: String? = null
    private var riconoscitore: SpeechRecognizer? = null
    private var paginaPronta = false
    private val inAttesa = mutableListOf<Pair<String, String>>() // eventi da consegnare quando la pagina è pronta
    private val main = Handler(Looper.getMainLooper())

    // Permessi: richieste in coda, una alla volta; ogni azione riparte dopo la risposta dell'utente
    private val coda = ArrayDeque<Pair<List<String>, (Boolean) -> Unit>>()
    private var richiestaInCorso = false
    private val dettatura = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { r ->
        val testo = r.data?.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS)?.firstOrNull()
        if (r.resultCode == RESULT_OK && !testo.isNullOrBlank()) evento("voce", JSONObject().put("testo", testo).toString())
        else evento("voce-errore", "{}")
    }

    private val chiediPermessi = registerForActivityResult(ActivityResultContracts.RequestMultiplePermissions()) { r ->
        richiestaInCorso = false
        coda.removeFirstOrNull()?.second?.invoke(r.isNotEmpty() && r.values.all { it })
        prossimaRichiesta()
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        // Android 15 disegna l'app sotto le barre di sistema (edge-to-edge): lasciamo spazio a barra di stato,
        // barra dei gesti, notch e tastiera, così la barra in basso della web app resta sempre visibile e intera.
        findViewById<android.view.View>(android.R.id.content).setOnApplyWindowInsetsListener { v, insets ->
            if (Build.VERSION.SDK_INT >= 30) {
                val b = insets.getInsets(android.view.WindowInsets.Type.systemBars() or android.view.WindowInsets.Type.displayCutout() or android.view.WindowInsets.Type.ime())
                v.setPadding(b.left, b.top, b.right, b.bottom)
            }
            insets
        }
        Notifiche.canali(this)
        if (applicationInfo.flags and ApplicationInfo.FLAG_DEBUGGABLE != 0) WebView.setWebContentsDebuggingEnabled(true)
        if (Build.VERSION.SDK_INT >= 27) { setShowWhenLocked(true); setTurnScreenOn(true) }

        web = WebView(this)
        web.setBackgroundColor(0xFF0B1020.toInt())
        web.settings.apply {
            javaScriptEnabled = true; domStorageEnabled = true; databaseEnabled = true
            mediaPlaybackRequiresUserGesture = false
            allowFileAccess = false; textZoom = 100
            setSupportZoom(false); builtInZoomControls = false; displayZoomControls = false
            setSupportMultipleWindows(false)
        }
        // Pagine interne (eventuali) da assets/, come in FarmaScudo
        val assets = WebViewAssetLoader.Builder().addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this)).build()
        web.webViewClient = object : WebViewClient() {
            // Server HTTPS della demo con certificato autofirmato: accettato solo per indirizzi di rete locale
            override fun onReceivedSslError(v: WebView?, h: SslErrorHandler?, e: android.net.http.SslError?) {
                val host = runCatching { Uri.parse(e?.url).host }.getOrNull() ?: ""
                if (Regex("^(10\\.|192\\.168\\.|172\\.(1[6-9]|2\\d|3[01])\\.|127\\.|localhost)").containsMatchIn(host)) h?.proceed() else h?.cancel()
            }
            override fun shouldInterceptRequest(v: WebView, req: WebResourceRequest) = assets.shouldInterceptRequest(req.url)
            override fun shouldOverrideUrlLoading(v: WebView, req: WebResourceRequest): Boolean {
                val u = req.url
                if (u.scheme == "giardino") { collegaDa(u.toString()); return true }
                if (u.scheme == "tel") { componi(u.schemeSpecificPart); return true }
                if (u.scheme == "http" || u.scheme == "https") return false
                runCatching { startActivity(Intent(Intent.ACTION_VIEW, u)) }
                return true
            }
            override fun onPageStarted(v: WebView, url: String?, f: android.graphics.Bitmap?) { paginaPronta = false }
            override fun onPageFinished(v: WebView, url: String?) {
                paginaPronta = true
                main.postDelayed({ consegna() }, 1200) // lascia a React il tempo di registrare suNativo()
            }
            override fun onReceivedError(v: WebView, req: WebResourceRequest, err: WebResourceError) {
                // server avviato in http (npm run dev:http): riprova una volta senza https
                val u = req.url.toString()
                if (req.isForMainFrame && u.startsWith("https://") && !riprovatoHttp) {
                    riprovatoHttp = true
                    val http = u.replaceFirst("https://", "http://")
                    Impostazioni.salvaServer(this@MainActivity, Impostazioni.normalizza(http.substringBefore('?').trimEnd('/')) ?: return)
                    v.loadUrl(http); return
                }
                if (req.isForMainFrame) mostraIndirizzo("Non riesco a raggiungere ${Impostazioni.server(this@MainActivity)}.\nControlla che telefono e computer siano nella stessa rete Wi-Fi.")
            }
        }
        web.webChromeClient = object : WebChromeClient() {
            override fun onPermissionRequest(req: PermissionRequest) {
                runOnUiThread {
                    val android = req.resources.flatMap {
                        when (it) {
                            PermissionRequest.RESOURCE_AUDIO_CAPTURE -> listOf(Manifest.permission.RECORD_AUDIO)
                            PermissionRequest.RESOURCE_VIDEO_CAPTURE -> listOf(Manifest.permission.CAMERA)
                            else -> emptyList()
                        }
                    }
                    if (android.isEmpty()) { req.deny(); return@runOnUiThread }
                    conPermessi(android) { ok -> if (ok) req.grant(req.resources) else req.deny() }
                }
            }
        }
        web.addJavascriptInterface(Ponte(), "GiardinoNativo")

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (web.parent != null && web.canGoBack()) web.goBack() else finish()
            }
        })

        tts = TextToSpeech(this) { s ->
            ttsPronta = s == TextToSpeech.SUCCESS && (tts?.setLanguage(Locale.ITALY) ?: -1) >= 0
            if (ttsPronta) daDire?.let { daDire = null; diciOra(it) }
        }

        // Notifiche: chieste subito (Android 13+), servono per le chiamate programmate
        if (!Notifiche.permesso(this)) conPermessi(listOf(Manifest.permission.POST_NOTIFICATIONS)) {}

        val fresco = savedInstanceState == null && (intent.flags and Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) == 0
        if (!(fresco && gestisci(intent))) avvia()
    }

    override fun onNewIntent(intent: Intent) { super.onNewIntent(intent); setIntent(intent); gestisci(intent) }

    override fun onDestroy() {
        tts?.shutdown(); riconoscitore?.destroy()
        web.destroy()
        super.onDestroy()
    }

    // ---------- Collegamento al computer della demo ----------

    private fun avvia(percorso: String = "/") {
        val s = Impostazioni.server(this)
        if (s.isBlank()) mostraIndirizzo(null) else apriWeb(s + percorso)
    }

    private fun apriWeb(url: String) {
        if (web.parent == null) setContentView(web)
        // la grandezza del testo scelta nelle impostazioni del telefono diventa quella iniziale dell'app
        // (la WebView non ingrandisce da sola: textZoom = 100, così l'impaginazione resta corretta)
        val f = resources.configuration.fontScale
        val testo = when { f >= 1.4f -> "1.5"; f >= 1.25f -> "1.3"; f >= 1.1f -> "1.15"; else -> "1" }
        val sep = if (url.contains('?')) '&' else '?'
        web.loadUrl(if (url.contains("testo=")) url else "$url${sep}testo=$testo")
    }

    /** Testo da QR, deep link o campo: giardino://connetti?server=IP:PORTA, http://IP:5190/?…, IP[:PORTA]. */
    private fun collegaDa(testo: String): Boolean {
        val t = testo.trim()
        val u = runCatching { Uri.parse(t) }.getOrNull()
        if (u?.scheme == "giardino") {
            val s = Impostazioni.normalizza(u.getQueryParameter("server") ?: return false) ?: return false
            val io = u.getQueryParameter("io")?.takeIf { it.matches(Regex("[A-Za-z0-9-]{1,40}")) }
            Impostazioni.salvaServer(this, s); apriWeb(if (io != null) "$s/?io=$io" else "$s/"); return true
        }
        val s = Impostazioni.normalizza(t) ?: return false
        Impostazioni.salvaServer(this, s)
        // Se è un link completo (http://ip:5190/?…) mantiene percorso e parametri
        val completo = if (t.startsWith("http://") || t.startsWith("https://")) t else "$s/"
        apriWeb(completo)
        return true
    }

    /** Intent all'avvio o con l'app aperta: deep link, link http, tocco su una notifica. */
    private fun gestisci(i: Intent?): Boolean {
        if (i == null) return false
        if (i.action == Intent.ACTION_VIEW && i.data != null) return collegaDa(i.data.toString())
        val schermata = i.getStringExtra("schermata")?.takeIf { it.matches(Regex("[a-z-]{1,20}")) } ?: return false
        i.removeExtra("schermata")
        val dati = JSONObject().put("schermata", schermata)
        i.getStringExtra("id")?.let { dati.put("id", it); androidx.core.app.NotificationManagerCompat.from(this).cancel(it.hashCode()) }
        evento("apri", dati.toString())
        if (web.parent == null || web.url == null) avvia()
        return true
    }

    /** Schermata nativa semplice, a caratteri grandi, per scrivere l'indirizzo del computer. */
    private fun mostraIndirizzo(errore: String?) {
        val dp = { v: Int -> TypedValue.applyDimension(TypedValue.COMPLEX_UNIT_DIP, v.toFloat(), resources.displayMetrics).toInt() }
        val oro = 0xFFFFD36E.toInt(); val carta = 0xFFFBF5E9.toInt(); val notte = 0xFF0B1020.toInt()
        fun bordo(colore: Int, pieno: Boolean) = GradientDrawable().apply {
            cornerRadius = dp(18).toFloat(); if (pieno) setColor(colore) else { setColor(0x22FFFFFF); setStroke(dp(2), colore) }
        }
        val col = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL; setPadding(dp(24), dp(40), dp(24), dp(32)) }
        col.addView(TextView(this).apply {
            text = "GoldenGarden"; setTextColor(oro); setTextSize(TypedValue.COMPLEX_UNIT_SP, 40f)
            typeface = Typeface.create(Typeface.SERIF, Typeface.BOLD)
        })
        col.addView(TextView(this).apply {
            text = "Scrivi l'indirizzo del computer che mostra Giardino.\nLo trovi sullo schermo, ad esempio 192.168.1.20:5190"
            setTextColor(carta); setTextSize(TypedValue.COMPLEX_UNIT_SP, 22f); setPadding(0, dp(16), 0, dp(20))
        })
        if (errore != null) col.addView(TextView(this).apply {
            text = errore; setTextColor(0xFFFFB4A8.toInt()); setTextSize(TypedValue.COMPLEX_UNIT_SP, 20f); setPadding(0, 0, 0, dp(16))
        })
        val campo = EditText(this).apply {
            setText(Impostazioni.server(this@MainActivity).removePrefix("http://"))
            hint = "192.168.1.20:5190"; setHintTextColor(0x99FBF5E9.toInt())
            setTextColor(carta); setTextSize(TypedValue.COMPLEX_UNIT_SP, 28f)
            inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_VARIATION_URI
            imeOptions = EditorInfo.IME_ACTION_GO; isSingleLine = true
            background = bordo(oro, false); setPadding(dp(18), dp(16), dp(18), dp(16))
            contentDescription = "Indirizzo del computer"
            minimumHeight = dp(64)
        }
        col.addView(campo)
        val messaggio = TextView(this).apply { setTextColor(0xFFFFB4A8.toInt()); setTextSize(TypedValue.COMPLEX_UNIT_SP, 20f); visibility = View.GONE }
        val collega = {
            if (!collegaDa(campo.text.toString())) { messaggio.text = "Indirizzo non valido. Esempio: 192.168.1.20:5190"; messaggio.visibility = View.VISIBLE }
        }
        campo.setOnEditorActionListener { _, a, e -> if (a == EditorInfo.IME_ACTION_GO || e?.keyCode == KeyEvent.KEYCODE_ENTER) { collega(); true } else false }
        fun bottone(testo: String, pieno: Boolean, azione: () -> Unit) = Button(this).apply {
            text = testo; isAllCaps = false; setTextSize(TypedValue.COMPLEX_UNIT_SP, 24f)
            setTextColor(if (pieno) notte else oro); background = bordo(oro, pieno)
            minimumHeight = dp(72); stateListAnimator = null
            setOnClickListener { azione() }
            layoutParams = LinearLayout.LayoutParams(LinearLayout.LayoutParams.MATCH_PARENT, LinearLayout.LayoutParams.WRAP_CONTENT).apply { topMargin = dp(16) }
        }
        col.addView(messaggio)
        col.addView(bottone("Collega", true, collega))
        val scroll = ScrollView(this).apply { setBackgroundColor(notte); isFillViewport = true; addView(col) }
        if (web.parent != null) (web.parent as? android.view.ViewGroup)?.removeView(web)
        setContentView(scroll)
        col.gravity = Gravity.TOP
    }

    // ---------- Eventi verso la pagina ----------

    private fun evento(tipo: String, json: String) {
        inAttesa += tipo to json
        if (paginaPronta) main.postDelayed({ consegna() }, 50)
    }

    private fun consegna() {
        if (!paginaPronta || inAttesa.isEmpty()) return
        val lista = inAttesa.toList(); inAttesa.clear()
        lista.forEach { (t, j) ->
            web.evaluateJavascript("window.giardinoDaNativo && window.giardinoDaNativo(${JSONObject.quote(t)}, ${JSONObject.quote(j)})", null)
        }
    }

    // ---------- Permessi ----------

    private fun mancanti(perm: List<String>) = perm
        .filter { it != Manifest.permission.POST_NOTIFICATIONS || Build.VERSION.SDK_INT >= 33 }
        .filter { checkSelfPermission(it) != PackageManager.PERMISSION_GRANTED }

    private fun conPermessi(perm: List<String>, poi: (Boolean) -> Unit) {
        coda.addLast(perm to poi); prossimaRichiesta()
    }

    private fun prossimaRichiesta() {
        while (!richiestaInCorso && coda.isNotEmpty()) {
            val m = mancanti(coda.first().first)
            if (m.isEmpty()) { coda.removeFirst().second(true); continue }
            richiestaInCorso = true
            chiediPermessi.launch(m.toTypedArray())
        }
    }

    // ---------- Voce ----------

    private fun diciOra(testo: String) {
        tts?.speak(testo, TextToSpeech.QUEUE_FLUSH, null, "giardino")
    }

    private fun ascoltaOra() {
        val dialogo = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
            putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
            putExtra(RecognizerIntent.EXTRA_LANGUAGE, "it-IT")
            putExtra(RecognizerIntent.EXTRA_PROMPT, "Parla pure, ti ascolto")
            putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1)
        }
        if (runCatching { dettatura.launch(dialogo) }.isSuccess) return
        if (!SpeechRecognizer.isRecognitionAvailable(this)) { evento("voce-errore", "{}"); return }
        riconoscitore?.destroy()
        val r = SpeechRecognizer.createSpeechRecognizer(this); riconoscitore = r
        r.setRecognitionListener(object : RecognitionListener {
            override fun onResults(b: Bundle?) {
                val testo = b?.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION)?.firstOrNull()
                if (testo.isNullOrBlank()) evento("voce-errore", "{}")
                else evento("voce", JSONObject().put("testo", testo).toString())
            }
            override fun onError(e: Int) { if (e != SpeechRecognizer.ERROR_CLIENT && e != SpeechRecognizer.ERROR_RECOGNIZER_BUSY) evento("voce-errore", "{}") }
            override fun onReadyForSpeech(p: Bundle?) {}
            override fun onBeginningOfSpeech() {}
            override fun onRmsChanged(v: Float) {}
            override fun onBufferReceived(b: ByteArray?) {}
            override fun onEndOfSpeech() {}
            override fun onPartialResults(b: Bundle?) {}
            override fun onEvent(t: Int, b: Bundle?) {}
        })
        r.startListening(Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).apply {
            putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
            putExtra(RecognizerIntent.EXTRA_LANGUAGE, "it-IT")
            putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, "it-IT")
            putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1)
            putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, packageName)
            putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS, 2500L)
            putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_MINIMUM_LENGTH_MILLIS, 4000L)
        })
    }

    private fun componi(numero: String) {
        val n = numero.filter { it.isDigit() || it == '+' || it == '*' || it == '#' }
        runCatching { startActivity(Intent(Intent.ACTION_DIAL, Uri.parse("tel:" + Uri.encode(n)))) }
    }

    /** window.GiardinoNativo: i metodi arrivano su un thread del WebView, il lavoro va sul thread principale. */
    inner class Ponte {
        @JavascriptInterface fun notifica(titolo: String?, testo: String?) = runOnUiThread {
            conPermessi(listOf(Manifest.permission.POST_NOTIFICATIONS)) { Notifiche.semplice(this@MainActivity, titolo ?: "GoldenGarden", testo ?: "") }
        }

        @JavascriptInterface fun programma(json: String?) = runOnUiThread {
            runCatching { Allarmi.programma(this@MainActivity, json ?: return@runOnUiThread) }
            if (!Notifiche.permesso(this@MainActivity)) conPermessi(listOf(Manifest.permission.POST_NOTIFICATIONS)) {}
        }

        @JavascriptInterface fun annulla(id: String?) = runOnUiThread { if (id != null) Allarmi.annulla(this@MainActivity, id) }

        @JavascriptInterface fun ascolta() = runOnUiThread {
            tts?.stop()
            conPermessi(listOf(Manifest.permission.RECORD_AUDIO)) { ok -> if (ok) ascoltaOra() else evento("voce-errore", "{}") }
        }

        @JavascriptInterface fun parla(testo: String?) = runOnUiThread {
            val t = testo ?: return@runOnUiThread
            if (ttsPronta) diciOra(t) else daDire = t
        }

        /** Vivavoce nelle chiamate WebRTC: sceglie l'altoparlante del telefono o torna all'auricolare. */
        @JavascriptInterface fun vivavoce(attivo: Boolean) = runOnUiThread {
            val am = getSystemService(android.media.AudioManager::class.java) ?: return@runOnUiThread
            am.mode = android.media.AudioManager.MODE_IN_COMMUNICATION
            if (Build.VERSION.SDK_INT >= 31) {
                // acceso: altoparlante; spento: auricolare (come una normale telefonata)
                val tipo = if (attivo) android.media.AudioDeviceInfo.TYPE_BUILTIN_SPEAKER else android.media.AudioDeviceInfo.TYPE_BUILTIN_EARPIECE
                val d = am.availableCommunicationDevices.firstOrNull { it.type == tipo }
                if (d != null) am.setCommunicationDevice(d) else am.clearCommunicationDevice()
            } else {
                @Suppress("DEPRECATION")
                am.isSpeakerphoneOn = attivo
            }
        }

        @JavascriptInterface fun chiama(numero: String?) = runOnUiThread { componi(numero ?: "") }

        @JavascriptInterface fun versione(): String =
            runCatching { packageManager.getPackageInfo(packageName, 0).versionName }.getOrNull() ?: "0"
    }
}
