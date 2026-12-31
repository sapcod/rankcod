package com.degepe.app

import android.Manifest
import android.animation.AnimatorSet
import android.animation.ObjectAnimator
import android.animation.ValueAnimator
import android.annotation.SuppressLint
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Outline
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.view.View
import android.view.ViewOutlineProvider
import android.view.animation.AccelerateDecelerateInterpolator
import android.view.animation.OvershootInterpolator
import android.webkit.CookieManager
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.ProgressBar
import android.widget.TextView
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import androidx.swiperefreshlayout.widget.SwipeRefreshLayout
import com.google.firebase.messaging.FirebaseMessaging
import org.json.JSONObject
import java.lang.ref.WeakReference

class MainActivity : AppCompatActivity() {

    companion object {
        const val EXTRA_OPEN_URL = "degepe_open_url"
        private var activeWebViewRef: WeakReference<WebView>? = null

        fun pushTokenToActiveWebView(token: String) {
            val webView = activeWebViewRef?.get() ?: return
            val model = Build.MODEL ?: "Android App"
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
    private lateinit var swipeRefresh: SwipeRefreshLayout
    private lateinit var topProgress: ProgressBar
    private lateinit var splashOverlay: FrameLayout
    private lateinit var splashLogo: ImageView
    private lateinit var splashRingOuter: View
    private lateinit var splashRingInner: View
    private lateinit var splashTagline: TextView
    private lateinit var splashLoader: ProgressBar

    private val mainHandler = Handler(Looper.getMainLooper())
    private var cachedFcmToken: String? = null
    private var splashDismissed = false
    private var minSplashElapsed = false
    private var pageLoaded = false
    private var ringAnimators: MutableList<ValueAnimator> = mutableListOf()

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
        setContentView(R.layout.activity_main)

        webView = findViewById(R.id.degepe_webview)
        swipeRefresh = findViewById(R.id.swipe_refresh)
        topProgress = findViewById(R.id.top_progress)
        splashOverlay = findViewById(R.id.splash_overlay)
        splashLogo = findViewById(R.id.splash_logo)
        splashRingOuter = findViewById(R.id.splash_ring_outer)
        splashRingInner = findViewById(R.id.splash_ring_inner)
        splashTagline = findViewById(R.id.splash_tagline)
        splashLoader = findViewById(R.id.splash_loader)

        activeWebViewRef = WeakReference(webView)

        // Round the splash logo cleanly into a sleek app-icon squircle
        splashLogo.outlineProvider = object : ViewOutlineProvider() {
            override fun getOutline(view: View, outline: Outline) {
                val radius = view.width * 0.24f
                outline.setRoundRect(0, 0, view.width, view.height, radius)
            }
        }
        splashLogo.clipToOutline = true

        // Start unique multi-stage logo animation immediately
        startSplashAnimation()

        // Configure Pull-to-Refresh (only triggers when scrolled to very top)
        swipeRefresh.setColorSchemeColors(
            ContextCompat.getColor(this, R.color.degepe_brand),
            ContextCompat.getColor(this, R.color.degepe_brand_accent)
        )
        swipeRefresh.setOnRefreshListener {
            webView.reload()
        }
        swipeRefresh.setOnChildScrollUpCallback { _, _ -> webView.scrollY > 0 }

        // Enable cookies for seamless panel sessions
        CookieManager.getInstance().setAcceptCookie(true)
        CookieManager.getInstance().setAcceptThirdPartyCookies(webView, true)

        // Hardware acceleration & fast caching settings
        webView.setLayerType(View.LAYER_TYPE_HARDWARE, null)
        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            databaseEnabled = true
            cacheMode = WebSettings.LOAD_DEFAULT
            useWideViewPort = true
            loadWithOverviewMode = true
            textZoom = 100
            loadsImagesAutomatically = true
            mediaPlaybackRequiresUserGesture = false
            mixedContentMode = WebSettings.MIXED_CONTENT_NEVER_ALLOW
            userAgentString = "$userAgentString DegepeAndroidApp/${BuildConfig.VERSION_NAME}"
        }

        webView.webChromeClient = object : WebChromeClient() {
            override fun onProgressChanged(view: WebView?, newProgress: Int) {
                if (newProgress in 1..99) {
                    topProgress.visibility = View.VISIBLE
                    topProgress.progress = newProgress
                } else {
                    topProgress.visibility = View.GONE
                    swipeRefresh.isRefreshing = false
                }
            }
        }

        webView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(
                view: WebView?,
                request: WebResourceRequest?
            ): Boolean {
                val uri = request?.url ?: return false
                // Keep all degepe.com pages & panels inside WebView; open external links in system browser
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
                swipeRefresh.isRefreshing = false
                topProgress.visibility = View.GONE
                view?.evaluateJavascript(
                    "window.__DEGEPE_APP_BUILD__ = ${BuildConfig.DEGEPE_APP_BUILD}; window.__DEGEPE_ANDROID_APP__ = true;",
                    null
                )
                cachedFcmToken?.let { pushTokenToActiveWebView(it) }
                pageLoaded = true
                maybeDismissSplash()
            }
        }

