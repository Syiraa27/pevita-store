package com.pevita.storeadmin;

import android.app.Notification;
import android.content.Intent;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.service.notification.NotificationListenerService;
import android.service.notification.StatusBarNotification;
import java.util.Locale;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Optional event-driven DANA notification forwarder.
 * Consumes 0 server requests while idle; wakes strictly on matching DANA incoming notifications,
 * and retries at most 3 times only if network delivery fails.
 */
public class DanaListenerService extends NotificationListenerService {
    public static final String ACTION_FORWARD_EVENT = "com.pevita.storeadmin.FORWARD_EVENT";
    private static final int MAX_RETRIES = 3;
    private static final long[] RETRY_DELAYS_MS = { 5000L, 15000L, 30000L };

    private final ExecutorService executor = Executors.newSingleThreadExecutor();
    private final Handler handler = new Handler(Looper.getMainLooper());
    private String lastSignature = "";
    private long lastSignatureTimeMs = 0L;

    @Override
    public void onNotificationPosted(StatusBarNotification sbn) {
        if (sbn == null) return;
        if (!AdminPrefs.isDanaListenerEnabled(this)) return;

        final String webhookSecret = AdminPrefs.getWebhookSecret(this);
        if (webhookSecret.isEmpty()) return;

        String rawPkg = sbn.getPackageName();
        final String pkg = rawPkg == null ? "" : rawPkg.toLowerCase(Locale.ROOT);
        if (!pkg.contains("dana")) return;

        Notification n = sbn.getNotification();
        if (n == null || n.extras == null) return;
        Bundle extras = n.extras;
        String title = charSeqToString(extras.getCharSequence(Notification.EXTRA_TITLE));
        String bigText = charSeqToString(extras.getCharSequence(Notification.EXTRA_BIG_TEXT));
        String text = charSeqToString(extras.getCharSequence(Notification.EXTRA_TEXT));
        final String body = !bigText.isEmpty() ? bigText : text;

        String combinedLower = (title + " " + body).toLowerCase(Locale.ROOT);
        if (!combinedLower.contains("pembayaran masuk") || !combinedLower.contains("ernot store")) {
            return;
        }

        // Ignore duplicate MIUI notification re-posts within 12 seconds
        String sig = pkg + "|" + title + "|" + body;
        long now = System.currentTimeMillis();
        if (sig.equals(lastSignature) && (now - lastSignatureTimeMs) < 12000L) {
            return;
        }
        lastSignature = sig;
        lastSignatureTimeMs = now;

        dispatchWithRetry(webhookSecret, pkg, title, body, 0);
    }

    private void dispatchWithRetry(
            final String secret, final String pkg, final String title, final String body, final int attempt) {
        executor.execute(new Runnable() {
            @Override
            public void run() {
                ApiClient.HttpResult res = ApiClient.forwardDanaNotification(secret, pkg, title, body);
                if (res.code >= 200 && res.code < 300) {
                    boolean matched = res.json != null && res.json.optBoolean("matched", false);
                    String orderId = res.json != null ? res.json.optString("orderId", "") : "";
                    String statusLabel = matched ? ("LUNAS: " + orderId) : "UNMATCHED";
                    AdminPrefs.appendForwardLog(DanaListenerService.this, statusLabel, body);
                    notifyUi();
                    return;
                }
                if ((res.code == 0 || res.code >= 500) && attempt < MAX_RETRIES) {
                    long delay = RETRY_DELAYS_MS[Math.min(attempt, RETRY_DELAYS_MS.length - 1)];
                    AdminPrefs.appendForwardLog(DanaListenerService.this, "RETRY " + (attempt + 1), "HTTP " + res.code + " · " + body);
                    notifyUi();
                    handler.postDelayed(new Runnable() {
                        @Override
                        public void run() {
                            dispatchWithRetry(secret, pkg, title, body, attempt + 1);
                        }
                    }, delay);
                } else {
                    String msg = res.error != null ? res.error : ("HTTP " + res.code);
                    AdminPrefs.appendForwardLog(DanaListenerService.this, "GAGAL (" + res.code + ")", msg + " · " + body);
                    notifyUi();
                }
            }
        });
    }

    private void notifyUi() {
        Intent i = new Intent(ACTION_FORWARD_EVENT);
        i.setPackage(getPackageName());
        sendBroadcast(i);
    }

    private static String charSeqToString(CharSequence cs) {
        return cs == null ? "" : cs.toString().trim();
    }

    @Override
    public void onDestroy() {
        super.onDestroy();
        handler.removeCallbacksAndMessages(null);
        executor.shutdownNow();
    }
}
