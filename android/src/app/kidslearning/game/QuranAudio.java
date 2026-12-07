package app.kidslearning.game;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.Locale;

/**
 * Recitation (Sheikh Mahmoud Khalil Al-Husary) for surahs that are not inside the app:
 * downloaded once, ayah by ayah, from everyayah.com into the app's own storage.
 */
class QuranAudio {
    interface Events { void on(String type, int sura, int done, int total); }
    private static final String BASE = "https://everyayah.com/data/Husary_64kbps/";
    private final File dir;
    private volatile Thread job;
    private volatile boolean stop;

    QuranAudio(File filesDir) { dir = new File(filesDir, "qdl"); dir.mkdirs(); }

    static String name(int sura, int aya) { return String.format(Locale.ROOT, "%03d%03d.mp3", sura, aya); }
    File file(String name) { return new File(dir, name.replaceAll("[^0-9a-z.]", "")); }

    boolean has(int sura, int count) {
        for (int a = 1; a <= count; a++) if (file(name(sura, a)).length() < 1000) return false;
        return true;
    }

    void cancel() { stop = true; }

    void download(final int sura, final int count, final Events ev) {
        if (job != null && job.isAlive()) { ev.on("busy", sura, 0, count); return; }
        stop = false;
        job = new Thread(() -> {
            final java.util.concurrent.atomic.AtomicInteger done = new java.util.concurrent.atomic.AtomicInteger(), next = new java.util.concurrent.atomic.AtomicInteger(1);
            final java.util.concurrent.atomic.AtomicBoolean failed = new java.util.concurrent.atomic.AtomicBoolean();
            Thread[] workers = new Thread[3];
            for (int w = 0; w < workers.length; w++) {
                workers[w] = new Thread(() -> {
                    int a;
                    while (!stop && !failed.get() && (a = next.getAndIncrement()) <= count) {
                        File f = file(name(sura, a));
                        boolean ok = f.length() >= 1000;
                        for (int attempt = 0; attempt < 4 && !ok && !stop; attempt++) ok = fetch(BASE + name(sura, a), f);
                        if (!ok) { failed.set(true); return; }
                        ev.on("progress", sura, done.incrementAndGet(), count);
                    }
                });
                workers[w].start();
            }
            for (Thread t : workers) { try { t.join(); } catch (InterruptedException ignored) { } }
            ev.on(stop ? "cancel" : failed.get() ? "error" : "done", sura, done.get(), count);
        }, "quran-dl");
        job.start();
    }

    private boolean fetch(String url, File out) {
        File tmp = new File(out.getPath() + ".part");
        try {
            HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
            c.setConnectTimeout(15000); c.setReadTimeout(30000);
            c.setRequestProperty("User-Agent", "Mozilla/5.0 (Linux; Android) KidsLearningGame");
            if (c.getResponseCode() != 200) return false;
            try (InputStream in = c.getInputStream(); FileOutputStream fo = new FileOutputStream(tmp)) {
                byte[] b = new byte[16384]; int n;
                while ((n = in.read(b)) > 0) { if (stop) return false; fo.write(b, 0, n); }
            }
            return tmp.length() >= 1000 && tmp.renameTo(out);
        } catch (Exception e) {
            return false;
        } finally { if (tmp.exists()) tmp.delete(); }
    }
}
