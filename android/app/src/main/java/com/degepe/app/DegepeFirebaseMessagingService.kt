package com.degepe.app

import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.graphics.BitmapFactory
import android.net.Uri
import androidx.core.app.NotificationCompat
import androidx.core.content.ContextCompat
import com.google.firebase.messaging.FirebaseMessagingService
import com.google.firebase.messaging.RemoteMessage
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL

class DegepeFirebaseMessagingService : FirebaseMessagingService() {

    override fun onNewToken(token: String) {
        super.onNewToken(token)
        // Persist latest token for MainActivity WebView sync and also notify backend directly
        getSharedPreferences("degepe_push", Context.MODE_PRIVATE)
            .edit()
            .putString("fcm_token", token)
            .apply()

        sendTokenToBackend(token)
        MainActivity.pushTokenToActiveWebView(token)
    }

    override fun onMessageReceived(remoteMessage: RemoteMessage) {
        super.onMessageReceived(remoteMessage)
        val data = remoteMessage.data
        val title = remoteMessage.notification?.title ?: data["title"] ?: "Degepe"
        val body = remoteMessage.notification?.body ?: data["body"] ?: "You have a new update!"
        val targetUrl = data["url"] ?: data["click_action"] ?: "/"
        val mediaUrl = data["media_url"]
        val mediaType = data["media_type"]
        val extraUrl = data["extra_url"]
        val extraUrlLabel = data["extra_url_label"]
        val imageUrl = remoteMessage.notification?.imageUrl?.toString()
            ?: data["image"]
            ?: if (mediaType == "IMAGE") mediaUrl else null

        showNotification(title, body, targetUrl, imageUrl, mediaUrl, mediaType, extraUrl, extraUrlLabel)
    }

    private fun resolveFullUrl(raw: String?): String? {
        val trimmed = raw?.trim().orEmpty()
        if (trimmed.isEmpty()) return null
        return when {
            trimmed.startsWith("http://") || trimmed.startsWith("https://") -> trimmed
            trimmed.startsWith("/") -> "${BuildConfig.DEGEPE_BASE_URL.trimEnd('/')}$trimmed"
            else -> "${BuildConfig.DEGEPE_BASE_URL.trimEnd('/')}/$trimmed"
        }
    }

    private fun showNotification(
        title: String,
        body: String,
        targetUrl: String,
        imageUrl: String?,
        mediaUrl: String?,
        mediaType: String?,
        extraUrl: String?,
        extraUrlLabel: String?
    ) {
        val intent = Intent(this, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
            putExtra(MainActivity.EXTRA_OPEN_URL, targetUrl)
        }

        val reqCode = (System.currentTimeMillis() and 0x7fffffff).toInt()
        val pendingIntent = PendingIntent.getActivity(
            this,
            reqCode,
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val largeLogo = try {
            BitmapFactory.decodeResource(resources, R.drawable.degepe_splash_logo)
        } catch (_: Exception) {
            null
        }

        val builder = NotificationCompat.Builder(this, DegepeApplication.OFFERS_CHANNEL_ID)
            .setSmallIcon(R.drawable.ic_stat_degepe)
            .setColor(ContextCompat.getColor(this, R.color.degepe_brand))
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(NotificationCompat.BigTextStyle().bigText(body))
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setAutoCancel(true)
            .setContentIntent(pendingIntent)

        if (largeLogo != null) {
            builder.setLargeIcon(largeLogo)
        }

        // Optional action button for extra URL or attached PDF (opens directly in browser/viewer)
        val secondaryRaw = when {
            !extraUrl.isNullOrBlank() -> extraUrl
            mediaType == "PDF" && !mediaUrl.isNullOrBlank() -> mediaUrl
            else -> null
        }
        val secondaryFullUrl = resolveFullUrl(secondaryRaw)
        if (!secondaryFullUrl.isNullOrBlank()) {
            val viewIntent = Intent(Intent.ACTION_VIEW, Uri.parse(secondaryFullUrl)).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            val viewPending = PendingIntent.getActivity(
                this,
                reqCode + 1,
                viewIntent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            val actionLabel = when {
                !extraUrlLabel.isNullOrBlank() -> extraUrlLabel
                mediaType == "PDF" && extraUrl.isNullOrBlank() -> "Open PDF"
                else -> "Open Link"
            }
            builder.addAction(0, actionLabel, viewPending)
        }

        // Load optional banner image for rich notification preview
        val resolvedImage = resolveFullUrl(imageUrl)
        if (!resolvedImage.isNullOrBlank() && resolvedImage.startsWith("https://")) {
            try {
                val conn = URL(resolvedImage).openConnection() as HttpURLConnection
                conn.connectTimeout = 4000
                conn.readTimeout = 4000
                conn.doInput = true
                conn.connect()
                conn.inputStream.use { stream ->
                    val bitmap = BitmapFactory.decodeStream(stream)
                    if (bitmap != null) {
                        builder.setStyle(
                            NotificationCompat.BigPictureStyle()
                                .bigPicture(bitmap)
                                .setSummaryText(body)
                        )
                    }
                }
            } catch (_: Exception) {
                // Fall back to text notification if image fails to load
            }
        }

        val manager = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        manager.notify(reqCode, builder.build())
    }

    private fun sendTokenToBackend(token: String) {
        Thread {
            try {
                val endpoint = URL("${BuildConfig.DEGEPE_BASE_URL}/api/v1/push/subscribe")
                val conn = (endpoint.openConnection() as HttpURLConnection).apply {
                    requestMethod = "POST"
                    connectTimeout = 5000
                    readTimeout = 5000
                    doOutput = true
                    setRequestProperty("Content-Type", "application/json")
                }
                val payload = JSONObject().apply {
                    put("channel", "FCM_ANDROID")
                    put("fcmToken", token)
                    put("platform", "android-app")
                    put("deviceLabel", android.os.Build.MODEL ?: "Android App")
                }
                conn.outputStream.use { os ->
                    os.write(payload.toString().toByteArray(Charsets.UTF_8))
                }
                conn.responseCode
                conn.disconnect()
            } catch (_: Exception) {
                // MainActivity WebView bridge will retry when opened
            }
        }.start()
    }
}
