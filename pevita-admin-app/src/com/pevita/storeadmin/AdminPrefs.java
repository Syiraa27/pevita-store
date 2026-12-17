package com.pevita.storeadmin;

import android.content.Context;
import android.content.SharedPreferences;
import org.json.JSONArray;
import org.json.JSONObject;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

/** Local preferences storage keeping admin credentials private on device. */
public final class AdminPrefs {
    private static final String PREF_NAME = "pevita_admin_prefs";
    private static final String KEY_ADMIN_SECRET = "admin_secret";
    private static final String KEY_WEBHOOK_SECRET = "webhook_secret";
    private static final String KEY_LISTENER_ENABLED = "dana_listener_enabled";
    private static final String KEY_FORWARD_LOGS = "local_forward_logs";
    private static final int MAX_LOCAL_LOGS = 20;

    private AdminPrefs() {}

    private static SharedPreferences prefs(Context ctx) {
        return ctx.getApplicationContext().getSharedPreferences(PREF_NAME, Context.MODE_PRIVATE);
    }

    public static String getAdminSecret(Context ctx) {
        return prefs(ctx).getString(KEY_ADMIN_SECRET, "");
    }

    public static void setAdminSecret(Context ctx, String secret) {
        prefs(ctx).edit().putString(KEY_ADMIN_SECRET, secret == null ? "" : secret.trim()).apply();
    }

    public static String getWebhookSecret(Context ctx) {
        return prefs(ctx).getString(KEY_WEBHOOK_SECRET, "");
    }

    public static void setWebhookSecret(Context ctx, String secret) {
        prefs(ctx).edit().putString(KEY_WEBHOOK_SECRET, secret == null ? "" : secret.trim()).apply();
    }

    public static boolean isDanaListenerEnabled(Context ctx) {
        return prefs(ctx).getBoolean(KEY_LISTENER_ENABLED, false);
    }

    public static void setDanaListenerEnabled(Context ctx, boolean enabled) {
        prefs(ctx).edit().putBoolean(KEY_LISTENER_ENABLED, enabled).apply();
    }

    public static synchronized void appendForwardLog(Context ctx, String status, String detail) {
        try {
            JSONArray current = new JSONArray(prefs(ctx).getString(KEY_FORWARD_LOGS, "[]"));
            JSONArray next = new JSONArray();
            JSONObject entry = new JSONObject();
            String ts = new SimpleDateFormat("dd MMM HH:mm:ss", Locale.getDefault()).format(new Date());
            entry.put("ts", ts);
            entry.put("status", status);
            entry.put("detail", detail);
            next.put(entry);
            for (int i = 0; i < current.length() && i < MAX_LOCAL_LOGS - 1; i++) {
                next.put(current.get(i));
            }
            prefs(ctx).edit().putString(KEY_FORWARD_LOGS, next.toString()).apply();
        } catch (Exception ignored) {
        }
    }

    public static JSONArray getForwardLogs(Context ctx) {
        try {
            return new JSONArray(prefs(ctx).getString(KEY_FORWARD_LOGS, "[]"));
        } catch (Exception e) {
            return new JSONArray();
        }
    }

    public static void clearForwardLogs(Context ctx) {
        prefs(ctx).edit().putString(KEY_FORWARD_LOGS, "[]").apply();
    }
}
