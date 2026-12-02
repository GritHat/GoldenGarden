package app.giardino

import android.Manifest
import android.app.AlarmManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.media.AudioAttributes
import android.media.RingtoneManager
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import org.json.JSONObject
import java.util.Calendar

/** Indirizzo del computer della demo, ricordato tra un avvio e l'altro. */
object Impostazioni {
    private fun sp(c: Context) = c.getSharedPreferences("giardino", Context.MODE_PRIVATE)
    fun server(c: Context): String = sp(c).getString("server", "") ?: ""
    fun salvaServer(c: Context, s: String) = sp(c).edit().putString("server", s).apply()

    /** "192.168.1.5", "192.168.1.5:5190", "http://192.168.1.5:5190/…" → "http://192.168.1.5:5190" (null se non valido) */
    fun normalizza(input: String): String? {
        var s = input.trim().trimEnd('/')
        if (s.isEmpty()) return null
        if (!s.contains("://")) s = "https://$s" // il server parte in https: serve al microfono della WebView
        val u = runCatching { android.net.Uri.parse(s) }.getOrNull() ?: return null
        val host = u.host?.takeIf { it.isNotBlank() } ?: return null
        if (u.scheme != "http" && u.scheme != "https") return null
        val porta = if (u.port != -1) u.port else 5190
        return "${u.scheme}://$host:$porta"
    }
}

/** Notifiche: canale normale e canale "chiamata in arrivo" (suoneria, full-screen). */
object Notifiche {
    const val CANALE = "promemoria"
    const val CANALE_CHIAMATA = "chiamate"

