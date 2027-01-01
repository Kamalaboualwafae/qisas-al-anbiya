package com.kamal.prophets;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.speech.tts.Voice;
import android.util.Log;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.util.Locale;
import java.util.Set;

public class MainActivity extends Activity {

    private static final String TAG = "Qisas";
    private WebView web;
    private TextToSpeech tts;
    private volatile boolean ttsReady = false;
    private volatile String ttsProblem = "";
    private final Handler ui = new Handler(Looper.getMainLooper());

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setLoadWithOverviewMode(false);
        s.setUseWideViewPort(false);
        s.setSupportZoom(false);
        web.setBackgroundColor(Color.parseColor("#0A1526"));
        web.setWebViewClient(new WebViewClient());
        web.setWebChromeClient(new WebChromeClient());
        web.addJavascriptInterface(new Bridge(), "Narrator");
        setContentView(web);
        web.loadUrl("file:///android_asset/index.html");
        initTts();
    }

    private void initTts() {
        tts = new TextToSpeech(this, new TextToSpeech.OnInitListener() {
            @Override
            public void onInit(int status) {
                if (status != TextToSpeech.SUCCESS) {
                    ttsProblem = "engine";
                    notifyState();
                    return;
                }
                int r;
                try {
                    r = tts.setLanguage(new Locale("ar"));
                } catch (Exception e) {
                    ttsProblem = "lang";
                    notifyState();
                    return;
                }
                if (r == TextToSpeech.LANG_MISSING_DATA || r == TextToSpeech.LANG_NOT_SUPPORTED) {
                    ttsProblem = "lang";
                    notifyState();
                    return;
                }
                try {
                    Set<Voice> vs = tts.getVoices();
                    Voice best = null;
                    if (vs != null) {
                        for (Voice v : vs) {
                            if (v == null || v.getLocale() == null) continue;
                            if (!"ar".equals(v.getLocale().getLanguage())) continue;
                            if (v.getFeatures() != null && v.getFeatures().contains("notInstalled")) continue;
                            if (best == null || v.getQuality() > best.getQuality()) best = v;
                        }
                    }
                    if (best != null) tts.setVoice(best);
                } catch (Exception e) {
                    Log.w(TAG, "voice pick: " + e);
                }
                try {
                    tts.setSpeechRate(0.95f);
                    tts.setPitch(1.0f);
                    tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                        @Override public void onStart(String id) { }
                        @Override public void onDone(String id) { cb("done", id); }
                        @Override public void onError(String id) { cb("fail", id); }
                        @Override public void onStop(String id, boolean interrupted) { }
                    });
                } catch (Exception e) {
                    ttsProblem = "engine";
                    notifyState();
                    return;
                }
                ttsReady = true;
                notifyState();
            }
        });
    }

    private void cb(String what, final String id) {
        if (id == null) return;
        final String safe = id.replace("'", "");
        ui.post(new Runnable() {
            @Override public void run() {
                if (web != null) web.evaluateJavascript("window.NarratorCb&&window.NarratorCb." + what + "('" + safe + "')", null);
            }
        });
    }

    private void notifyState() {
        final String js = "window.NarratorCb&&window.NarratorCb.state({ready:" + ttsReady
                + ",problem:\"" + ttsProblem + "\"})";
        ui.post(new Runnable() {
            @Override public void run() {
                if (web != null) web.evaluateJavascript(js, null);
            }
        });
    }

    private void keepScreen(final boolean on) {
        ui.post(new Runnable() {
            @Override public void run() {
                if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            }
        });
    }

    public class Bridge {
        @JavascriptInterface
        public String state() {
            return "{\"ready\":" + ttsReady + ",\"problem\":\"" + ttsProblem + "\"}";
        }

        @JavascriptInterface
        public void speak(final String id, final String text, final float rate) {
            if (text == null || text.length() == 0) { cb("fail", id); return; }
            ui.post(new Runnable() {
                @Override public void run() {
                    if (tts == null || !ttsReady) { cb("fail", id); return; }
                    try {
                        tts.setSpeechRate(rate > 0.3f && rate < 2f ? rate : 0.95f);
                        Bundle p = new Bundle();
                        tts.speak(text, TextToSpeech.QUEUE_FLUSH, p, id);
                    } catch (Exception e) {
                        cb("fail", id);
                    }
                }
            });
        }

        @JavascriptInterface
        public void stop() {
            ui.post(new Runnable() {
                @Override public void run() {
                    if (tts != null) { try { tts.stop(); } catch (Exception e) { } }
                }
            });
        }

        @JavascriptInterface
        public void keepAwake(final boolean on) { keepScreen(on); }

        @JavascriptInterface
        public void openSettings() {
            ui.post(new Runnable() {
                @Override public void run() {
                    try {
                        startActivity(new Intent("com.android.settings.TTS_SETTINGS"));
                    } catch (Exception e) {
                        try {
                            startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=com.google.android.tts")));
                        } catch (Exception e2) {
                            Log.w(TAG, "no settings: " + e2);
                        }
                    }
                }
            });
        }
    }

    @Override
    public void onPause() {
        super.onPause();
        if (web != null) web.evaluateJavascript("window.AppPause&&window.AppPause()", null);
    }

    @Override
    public void onBackPressed() {
        if (web == null) { super.onBackPressed(); return; }
        web.evaluateJavascript(
                "(function(){try{return window.onAndroidBack?window.onAndroidBack():'exit'}catch(e){return 'exit'}})()",
                new android.webkit.ValueCallback<String>() {
                    @Override public void onReceiveValue(String value) {
                        if (value == null || value.indexOf("exit") >= 0) finish();
                    }
                });
    }

    @Override
    protected void onDestroy() {
        if (tts != null) {
            try { tts.stop(); tts.shutdown(); } catch (Exception e) { }
            tts = null;
        }
        if (web != null) {
            try {
                web.loadUrl("about:blank");
                web.removeJavascriptInterface("Narrator");
                web.destroy();
            } catch (Exception e) { }
            web = null;
        }
        super.onDestroy();
    }
}
