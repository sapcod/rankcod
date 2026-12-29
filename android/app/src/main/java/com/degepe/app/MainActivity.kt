package com.degepe.app

import android.Manifest
import android.annotation.SuppressLint
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import android.webkit.CookieManager
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import com.google.firebase.messaging.FirebaseMessaging
import org.json.JSONObject
import java.lang.ref.WeakReference

class MainActivity : AppCompatActivity() {

    companion object {
        const val EXTRA_OPEN_URL = "degepe_open_url"
        private var activeWebViewRef: WeakReference<WebView>? = null

        fun pushTokenToActiveWebView(token: String) {
            val webView = activeWebViewRef?.get() ?: return
            val model = android.os.Build.MODEL ?: "Android App"
            val escapedToken = JSONObject.quote(token)
            val escapedModel = JSONObject.quote(model)
            val js = """
                (function() {
                  if (window.DegepePush && window.DegepePush.registerFcmToken) {
                    window.DegepePush.registerFcmToken($escapedToken, { deviceLabel: $escapedModel });
                  } else {
                    window.dispatchEvent(new CustomEvent('degepe-fcm-token', { detail: { token: $escapedToken, deviceLabel: $escapedModel } }));
                  }
                })();
            """.trimIndent()
            webView.post { webView.evaluateJavascript(js, null) }
        }
    }

    private lateinit var webView: WebView
    private var cachedFcmToken: String? = null

    private val notificationPermissionLauncher = registerForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { granted ->
        if (granted) {
            fetchAndSyncFcmToken()
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        webView = WebView(this)
        activeWebViewRef = WeakReference(webView)
        setContentView(webView)

        CookieManager.getInstance().setAcceptCookie(true)
        CookieManager.getInstance().setAcceptThirdPartyCookies(webView, true)

        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true
            mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
            userAgentString = "$userAgentString DegepeAndroidApp/${BuildConfig.VERSION_NAME}"
        }

        webView.webChromeClient = WebChromeClient()
        webView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(
                view: WebView?,
                request: WebResourceRequest?
            ): Boolean {
                val uri = request?.url ?: return false
                // Keep degepe.com inside WebView; allow external links to open in browser/apps
                return if (uri.host?.contains("degepe.com") == true) {
                    false
                } else {
                    try {
                        startActivity(Intent(Intent.ACTION_VIEW, uri))
                    } catch (_: Exception) {
                        // ignore missing handler
                    }
                    true
                }
            }

            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
                // Expose app build number for AppSyncAndUpdate banner
                view?.evaluateJavascript(
                    "window.__DEGEPE_APP_BUILD__ = ${BuildConfig.DEGEPE_APP_BUILD};",
                    null
                )
                cachedFcmToken?.let { pushTokenToActiveWebView(it) }
            }
        }

        val initialUrl = resolveTargetUrl(intent?.getStringExtra(EXTRA_OPEN_URL))
        webView.loadUrl(initialUrl)

        requestNotificationPermissionAndSyncToken()
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        val extraUrl = intent.getStringExtra(EXTRA_OPEN_URL)
        if (!extraUrl.isNullOrBlank()) {
            webView.loadUrl(resolveTargetUrl(extraUrl))
        }
    }

    private fun resolveTargetUrl(raw: String?): String {
        val base = BuildConfig.DEGEPE_BASE_URL.trimEnd('/')
        if (raw.isNullOrBlank()) return base
        return if (raw.startsWith("http://") || raw.startsWith("https://")) {
            raw
        } else if (raw.startsWith("/")) {
            "$base$raw"
        } else {
            "$base/$raw"
        }
    }

    private fun requestNotificationPermissionAndSyncToken() {
        cachedFcmToken = getSharedPreferences("degepe_push", MODE_PRIVATE)
            .getString("fcm_token", null)

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            val granted = ContextCompat.checkSelfPermission(
                this,
                Manifest.permission.POST_NOTIFICATIONS
            ) == PackageManager.PERMISSION_GRANTED
            if (!granted) {
                notificationPermissionLauncher.launch(Manifest.permission.POST_NOTIFICATIONS)
                return
            }
        }
        fetchAndSyncFcmToken()
    }

    private fun fetchAndSyncFcmToken() {
        FirebaseMessaging.getInstance().token.addOnSuccessListener { token ->
            cachedFcmToken = token
            getSharedPreferences("degepe_push", MODE_PRIVATE)
                .edit()
                .putString("fcm_token", token)
                .apply()
            pushTokenToActiveWebView(token)
        }
    }

    @Deprecated("Deprecated in Java")
    override fun onBackPressed() {
        if (this::webView.isInitialized && webView.canGoBack()) {
            webView.goBack()
        } else {
            @Suppress("DEPRECATION")
            super.onBackPressed()
        }
    }

    override fun onDestroy() {
        if (activeWebViewRef?.get() === webView) {
            activeWebViewRef = null
        }
        webView.destroy()
        super.onDestroy()
    }
}