        val initialUrl = resolveTargetUrl(intent?.getStringExtra(EXTRA_OPEN_URL))
        webView.loadUrl(initialUrl)

        requestNotificationPermissionAndSyncToken()
    }

    private fun startSplashAnimation() {
        // Stage 1: Logo pop-in with spring overshoot & subtle tilt straighten
        splashLogo.scaleX = 0.55f
        splashLogo.scaleY = 0.55f
        splashLogo.rotation = -8f
        splashLogo.alpha = 0f

        val logoSet = AnimatorSet().apply {
            playTogether(
                ObjectAnimator.ofFloat(splashLogo, View.SCALE_X, 0.55f, 1.0f),
                ObjectAnimator.ofFloat(splashLogo, View.SCALE_Y, 0.55f, 1.0f),
                ObjectAnimator.ofFloat(splashLogo, View.ROTATION, -8f, 0f),
                ObjectAnimator.ofFloat(splashLogo, View.ALPHA, 0f, 1f)
            )
            duration = 680L
            interpolator = OvershootInterpolator(1.35f)
        }
        logoSet.start()

        // Stage 2: Concentric expanding pulse rings
        startPulseRing(splashRingInner, 0L, 1.0f, 1.65f, 1300L)
        startPulseRing(splashRingOuter, 320L, 0.9f, 1.85f, 1500L)

        // Stage 3: Tagline & subtle shimmer bar glide up
        splashTagline.translationY = 24f
        splashTagline.animate()
            .alpha(1f)
            .translationY(0f)
            .setStartDelay(320L)
            .setDuration(520L)
            .setInterpolator(AccelerateDecelerateInterpolator())
            .start()

        splashLoader.animate()
            .alpha(0.9f)
            .setStartDelay(480L)
            .setDuration(400L)
            .start()

        // Guarantee animation plays cleanly (~1.1s) and never hangs forever (>2.6s)
        mainHandler.postDelayed({
            minSplashElapsed = true
            maybeDismissSplash()
        }, 1150L)

        mainHandler.postDelayed({
            dismissSplashNow()
        }, 2600L)
    }

    private fun startPulseRing(
        ring: View,
        delayMs: Long,
        startScale: Float,
        endScale: Float,
        durationMs: Long
    ) {
        val anim = ValueAnimator.ofFloat(0f, 1f).apply {
            startDelay = delayMs
            duration = durationMs
            repeatCount = ValueAnimator.INFINITE
            interpolator = AccelerateDecelerateInterpolator()
            addUpdateListener { va ->
                val f = va.animatedValue as Float
                val s = startScale + (endScale - startScale) * f
                ring.scaleX = s
                ring.scaleY = s
                ring.alpha = (1f - f) * 0.7f
            }
        }
        ringAnimators.add(anim)
        anim.start()
    }

    private fun maybeDismissSplash() {
        if (minSplashElapsed && pageLoaded) {
            dismissSplashNow()
        }
    }

    private fun dismissSplashNow() {
        if (splashDismissed) return
        splashDismissed = true
        ringAnimators.forEach { it.cancel() }
        ringAnimators.clear()

        // Cinematic zoom-out reveal
        splashLogo.animate()
            .scaleX(1.18f)
            .scaleY(1.18f)
            .alpha(0f)
            .setDuration(360L)
            .setInterpolator(AccelerateDecelerateInterpolator())
            .start()

        splashOverlay.animate()
            .alpha(0f)
            .setDuration(420L)
            .setInterpolator(AccelerateDecelerateInterpolator())
            .withEndAction {
                splashOverlay.visibility = View.GONE
            }
            .start()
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
        mainHandler.removeCallbacksAndMessages(null)
        ringAnimators.forEach { it.cancel() }
        ringAnimators.clear()
        if (activeWebViewRef?.get() === webView) {
            activeWebViewRef = null
        }
        webView.destroy()
        super.onDestroy()
    }
}