    fun canali(c: Context) {
        val nm = c.getSystemService(NotificationManager::class.java)
        nm.createNotificationChannel(NotificationChannel(CANALE, "Promemoria e messaggi", NotificationManager.IMPORTANCE_HIGH))
        nm.createNotificationChannel(NotificationChannel(CANALE_CHIAMATA, "Chiamate programmate", NotificationManager.IMPORTANCE_HIGH).apply {
            description = "Le chiamate della tua rete, come una telefonata in arrivo"
            enableVibration(true)
            vibrationPattern = longArrayOf(0, 800, 600, 800, 600, 800)
            setSound(RingtoneManager.getDefaultUri(RingtoneManager.TYPE_RINGTONE),
                AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_NOTIFICATION_RINGTONE).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build())
            lockscreenVisibility = NotificationCompat.VISIBILITY_PUBLIC
        })
    }

    fun permesso(c: Context) = Build.VERSION.SDK_INT < 33 ||
        c.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED

    /** Intent che apre l'app su una schermata (giardinoDaNativo('apri', {schermata, id})). */
    fun apri(c: Context, schermata: String, id: String?, req: Int): PendingIntent {
        val i = Intent(c, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP
            putExtra("schermata", schermata); if (id != null) putExtra("id", id)
            putExtra("notifica", req)
        }
        return PendingIntent.getActivity(c, req, i, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
    }

    fun semplice(c: Context, titolo: String, testo: String) {
        canali(c)
        if (!permesso(c)) return
        val req = (System.currentTimeMillis() % 100000).toInt()
        val n = NotificationCompat.Builder(c, CANALE)
            .setSmallIcon(R.drawable.ic_notify).setColor(0xFFFFD36E.toInt())
            .setContentTitle(titolo).setContentText(testo)
            .setStyle(NotificationCompat.BigTextStyle().bigText(testo))
            .setPriority(NotificationCompat.PRIORITY_HIGH).setAutoCancel(true)
            .setContentIntent(apri(c, "rete", null, req)).build()
        runCatching { NotificationManagerCompat.from(c).notify(req, n) }
    }

    /** Stile chiamata in arrivo: full-screen intent sulla schermata della chiamata. */
    fun chiamata(c: Context, id: String, titolo: String, testo: String) {
        canali(c)
        if (!permesso(c)) return
        val nid = id.hashCode()
        val apri = apri(c, "rete", id, nid)
        val chiudi = PendingIntent.getBroadcast(c, nid, Intent(c, AllarmeReceiver::class.java).setAction(AllarmeReceiver.CHIUDI).putExtra("nid", nid),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
        val n = NotificationCompat.Builder(c, CANALE_CHIAMATA)
            .setSmallIcon(R.drawable.ic_notify).setColor(0xFFFFD36E.toInt())
            .setContentTitle(titolo.ifBlank { "Leo ti chiama" })
            .setContentText(testo.ifBlank { "Tocca per rispondere" })
            .setCategory(NotificationCompat.CATEGORY_CALL)
            .setPriority(NotificationCompat.PRIORITY_MAX)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setOngoing(true).setAutoCancel(true)
            .setTimeoutAfter(60_000)
            .setContentIntent(apri)
            .setFullScreenIntent(apri, true)
            .addAction(0, "Rispondi", apri)
            .addAction(0, "Più tardi", chiudi)
            .build()
        runCatching { NotificationManagerCompat.from(c).notify(nid, n) }
    }
}

/** Allarmi ricorrenti persistiti in SharedPreferences e ripianificati ogni giorno e all'avvio del telefono. */
object Allarmi {
    private fun sp(c: Context) = c.getSharedPreferences("allarmi", Context.MODE_PRIVATE)

    fun programma(c: Context, json: String) {
        val o = JSONObject(json)
        val id = o.getString("id")
        sp(c).edit().putString(id, o.toString()).apply()
        pianifica(c, o)
    }

    fun annulla(c: Context, id: String) {
        sp(c).edit().remove(id).apply()
        c.getSystemService(AlarmManager::class.java).cancel(pending(c, id))
        NotificationManagerCompat.from(c).cancel(id.hashCode())
    }

    fun ripianificaTutti(c: Context) {
        sp(c).all.values.forEach { v -> runCatching { pianifica(c, JSONObject(v as String)) } }
    }

    fun leggi(c: Context, id: String): JSONObject? = sp(c).getString(id, null)?.let { runCatching { JSONObject(it) }.getOrNull() }

    private fun pending(c: Context, id: String) = PendingIntent.getBroadcast(c, id.hashCode(),
        Intent(c, AllarmeReceiver::class.java).setAction(AllarmeReceiver.SCATTA).putExtra("id", id),
        PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)

    /** Prossimo istante utile dopo "dopo": ora HH:MM, giorni 0=domenica…6=sabato (null = ogni giorno). */
    fun prossimo(ora: String, giorni: List<Int>?, dopo: Long = System.currentTimeMillis()): Long? {
        val (h, m) = ora.split(":").let { (it.getOrNull(0)?.toIntOrNull() ?: 9) to (it.getOrNull(1)?.toIntOrNull() ?: 0) }
        if (giorni != null && giorni.isEmpty()) return null
        val cal = Calendar.getInstance().apply { timeInMillis = dopo; set(Calendar.HOUR_OF_DAY, h); set(Calendar.MINUTE, m); set(Calendar.SECOND, 0); set(Calendar.MILLISECOND, 0) }
        repeat(8) {
            val g = cal.get(Calendar.DAY_OF_WEEK) - 1 // Calendar: 1=domenica → 0
            if (cal.timeInMillis > dopo + 1000 && (giorni == null || g in giorni)) return cal.timeInMillis
            cal.add(Calendar.DAY_OF_MONTH, 1)
        }
        return null
    }

    fun pianifica(c: Context, o: JSONObject) {
        val id = o.getString("id")
        val giorni = o.optJSONArray("giorni")?.let { a -> (0 until a.length()).map { a.getInt(it) } }
        val quando = prossimo(o.optString("ora", "09:00"), giorni) ?: return
        val am = c.getSystemService(AlarmManager::class.java)
        val pi = pending(c, id)
        val esatto = Build.VERSION.SDK_INT < 31 || am.canScheduleExactAlarms()
        if (esatto) am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, quando, pi)
        else am.setWindow(AlarmManager.RTC_WAKEUP, quando, 60_000, pi)
    }
}

class AllarmeReceiver : BroadcastReceiver() {
    companion object { const val SCATTA = "app.giardino.SCATTA"; const val CHIUDI = "app.giardino.CHIUDI" }

    override fun onReceive(c: Context, i: Intent) {
        when (i.action) {
            CHIUDI -> NotificationManagerCompat.from(c).cancel(i.getIntExtra("nid", 0))
            SCATTA -> {
                val id = i.getStringExtra("id") ?: return
                val o = Allarmi.leggi(c, id) ?: return
                Notifiche.chiamata(c, id, o.optString("titolo"), o.optString("testo"))
                Allarmi.pianifica(c, o) // la prossima volta (domani o il prossimo giorno scelto)
            }
        }
    }
}

class AvvioReceiver : BroadcastReceiver() {
    override fun onReceive(c: Context, i: Intent) = Allarmi.ripianificaTutti(c)
}
