package app.kidslearning.game;

import android.Manifest;
import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.speech.RecognitionListener;
import android.speech.RecognitionSupport;
import android.speech.RecognitionSupportCallback;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONObject;

/** Shows the offline game from the app's own files. No browser, no internet needed. */
public class MainActivity extends Activity {
    private WebView web;
    private TextToSpeech tts;
    private boolean ttsReady = false;
    private String[] waiting = null;   // a sentence asked for before the voice engine was ready

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#fff7e6"));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowContentAccess(false);
        s.setAllowFileAccess(false);
        // the game must never leave its own pages
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                return !r.getUrl().toString().startsWith("file:///android_asset/");
            }
            // downloaded recitations live in the app's storage; the game asks for them as www/qdl/SSSAAA.mp3
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                String u = r.getUrl().toString();
                int at = u.indexOf("/www/qdl/");
                if (at < 0 || quran == null) return null;
                java.io.File f = quran.file(u.substring(at + 9));
                try { return new WebResourceResponse("audio/mpeg", null, new java.io.FileInputStream(f)); }
                catch (Exception e) { return new WebResourceResponse("audio/mpeg", null, 404, "Not Found", null, null); }
            }
        });
        tts = new TextToSpeech(this, status -> {
            ttsReady = (status == TextToSpeech.SUCCESS);
            if (ttsReady) tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                @Override public void onStart(String id) { }
                @Override public void onDone(String id) { done(id); }
                @Override public void onError(String id) { done(id); }
                @Override public void onStop(String id, boolean interrupted) { done(id); }
            });
            if (ttsReady && waiting != null) { String[] w = waiting; waiting = null; speakNow(w[0], w[1], w[2]); }
        });
        web.addJavascriptInterface(new Speaker(), "AndroidTTS");
        web.addJavascriptInterface(new Listener(), "AndroidSR");
        ear = new ArabicEar(getAssets());
        quran = new QuranAudio(getFilesDir());
        web.addJavascriptInterface(new QuranBridge(), "AndroidQuran");
        ear.warmUp();
        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED)
            requestPermissions(new String[] { Manifest.permission.RECORD_AUDIO }, 7);
        setContentView(web);
        hideBars();
        // Android 13+ (and always on 16) no longer calls onBackPressed: catch Back here so it never closes the game
        if (Build.VERSION.SDK_INT >= 33)
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT,
                    () -> web.evaluateJavascript("window.appBack && window.appBack()", null));
        web.loadUrl("file:///android_asset/www/index.html");
    }

    private void hideBars() {
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController c = getWindow().getInsetsController();
            if (c != null) {
                c.hide(WindowInsets.Type.statusBars() | WindowInsets.Type.navigationBars());
                c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                    | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION);
        }
    }

    @Override public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) hideBars();
    }

    // the Back key goes back inside the game's own screens only; it never closes the app by accident
    @Override public void onBackPressed() {
        web.evaluateJavascript("window.appBack && window.appBack()", null);
    }

    @Override protected void onPause() { super.onPause(); if (tts != null) tts.stop(); srStop(); if (ear != null) ear.cancel(); stopPlayer(); }

    @Override protected void onDestroy() {
        srStop();
        if (tts != null) tts.shutdown();
        if (web != null) web.destroy();
        super.onDestroy();
    }

    private android.speech.tts.Voice arVoice, enVoice;
    /** An offline voice for the language: the internet ones stutter on Wi-Fi. */
    private android.speech.tts.Voice localVoice(String lang) {
        android.speech.tts.Voice best = null;
        try {
            for (android.speech.tts.Voice v : tts.getVoices()) {
                if (!v.getLocale().getLanguage().equals(lang) || v.isNetworkConnectionRequired()) continue;
                if (v.getFeatures() != null && v.getFeatures().contains("notInstalled")) continue;
                if (lang.equals("en") && !"US".equals(v.getLocale().getCountry())) continue;
                if (best == null || v.getQuality() > best.getQuality()) best = v;
            }
        } catch (Exception e) { }
        return best;
    }
    private void useVoice(boolean ar) {
        if (ar) { if (arVoice == null) arVoice = localVoice("ar"); if (arVoice != null) tts.setVoice(arVoice); else tts.setLanguage(new Locale("ar")); }
        else { if (enVoice == null) enVoice = localVoice("en"); if (enVoice != null) tts.setVoice(enVoice); else tts.setLanguage(Locale.US); }
    }

    private void speakNow(String text, String lang, String id) {
        boolean ar = lang != null && lang.startsWith("ar");
        useVoice(ar);
        tts.setSpeechRate(0.85f);
        tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, id);
    }

    // tell the game a spoken sentence finished, so it can move on at the right moment
    private void done(String id) {
        if (id == null || web == null) return;
        final String js = "window.ttsDone && window.ttsDone(" + org.json.JSONObject.quote(id) + ")";
        runOnUiThread(() -> web.evaluateJavascript(js, null));
    }


    // ---------- listening: the tablet hears the child read and reports the words back ----------
    private SpeechRecognizer sr;
    private ArabicEar ear;
    private QuranAudio quran;

    /** Quran recitations: which surahs are downloaded, and downloading one (progress goes to window.qEvent). */
    public class QuranBridge {
        @JavascriptInterface public boolean has(int sura, int count) { return quran.has(sura, count); }
        @JavascriptInterface public void download(int sura, int count) {
            quran.download(sura, count, (type, s, done, total) -> {
                final String js = "window.qEvent && window.qEvent('" + type + "'," + s + "," + done + "," + total + ")";
                runOnUiThread(() -> web.evaluateJavascript(js, null));
            });
        }
        @JavascriptInterface public void cancel() { quran.cancel(); }
        /** Downloaded recitations play here (the web page's audio player cannot read the app's own files). */
        @JavascriptInterface public void play(int sura, int aya, String id) {
            runOnUiThread(() -> {
                stopPlayer();
                final android.media.MediaPlayer mp = new android.media.MediaPlayer();
                player = mp;
                mp.setOnCompletionListener(m -> playDone(id));
                mp.setOnErrorListener((m, w, x) -> { playDone(id); return true; });
                try { mp.setDataSource(quran.file(QuranAudio.name(sura, aya)).getPath()); mp.prepare(); mp.start(); }
                catch (Exception e) { playDone(id); }
            });
        }
        @JavascriptInterface public void stopPlay() { runOnUiThread(MainActivity.this::stopPlayer); }
    }
    private android.media.MediaPlayer player;
    private void stopPlayer() { if (player != null) { try { player.stop(); } catch (Exception e) { } player.release(); player = null; } }
    private void playDone(String id) {
        final String js = "window.qPlayDone && window.qPlayDone(" + JSONObject.quote(id) + ")";
        runOnUiThread(() -> web.evaluateJavascript(js, null));
    }          // Arabic is heard by a model inside the app (the tablet has no Arabic recognizer)
    private List<String> installedLangs = new ArrayList<>(), supportedLangs = new ArrayList<>(), onlineLangs = new ArrayList<>();

    private void emit(String id, String type, String data) {
        if (web == null) return;
        final String js = "window.srEvent && window.srEvent(" + JSONObject.quote(id) + "," + JSONObject.quote(type) + "," + JSONObject.quote(data == null ? "" : data) + ")";
        runOnUiThread(() -> web.evaluateJavascript(js, null));
    }

    private void srStop() {
        if (sr != null) { try { sr.cancel(); sr.destroy(); } catch (Exception e) { } sr = null; }
    }

    /** Best language tag the recognizer knows for "ar" or "en": installed on the tablet first, then any supported one. */
    private String pickLang(String want) {
        String base = want.startsWith("ar") ? "ar" : "en";
        String[] prefer = base.equals("ar") ? new String[] { "ar-EG", "ar-SA", "ar" } : new String[] { "en-US", "en-GB", "en" };
        for (List<String> pool : Arrays.asList(installedLangs, supportedLangs, onlineLangs)) {
            for (String p : prefer) for (String l : pool) if (l.equalsIgnoreCase(p)) return l;
            for (String l : pool) if (l.toLowerCase(Locale.ROOT).startsWith(base)) return l;
        }
        return prefer[0];
    }

    private Intent recogIntent(String lang, String bias) {
        Intent i = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        i.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        if (lang != null) i.putExtra(RecognizerIntent.EXTRA_LANGUAGE, lang);
        i.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
        i.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 5);
        i.putExtra(RecognizerIntent.EXTRA_PREFER_OFFLINE, true);
        // children read slowly and pause between words: wait longer before deciding they finished
        i.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS, 2500L);
        i.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_POSSIBLY_COMPLETE_SILENCE_LENGTH_MILLIS, 2500L);
        i.putExtra(RecognizerIntent.EXTRA_SPEECH_INPUT_MINIMUM_LENGTH_MILLIS, 3000L);
        if (bias != null && !bias.isEmpty() && Build.VERSION.SDK_INT >= 33)
            i.putStringArrayListExtra(RecognizerIntent.EXTRA_BIASING_STRINGS, new ArrayList<>(Arrays.asList(bias.split("\\|"))));
        return i;
    }

    private static ArrayList<String> list(List<String> l) { return l == null ? new ArrayList<>() : new ArrayList<>(l); }

    /** Ask which languages can be heard without internet; reports to window.srSupport(json). */
    private void srCheck() {
        if (Build.VERSION.SDK_INT < 33) { report(null); return; }
        try {
            final SpeechRecognizer probe = SpeechRecognizer.isOnDeviceRecognitionAvailable(this)
                    ? SpeechRecognizer.createOnDeviceSpeechRecognizer(this) : SpeechRecognizer.createSpeechRecognizer(this);
            probe.checkRecognitionSupport(recogIntent(null, null), getMainExecutor(), new RecognitionSupportCallback() {
                @Override public void onSupportResult(RecognitionSupport r) {
                    installedLangs = list(r.getInstalledOnDeviceLanguages());
                    supportedLangs = list(r.getSupportedOnDeviceLanguages());
                    onlineLangs = list(r.getOnlineLanguages());
                    List<String> pending = list(r.getPendingOnDeviceLanguages());
                    // get the Arabic and English packs on the tablet so listening works without internet
                    for (String want : new String[] { "ar", "en" }) {
                        String l = pickLang(want);
                        if (!installedLangs.contains(l) && !pending.contains(l) && supportedLangs.contains(l)) {
                            try { probe.triggerModelDownload(recogIntent(l, null)); pending.add(l); } catch (Exception e) { }
                        }
                    }
                    report(pending); probe.destroy();
                }
                @Override public void onError(int error) { report(null); probe.destroy(); }
            });
        } catch (Exception e) { report(null); }
    }

    private void report(List<String> pending) {
        try {
            JSONObject o = new JSONObject();
            o.put("available", SpeechRecognizer.isRecognitionAvailable(this));
            o.put("onDevice", Build.VERSION.SDK_INT >= 31 && SpeechRecognizer.isOnDeviceRecognitionAvailable(this));
            o.put("installed", new JSONArray(installedLangs));
            o.put("supported", new JSONArray(supportedLangs));
            o.put("online", new JSONArray(onlineLangs));
            o.put("pending", new JSONArray(pending == null ? new ArrayList<String>() : pending));
            o.put("mic", checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED);
            o.put("arModel", ear != null && ear.ready());
            o.put("arError", ear == null || ear.loadError == null ? "" : ear.loadError);
            final String js = "window.srSupport && window.srSupport(" + o.toString() + ")";
            runOnUiThread(() -> web.evaluateJavascript(js, null));
        } catch (Exception e) { }
    }

    private void srStart(final String want, final String id, final String bias, final boolean onDevice) {
        srStop();
        if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
            requestPermissions(new String[] { Manifest.permission.RECORD_AUDIO }, 7);
            emit(id, "error", "perm"); return;
        }
        if (!SpeechRecognizer.isRecognitionAvailable(this)) { emit(id, "error", "none"); return; }
        if (tts != null) tts.stop();
        final String lang = pickLang(want);
        try {
            sr = onDevice ? SpeechRecognizer.createOnDeviceSpeechRecognizer(this) : SpeechRecognizer.createSpeechRecognizer(this);
        } catch (Exception e) { emit(id, "error", "none"); return; }
        final SpeechRecognizer me = sr;
        sr.setRecognitionListener(new RecognitionListener() {
            long lastLevel = 0;
            @Override public void onReadyForSpeech(Bundle b) { emit(id, "ready", onDevice ? "device" : "online"); }
            @Override public void onBeginningOfSpeech() { emit(id, "begin", ""); }
            @Override public void onRmsChanged(float v) {
                long now = System.currentTimeMillis();
                if (now - lastLevel > 90) { lastLevel = now; emit(id, "level", String.valueOf(v)); }
            }
            @Override public void onBufferReceived(byte[] b) { }
            @Override public void onEndOfSpeech() { emit(id, "end", ""); }
            @Override public void onError(int code) {
                if (sr != me) return;
                // this language isn't on the tablet yet: try once more with the regular (online) recognizer
                if (onDevice && (code == SpeechRecognizer.ERROR_LANGUAGE_NOT_SUPPORTED || code == SpeechRecognizer.ERROR_LANGUAGE_UNAVAILABLE
                        || code == SpeechRecognizer.ERROR_SERVER_DISCONNECTED)) {
                    runOnUiThread(() -> srStart(want, id, bias, false)); return;
                }
                srStop(); emit(id, "error", String.valueOf(code));
            }
            @Override public void onResults(Bundle b) {
                if (sr != me) return;
                ArrayList<String> r = b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                srStop(); emit(id, "result", new JSONArray(r == null ? new ArrayList<String>() : r).toString());
            }
            @Override public void onPartialResults(Bundle b) {
                ArrayList<String> r = b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                if (r != null && !r.isEmpty()) emit(id, "partial", r.get(0));
            }
            @Override public void onEvent(int t, Bundle b) { }
        });
        sr.startListening(recogIntent(lang, bias));
    }

    /** Called from the game: listen(lang, id, words-joined-by-|) then results arrive at window.srEvent(id, type, data). */
    public class Listener {
        @JavascriptInterface public void listen(String lang, String id, String bias) {
            if (lang != null && lang.startsWith("ar")) {
                // "!test" = microphone check from the settings: let Bubo keep talking while we listen
                if (bias == null || !bias.startsWith("!test")) runOnUiThread(() -> { if (tts != null) tts.stop(); });
                if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED) {
                    runOnUiThread(() -> requestPermissions(new String[] { Manifest.permission.RECORD_AUDIO }, 7));
                    emit(id, "error", "perm"); return;
                }
                runOnUiThread(MainActivity.this::srStop);
                ear.listen((type, data) -> emit(id, type, data));
                return;
            }
            runOnUiThread(() -> srStart(lang == null ? "ar" : lang, id, bias,
                    Build.VERSION.SDK_INT >= 31 && SpeechRecognizer.isOnDeviceRecognitionAvailable(MainActivity.this)));
        }
        @JavascriptInterface public void stop() { ear.stop(); runOnUiThread(() -> { if (sr != null) sr.stopListening(); }); }
        @JavascriptInterface public void cancel() { ear.cancel(); runOnUiThread(MainActivity.this::srStop); }
        @JavascriptInterface public void check() { runOnUiThread(MainActivity.this::srCheck); }
    }

    /** Called from the game's JavaScript to read words aloud with the tablet's voice. */
    public class Speaker {
        @JavascriptInterface public void speak(String text, String lang) {
            if (!ttsReady || text == null) return;
            boolean ar = lang != null && lang.startsWith("ar");
            useVoice(ar);
            tts.setSpeechRate(ar ? 0.8f : 0.85f);
            tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "kids");
        }
        /** Same, but reports back through window.ttsDone(id) when the sentence has been spoken. */
        @JavascriptInterface public void say(String text, String lang, String id) {
            if (text == null) { done(id); return; }
            if (!ttsReady) {                      // keep the latest request and speak it as soon as the engine is ready
                if (waiting != null) done(waiting[2]);
                waiting = new String[] { text, lang, id };
                return;
            }
            speakNow(text, lang, id);
        }
        @JavascriptInterface public void stop() { if (tts != null) tts.stop(); }
        /** Which voices the tablet has: "ar:1,en:1" (1 = installed). */
        @JavascriptInterface public String voices() {
            if (!ttsReady) return "ar:0,en:0";
            int a = tts.isLanguageAvailable(new Locale("ar")), e = tts.isLanguageAvailable(Locale.US);
            return "ar:" + (a >= 0 ? 1 : 0) + ",en:" + (e >= 0 ? 1 : 0);
        }
    }
}
