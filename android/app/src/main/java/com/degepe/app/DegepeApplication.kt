package com.degepe.app

import android.app.Application
import android.app.NotificationChannel
import android.app.NotificationManager
import android.os.Build

class DegepeApplication : Application() {
    companion object {
        const val OFFERS_CHANNEL_ID = "degepe_offers"
        const val OFFERS_CHANNEL_NAME = "Offers & Updates"
    }

    override fun onCreate() {
        super.onCreate()
        createNotificationChannels()
    }

    private fun createNotificationChannels() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val manager = getSystemService(NotificationManager::class.java) ?: return
            val channel = NotificationChannel(
                OFFERS_CHANNEL_ID,
                OFFERS_CHANNEL_NAME,
                NotificationManager.IMPORTANCE_HIGH
            ).apply {
                description = "Exclusive offers, battle alerts, and platform updates from Degepe."
                enableVibration(true)
            }
            manager.createNotificationChannel(channel)
        }
    }
}
