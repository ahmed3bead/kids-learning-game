package app.kidslearning.game;

import android.content.res.AssetManager;
import android.media.AudioFormat;
import android.media.AudioRecord;
import android.media.MediaRecorder;
import com.k2fsa.sherpa.onnx.OfflineModelConfig;
import com.k2fsa.sherpa.onnx.OfflineMoonshineModelConfig;
import com.k2fsa.sherpa.onnx.OfflineRecognizer;
import com.k2fsa.sherpa.onnx.OfflineRecognizerConfig;
import com.k2fsa.sherpa.onnx.OfflineStream;
import java.util.Arrays;

/**
 * Hears Arabic without internet: records the child, notices when he starts and stops talking,
 * then turns the speech into text with a speech model stored inside the app.
 */
class ArabicEar {
    interface Events { void on(String type, String data); }

    private static final int RATE = 16000, FRAME = 480;            // 30 ms frames
    private final AssetManager assets;
    private volatile OfflineRecognizer rec;
    private volatile Thread loader, worker;
    private volatile boolean stopNow, cancelNow;
    volatile String loadError;

    ArabicEar(AssetManager assets) { this.assets = assets; }

    /** Load the model in the background (it takes a few seconds), so it is ready when the child reads. */
    synchronized void warmUp() {
        if (rec != null || loader != null) return;
        loader = new Thread(() -> {
            try {
                OfflineRecognizerConfig cfg = new OfflineRecognizerConfig();
                OfflineModelConfig mc = cfg.getModelConfig();
                OfflineMoonshineModelConfig m = mc.getMoonshine();
                m.setEncoder("models/ar/encoder_model.ort");
                m.setMergedDecoder("models/ar/decoder_model_merged.ort");
                mc.setTokens("models/ar/tokens.txt");
                mc.setNumThreads(4);
                rec = new OfflineRecognizer(assets, cfg);
            } catch (Throwable t) { loadError = String.valueOf(t); }
        }, "ar-model");
        loader.start();
    }

    boolean ready() { return rec != null; }

    void stop() { stopNow = true; }
    void cancel() { cancelNow = true; stopNow = true; }

    /** Record until the child finishes (or stop() is called), then report "result" with a JSON list of texts. */
    void listen(final Events ev) {
        cancel();
        final Thread old = worker;
        worker = new Thread(() -> {
            try { if (old != null) old.join(1500); } catch (InterruptedException ignored) { }
            stopNow = false; cancelNow = false;
            run(ev);
        }, "ar-listen");
        worker.start();
    }

    private void run(Events ev) {
        warmUp();
        AudioRecord ar = null;
        float[] all = new float[RATE * 20];                         // up to 20 seconds
        int n = 0, speechStart = -1, lastVoice = -1, loud = 0;
        try {
            int min = AudioRecord.getMinBufferSize(RATE, AudioFormat.CHANNEL_IN_MONO, AudioFormat.ENCODING_PCM_16BIT);
            ar = new AudioRecord(MediaRecorder.AudioSource.VOICE_RECOGNITION, RATE, AudioFormat.CHANNEL_IN_MONO,
                    AudioFormat.ENCODING_PCM_16BIT, Math.max(min, FRAME * 8));
            if (ar.getState() != AudioRecord.STATE_INITIALIZED) { ev.on("error", "perm"); return; }
            ar.startRecording();
            ev.on("ready", "device");
            short[] buf = new short[FRAME];
            float noise = 0.004f; int frames = 0;
            while (!stopNow) {
                int got = ar.read(buf, 0, FRAME);
                if (got <= 0) continue;
                double sum = 0;
                for (int i = 0; i < got && n < all.length; i++) { float v = buf[i] / 32768f; all[n++] = v; sum += v * v; }
                float rms = (float) Math.sqrt(sum / got);
                frames++;
                if (frames <= 8) noise = Math.max(noise, rms);          // the first quarter second tells how noisy the room is
                float thr = Math.max(0.012f, noise * 2.5f);
                double db = 20 * Math.log10(Math.max(rms, 1e-5));
                ev.on("level", String.valueOf((float) Math.max(-2, Math.min(10, (db + 50) / 3.5))));
                if (rms > thr) {
                    loud++;
                    if (loud >= 3 && speechStart < 0) { speechStart = Math.max(0, n - FRAME * 12); ev.on("begin", ""); }
                    lastVoice = n;
                } else loud = 0;
                long now = n;
                if (speechStart < 0 && now > RATE * 8) break;                         // 8 s and he never started
                if (speechStart >= 0 && now - lastVoice > RATE * 1.8) break;          // finished: 1.8 s of quiet
                if (n >= all.length) break;
            }
        } catch (SecurityException e) { ev.on("error", "perm"); return; }
        catch (Throwable t) { ev.on("error", "5"); return; }
        finally { if (ar != null) { try { ar.stop(); } catch (Throwable ignored) { } ar.release(); } }

        if (cancelNow) return;
        if (speechStart < 0) {
            if (n < RATE / 2) { ev.on("error", "7"); return; }               // stopped before anything was said
            speechStart = 0; lastVoice = n;                                   // tapped "done" while talking quietly: try anyway
        }
        ev.on("end", "");
        int end = Math.min(n, lastVoice + RATE / 2);
        float[] clip = Arrays.copyOfRange(all, speechStart, Math.max(speechStart + 1, end));

        try {
            if (loader != null) loader.join(60000);
            if (rec == null) { ev.on("error", "model"); return; }
            OfflineStream s = rec.createStream();
            s.acceptWaveform(clip, RATE);
            rec.decode(s);
            String text = rec.getResult(s).getText();
            s.release();
            if (cancelNow) return;
            if (text == null || text.trim().isEmpty()) { ev.on("error", "7"); return; }
            ev.on("result", new org.json.JSONArray(java.util.Collections.singletonList(text.trim())).toString());
        } catch (Throwable t) { ev.on("error", "5"); }
    }
}
