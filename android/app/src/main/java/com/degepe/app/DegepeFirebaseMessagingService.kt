package com.degepe.app

import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.graphics.BitmapFactory
import androidx.core.app.NotificationCompat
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
        val imageUrl = remoteMessage.notification?.imageUrl?.toString() ?: data["image"]

        showNotification(title, body, targetUrl, imageUrl)
    }

    private fun showNotification(
        title: String,
        body: String,
        targetUrl: String,
        imageUrl: String?
    ) {
        val intent = Intent(this, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP
            putExtra(MainActivity.EXTRA_OPEN_URL, targetUrl)
        }

        val pendingIntent = PendingIntent.getActivity(
            this,
            System.currentTimeMillis().toInt(),
            intent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val builder = NotificationCompat.Builder(this, DegepeApplication.OFFERS_CHANNEL_ID)
            .setSmallIcon(android.R.drawable.ic_dialog_info)
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(NotificationCompat.BigTextStyle().bigText(body))
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setAutoCancel(true)
            .setContentIntent(pendingIntent)

        // Load optional banner image for rich notification preview
        if (!imageUrl.isNullOrBlank() && imageUrl.startsWith("https://")) {
            try {
                val conn = URL(imageUrl).openConnection() as HttpURLConnection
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
        manager.notify((System.currentTimeMillis() and 0x7fffffff).toInt(), builder.build())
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
