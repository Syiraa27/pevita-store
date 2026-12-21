package com.pevita.storeadmin;

import org.json.JSONObject;
import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;

/** Minimal HTTPS client talking directly to Pevita Store payment Worker. */
public final class ApiClient {
    public static final String BASE_URL = "https://pay.pevitaworkspace.my.id";

    public static final class HttpResult {
        public final int code;
        public final String body;
        public final JSONObject json;
        public final String error;

        public HttpResult(int code, String body, JSONObject json, String error) {
            this.code = code;
            this.body = body;
            this.json = json;
            this.error = error;
        }

        public boolean isOk() {
            return code >= 200 && code < 300 && json != null && json.optBoolean("ok", false);
        }
    }

    private ApiClient() {}

    public static HttpResult fetchOrders(String adminSecret) {
        return request("GET", BASE_URL + "/api/admin/orders", "X-Admin-Secret", adminSecret, null);
    }

    public static HttpResult updateOrderStatus(String adminSecret, String orderId, String nextStatus) {
        try {
            JSONObject payload = new JSONObject();
            payload.put("orderId", orderId);
            payload.put("status", nextStatus);
            return request("POST", BASE_URL + "/api/admin/mark-paid", "X-Admin-Secret", adminSecret, payload.toString());
        } catch (Exception e) {
            return new HttpResult(0, "", null, e.getMessage());
        }
    }

    public static HttpResult deleteOrder(String adminSecret, String orderId) {
        try {
            JSONObject payload = new JSONObject();
            payload.put("orderId", orderId);
            return request("POST", BASE_URL + "/api/admin/delete", "X-Admin-Secret", adminSecret, payload.toString());
        } catch (Exception e) {
            return new HttpResult(0, "", null, e.getMessage());
        }
    }

    public static HttpResult cleanupOrders(String adminSecret, String mode) {
        try {
            JSONObject payload = new JSONObject();
            payload.put("mode", mode);
            return request("POST", BASE_URL + "/api/admin/delete", "X-Admin-Secret", adminSecret, payload.toString());
        } catch (Exception e) {
            return new HttpResult(0, "", null, e.getMessage());
        }
    }

    public static HttpResult saveVoucher(
            String adminSecret,
            String code,
            String type,
            int value,
            int minOrder,
            int maxDiscount,
            int quota) {
        try {
            JSONObject payload = new JSONObject();
            payload.put("code", code);
            payload.put("type", type);
            payload.put("value", value);
            payload.put("minOrder", minOrder);
            payload.put("maxDiscount", maxDiscount);
            payload.put("quota", quota);
            payload.put("active", 1);
            return request("POST", BASE_URL + "/api/admin/vouchers/save", "X-Admin-Secret", adminSecret, payload.toString());
        } catch (Exception e) {
            return new HttpResult(0, "", null, e.getMessage());
        }
    }

    public static HttpResult toggleVoucher(String adminSecret, String code, boolean active) {
        try {
            JSONObject payload = new JSONObject();
            payload.put("code", code);
            payload.put("active", active ? 1 : 0);
            return request("POST", BASE_URL + "/api/admin/vouchers/toggle", "X-Admin-Secret", adminSecret, payload.toString());
        } catch (Exception e) {
            return new HttpResult(0, "", null, e.getMessage());
        }
    }

    public static HttpResult deleteVoucher(String adminSecret, String code) {
        try {
            JSONObject payload = new JSONObject();
            payload.put("code", code);
            return request("POST", BASE_URL + "/api/admin/vouchers/delete", "X-Admin-Secret", adminSecret, payload.toString());
        } catch (Exception e) {
            return new HttpResult(0, "", null, e.getMessage());
        }
    }

    public static HttpResult toggleReview(String adminSecret, int id, boolean visible) {
        try {
            JSONObject payload = new JSONObject();
            payload.put("id", id);
            payload.put("visible", visible ? 1 : 0);
            return request("POST", BASE_URL + "/api/admin/reviews/toggle", "X-Admin-Secret", adminSecret, payload.toString());
        } catch (Exception e) {
            return new HttpResult(0, "", null, e.getMessage());
        }
    }

    public static HttpResult deleteReview(String adminSecret, int id) {
        try {
            JSONObject payload = new JSONObject();
            payload.put("id", id);
            return request("POST", BASE_URL + "/api/admin/reviews/delete", "X-Admin-Secret", adminSecret, payload.toString());
        } catch (Exception e) {
            return new HttpResult(0, "", null, e.getMessage());
        }
    }

    public static HttpResult forwardDanaNotification(
            String webhookSecret, String packageName, String title, String text) {
        try {
            JSONObject payload = new JSONObject();
            payload.put("package_name", packageName);
            payload.put("title", title == null ? "" : title);
            payload.put("text", text == null ? "" : text);
            return request("POST", BASE_URL + "/webhook/dana", "X-Webhook-Secret", webhookSecret, payload.toString());
        } catch (Exception e) {
            return new HttpResult(0, "", null, e.getMessage());
        }
    }

    private static HttpResult request(
            String method, String urlStr, String headerName, String headerValue, String jsonBody) {
        HttpURLConnection conn = null;
        try {
            URL url = new URL(urlStr);
            conn = (HttpURLConnection) url.openConnection();
            conn.setRequestMethod(method);
            conn.setConnectTimeout(12000);
            conn.setReadTimeout(15000);
            conn.setUseCaches(false);
            conn.setRequestProperty("Accept", "application/json");
            if (headerName != null && headerValue != null) {
                conn.setRequestProperty(headerName, headerValue);
            }
            if (jsonBody != null) {
                conn.setDoOutput(true);
                conn.setRequestProperty("Content-Type", "application/json; charset=utf-8");
                byte[] out = jsonBody.getBytes(StandardCharsets.UTF_8);
                try (OutputStream os = conn.getOutputStream()) {
                    os.write(out);
                }
            }
            int code = conn.getResponseCode();
            InputStream stream = code >= 200 && code < 400 ? conn.getInputStream() : conn.getErrorStream();
            StringBuilder sb = new StringBuilder();
            if (stream != null) {
                try (BufferedReader br = new BufferedReader(new InputStreamReader(stream, StandardCharsets.UTF_8))) {
                    String line;
                    while ((line = br.readLine()) != null) {
                        sb.append(line);
                    }
                }
            }
            String body = sb.toString();
            JSONObject json = null;
            String err = null;
            try {
                if (!body.isEmpty()) {
                    json = new JSONObject(body);
                    err = json.optString("error", null);
                }
            } catch (Exception ignored) {
                err = "HTTP " + code;
            }
            return new HttpResult(code, body, json, err);
        } catch (Exception e) {
            return new HttpResult(0, "", null, e.getMessage() != null ? e.getMessage() : "Network error");
        } finally {
            if (conn != null) conn.disconnect();
        }
    }
}
