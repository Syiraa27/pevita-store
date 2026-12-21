package com.pevita.storeadmin;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.BroadcastReceiver;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.graphics.Color;
import android.graphics.Typeface;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.provider.Settings;
import android.text.Editable;
import android.text.InputType;
import android.text.TextWatcher;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.Button;
import android.widget.EditText;
import android.widget.HorizontalScrollView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.Switch;
import android.widget.TextView;
import android.widget.Toast;
import org.json.JSONArray;
import org.json.JSONObject;
import java.net.URLEncoder;
import java.text.NumberFormat;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;
import java.util.Locale;
import java.util.TimeZone;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Native Pevita Store Admin app:
 * - Zero background polling when closed/paused (saves Cloudflare Worker quota).
 * - Monitors orders, webhook logs, and allows 1-tap ACC (PAID/PROCESSED) + WhatsApp follow-up.
 * - Optional event-driven DANA NotificationListener forwarder with capped 3x network retry.
 */
public class MainActivity extends Activity {
    private static final long AUTO_REFRESH_INTERVAL_MS = 30000L;

    private final ExecutorService executor = Executors.newSingleThreadExecutor();
    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private final List<JSONObject> ordersList = new ArrayList<>();
    private final List<JSONObject> logsList = new ArrayList<>();
    private final List<JSONObject> vouchersList = new ArrayList<>();
    private final List<JSONObject> reviewsList = new ArrayList<>();

    private LinearLayout rootContainer;
    private ScrollView bodyScroll;
    private LinearLayout listContainer;
    private TextView headerStatusView;
    private TextView tabOrdersBtn;
    private TextView tabLogsBtn;
    private TextView tabVouchersBtn;
    private TextView tabReviewsBtn;
    private TextView tabSettingsBtn;
    private TextView autoRefreshBtn;
    private LinearLayout filterBarRow;
    private EditText searchInput;

    private String currentTab = "orders"; // orders | logs | vouchers | reviews | settings
    private String voucherFormType = "nominal"; // nominal | percent
    private String statusFilter = "ACTIVE";  // ACTIVE | PENDING | PAID | PROCESSED | EXPIRED | ALL
    private String searchQuery = "";
    private boolean isLoading = false;
    private boolean autoRefreshEnabled = false;
    private String lastSyncTime = "-";

    private final Runnable autoRefreshRunnable = new Runnable() {
        @Override
        public void run() {
            if (!autoRefreshEnabled) return;
            loadData(true);
            mainHandler.postDelayed(this, AUTO_REFRESH_INTERVAL_MS);
        }
    };

    private final BroadcastReceiver forwardEventReceiver = new BroadcastReceiver() {
        @Override
        public void onReceive(Context context, Intent intent) {
            if ("settings".equals(currentTab)) {
                renderActiveTab();
            }
        }
    };

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        rootContainer = new LinearLayout(this);
        rootContainer.setOrientation(LinearLayout.VERTICAL);
        rootContainer.setBackgroundColor(UiStyle.BG_PAGE);
        setContentView(rootContainer);

        if (AdminPrefs.getAdminSecret(this).isEmpty()) {
            renderLoginScreen("");
        } else {
            renderMainShell();
            loadData(false);
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        IntentFilter filter = new IntentFilter(DanaListenerService.ACTION_FORWARD_EVENT);
        registerReceiver(forwardEventReceiver, filter);
        if ("settings".equals(currentTab)) {
            renderActiveTab();
        }
        if (autoRefreshEnabled && !AdminPrefs.getAdminSecret(this).isEmpty()) {
            mainHandler.removeCallbacks(autoRefreshRunnable);
            mainHandler.postDelayed(autoRefreshRunnable, AUTO_REFRESH_INTERVAL_MS);
        }
    }

    @Override
    protected void onPause() {
        super.onPause();
        try {
            unregisterReceiver(forwardEventReceiver);
        } catch (Exception ignored) {
        }
        mainHandler.removeCallbacks(autoRefreshRunnable);
    }

    @Override
    protected void onDestroy() {
        super.onDestroy();
        mainHandler.removeCallbacksAndMessages(null);
        executor.shutdownNow();
    }

    private void renderLoginScreen(String initialError) {
        rootContainer.removeAllViews();
        int pad = UiStyle.dp(this, 20);
        ScrollView sv = new ScrollView(this);
        LinearLayout wrap = new LinearLayout(this);
        wrap.setOrientation(LinearLayout.VERTICAL);
        wrap.setPadding(pad, UiStyle.dp(this, 48), pad, pad);

        LinearLayout card = new LinearLayout(this);
        card.setOrientation(LinearLayout.VERTICAL);
        card.setBackground(UiStyle.rounded(this, UiStyle.BG_CARD, UiStyle.BORDER, 1, 20));
        int cp = UiStyle.dp(this, 20);
        card.setPadding(cp, cp, cp, cp);

        TextView badge = UiStyle.pill(this, "PRIVATE ADMIN · HTTPS DIRECT", UiStyle.LIME, UiStyle.LIME_INK, 10);
        LinearLayout.LayoutParams badgeLp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        card.addView(badge, badgeLp);

        TextView title = makeText("Pevita Store Admin", 22, UiStyle.INK, true);
        card.addView(title, UiStyle.matchWrap(UiStyle.dp(this, 12)));

        TextView desc = makeText(
                "Masukkan ADMIN_SECRET dari Worker pevita-store-pay. Kredensial hanya tersimpan lokal di HP ini dan tidak menyentuh website publik.",
                13, UiStyle.INK_MUTED, false);
        card.addView(desc, UiStyle.matchWrap(UiStyle.dp(this, 6)));

        final EditText secretInput = new EditText(this);
        secretInput.setHint("Masukkan ADMIN_SECRET...");
        secretInput.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PASSWORD);
        secretInput.setTextColor(UiStyle.INK);
        secretInput.setHintTextColor(UiStyle.INK_MUTED);
        secretInput.setTextSize(TypedValue.COMPLEX_UNIT_SP, 14);
        secretInput.setBackground(UiStyle.rounded(this, UiStyle.BG_PAGE, UiStyle.BORDER, 1, 14));
        int ip = UiStyle.dp(this, 14);
        secretInput.setPadding(ip, ip, ip, ip);
        card.addView(secretInput, UiStyle.matchWrap(UiStyle.dp(this, 16)));

        final TextView errText = makeText(initialError == null ? "" : initialError, 12, UiStyle.ST_ERR_FG, true);
        errText.setVisibility(initialError != null && !initialError.isEmpty() ? View.VISIBLE : View.GONE);
        card.addView(errText, UiStyle.matchWrap(UiStyle.dp(this, 8)));

        final Button loginBtn = new Button(this);
        loginBtn.setAllCaps(false);
        loginBtn.setText("Masuk & Verifikasi");
        loginBtn.setTextColor(UiStyle.WHITE);
        loginBtn.setTextSize(TypedValue.COMPLEX_UNIT_SP, 14);
        loginBtn.setTypeface(loginBtn.getTypeface(), Typeface.BOLD);
        loginBtn.setBackground(UiStyle.rounded(this, UiStyle.INK, Color.TRANSPARENT, 0, 99));
        card.addView(loginBtn, UiStyle.matchWrap(UiStyle.dp(this, 16)));

        loginBtn.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                final String candidate = secretInput.getText().toString().trim();
                if (candidate.isEmpty()) {
                    errText.setText("ADMIN_SECRET tidak boleh kosong.");
                    errText.setVisibility(View.VISIBLE);
                    return;
                }
                loginBtn.setEnabled(false);
                loginBtn.setText("Memverifikasi...");
                errText.setVisibility(View.GONE);
                executor.execute(new Runnable() {
                    @Override
                    public void run() {
                        final ApiClient.HttpResult res = ApiClient.fetchOrders(candidate);
                        mainHandler.post(new Runnable() {
                            @Override
                            public void run() {
                                loginBtn.setEnabled(true);
                                loginBtn.setText("Masuk & Verifikasi");
                                if (res.isOk()) {
                                    AdminPrefs.setAdminSecret(MainActivity.this, candidate);
                                    parseOrdersAndLogs(res.json);
                                    renderMainShell();
                                    renderActiveTab();
                                } else {
                                    String msg = res.error != null ? res.error : ("Gagal HTTP " + res.code);
                                    errText.setText("Akses ditolak: " + msg);
                                    errText.setVisibility(View.VISIBLE);
                                }
                            }
                        });
                    }
                });
            }
        });

        wrap.addView(card);
        sv.addView(wrap);
        rootContainer.addView(sv, new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
    }

    private void renderMainShell() {
        rootContainer.removeAllViews();
        int hPad = UiStyle.dp(this, 14);
        int vPad = UiStyle.dp(this, 12);

        // Top Header Card
        LinearLayout header = new LinearLayout(this);
        header.setOrientation(LinearLayout.VERTICAL);
        header.setBackgroundColor(UiStyle.BG_CARD);
        header.setPadding(hPad, UiStyle.dp(this, 16), hPad, vPad);

        LinearLayout topRow = new LinearLayout(this);
        topRow.setOrientation(LinearLayout.HORIZONTAL);
        topRow.setGravity(Gravity.CENTER_VERTICAL);

        LinearLayout titleCol = new LinearLayout(this);
        titleCol.setOrientation(LinearLayout.VERTICAL);
        TextView brand = makeText("Pevita Admin", 19, UiStyle.INK, true);
        headerStatusView = makeText("Hemat Kuota · Siap sinkron", 11, UiStyle.INK_MUTED, false);
        titleCol.addView(brand);
        titleCol.addView(headerStatusView);
        LinearLayout.LayoutParams titleLp = new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f);
        topRow.addView(titleCol, titleLp);

        autoRefreshBtn = UiStyle.pill(this, "Auto 30d: OFF", UiStyle.BG_MUTED, UiStyle.INK_MUTED, 11);
        LinearLayout.LayoutParams autoLp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        autoLp.rightMargin = UiStyle.dp(this, 6);
        autoRefreshBtn.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) { toggleAutoRefresh(); }
        });
        topRow.addView(autoRefreshBtn, autoLp);

        TextView refreshBtn = UiStyle.pill(this, "Refresh", UiStyle.INK, UiStyle.WHITE, 11);
        refreshBtn.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) { loadData(false); }
        });
        topRow.addView(refreshBtn);
        header.addView(topRow, UiStyle.matchWrap(0));

        // 5 Main Tabs (Horizontal scrollable so all labels stay crisp)
        HorizontalScrollView tabScroll = new HorizontalScrollView(this);
        tabScroll.setHorizontalScrollBarEnabled(false);
        LinearLayout tabRow = new LinearLayout(this);
        tabRow.setOrientation(LinearLayout.HORIZONTAL);
        tabOrdersBtn = makeTabView("Invoices");
        tabLogsBtn = makeTabView("Mutasi");
        tabVouchersBtn = makeTabView("Voucher");
        tabReviewsBtn = makeTabView("Ulasan");
        tabSettingsBtn = makeTabView("Setting");
        int tabGap = UiStyle.dp(this, 6);
        int tabPadH = UiStyle.dp(this, 14);
        int tabPadV = UiStyle.dp(this, 8);
        TextView[] tabs = new TextView[] {
            tabOrdersBtn, tabLogsBtn, tabVouchersBtn, tabReviewsBtn, tabSettingsBtn
        };
        for (int i = 0; i < tabs.length; i++) {
            tabs[i].setPadding(tabPadH, tabPadV, tabPadH, tabPadV);
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                    ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
            if (i < tabs.length - 1) lp.rightMargin = tabGap;
            tabRow.addView(tabs[i], lp);
        }
        tabOrdersBtn.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) { switchTab("orders"); }
        });
        tabLogsBtn.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) { switchTab("logs"); }
        });
        tabVouchersBtn.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) { switchTab("vouchers"); }
        });
        tabReviewsBtn.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) { switchTab("reviews"); }
        });
        tabSettingsBtn.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) { switchTab("settings"); }
        });
        tabScroll.addView(tabRow);
        header.addView(tabScroll, UiStyle.matchWrap(UiStyle.dp(this, 10)));

        // Search & Filter (shown on Orders tab)
        filterBarRow = new LinearLayout(this);
        filterBarRow.setOrientation(LinearLayout.VERTICAL);

        searchInput = new EditText(this);
        searchInput.setHint("Cari ID PVT, WA, Kota, Nominal...");
        searchInput.setSingleLine(true);
        searchInput.setTextSize(TypedValue.COMPLEX_UNIT_SP, 12.5f);
        searchInput.setTextColor(UiStyle.INK);
        searchInput.setHintTextColor(UiStyle.INK_MUTED);
        searchInput.setBackground(UiStyle.rounded(this, UiStyle.BG_PAGE, UiStyle.BORDER, 1, 99));
        int sp = UiStyle.dp(this, 10);
        searchInput.setPadding(UiStyle.dp(this, 14), sp, UiStyle.dp(this, 14), sp);
        searchInput.addTextChangedListener(new TextWatcher() {
            @Override public void beforeTextChanged(CharSequence s, int start, int count, int after) {}
            @Override public void onTextChanged(CharSequence s, int start, int before, int count) {
                searchQuery = s == null ? "" : s.toString().trim().toLowerCase(Locale.ROOT);
                renderActiveTab();
            }
            @Override public void afterTextChanged(Editable s) {}
        });
        filterBarRow.addView(searchInput, UiStyle.matchWrap(UiStyle.dp(this, 8)));

        HorizontalScrollView chipScroll = new HorizontalScrollView(this);
        chipScroll.setHorizontalScrollBarEnabled(false);
        LinearLayout chipsRow = new LinearLayout(this);
        chipsRow.setOrientation(LinearLayout.HORIZONTAL);
        String[][] filters = {
                {"ACTIVE", "Aktif"},
                {"PENDING", "Pending"},
                {"PAID", "Lunas"},
                {"PROCESSED", "Selesai"},
                {"EXPIRED", "Expired"},
                {"ALL", "Semua"},
        };
        for (final String[] f : filters) {
            TextView chip = UiStyle.pill(this, f[1], UiStyle.BG_MUTED, UiStyle.INK_MUTED, 11);
            chip.setTag(f[0]);
            LinearLayout.LayoutParams cLp = new LinearLayout.LayoutParams(
                    ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
            cLp.rightMargin = UiStyle.dp(this, 6);
            chip.setOnClickListener(new View.OnClickListener() {
                @Override
                public void onClick(View v) {
                    statusFilter = f[0];
                    updateChipStyles(chipsRow);
                    renderActiveTab();
                }
            });
            chipsRow.addView(chip, cLp);
        }
        updateChipStyles(chipsRow);
        chipScroll.addView(chipsRow);
        filterBarRow.addView(chipScroll, UiStyle.matchWrap(UiStyle.dp(this, 8)));
        header.addView(filterBarRow);

        rootContainer.addView(header);

        // Divider
        View div = new View(this);
        div.setBackgroundColor(UiStyle.BORDER);
        rootContainer.addView(div, new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, UiStyle.dp(this, 1)));

        // Scrollable body
        bodyScroll = new ScrollView(this);
        bodyScroll.setFillViewport(true);
        listContainer = new LinearLayout(this);
        listContainer.setOrientation(LinearLayout.VERTICAL);
        listContainer.setPadding(hPad, UiStyle.dp(this, 12), hPad, UiStyle.dp(this, 24));
        bodyScroll.addView(listContainer);
        rootContainer.addView(bodyScroll, new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.MATCH_PARENT, 0, 1f));

        updateTabStyles();
        renderActiveTab();
    }

    private TextView makeTabView(String label) {
        TextView tv = UiStyle.pill(this, label, UiStyle.BG_MUTED, UiStyle.INK_MUTED, 12);
        tv.setPadding(UiStyle.dp(this, 8), UiStyle.dp(this, 8), UiStyle.dp(this, 8), UiStyle.dp(this, 8));
        return tv;
    }

    private void switchTab(String nextTab) {
        currentTab = nextTab;
        filterBarRow.setVisibility("orders".equals(currentTab) ? View.VISIBLE : View.GONE);
        updateTabStyles();
        renderActiveTab();
    }

    private void updateTabStyles() {
        int activeCount = countByStatus("PENDING") + countByStatus("PAID") + countByStatus("QUOTE");
        tabOrdersBtn.setText(activeCount > 0 ? "Aktif · " + activeCount : "Invoices");
        tabLogsBtn.setText("Mutasi · " + logsList.size());
        if (tabVouchersBtn != null) {
            tabVouchersBtn.setText("Voucher · " + vouchersList.size());
        }
        if (tabReviewsBtn != null) {
            tabReviewsBtn.setText("Ulasan · " + reviewsList.size());
        }
        styleTab(tabOrdersBtn, "orders".equals(currentTab));
        styleTab(tabLogsBtn, "logs".equals(currentTab));
        if (tabVouchersBtn != null) styleTab(tabVouchersBtn, "vouchers".equals(currentTab));
        if (tabReviewsBtn != null) styleTab(tabReviewsBtn, "reviews".equals(currentTab));
        styleTab(tabSettingsBtn, "settings".equals(currentTab));
    }

    private void styleTab(TextView tv, boolean active) {
        tv.setBackground(UiStyle.rounded(
                this, active ? UiStyle.INK : UiStyle.BG_MUTED, Color.TRANSPARENT, 0, 99));
        tv.setTextColor(active ? UiStyle.WHITE : UiStyle.INK_MUTED);
    }

    private void updateChipStyles(LinearLayout chipsRow) {
        for (int i = 0; i < chipsRow.getChildCount(); i++) {
            View child = chipsRow.getChildAt(i);
            if (child instanceof TextView) {
                boolean active = statusFilter.equals(child.getTag());
                child.setBackground(UiStyle.rounded(
                        this, active ? UiStyle.LIME : UiStyle.BG_MUTED, Color.TRANSPARENT, 0, 99));
                ((TextView) child).setTextColor(active ? UiStyle.LIME_INK : UiStyle.INK_MUTED);
            }
        }
    }

    private void toggleAutoRefresh() {
        autoRefreshEnabled = !autoRefreshEnabled;
        mainHandler.removeCallbacks(autoRefreshRunnable);
        if (autoRefreshEnabled) {
            autoRefreshBtn.setText("Auto 30d: ON");
            autoRefreshBtn.setBackground(UiStyle.rounded(this, UiStyle.LIME, Color.TRANSPARENT, 0, 99));
            autoRefreshBtn.setTextColor(UiStyle.LIME_INK);
            mainHandler.postDelayed(autoRefreshRunnable, AUTO_REFRESH_INTERVAL_MS);
            Toast.makeText(this, "Auto-refresh aktif hanya saat layar panel terbuka", Toast.LENGTH_SHORT).show();
        } else {
            autoRefreshBtn.setText("Auto 30d: OFF");
            autoRefreshBtn.setBackground(UiStyle.rounded(this, UiStyle.BG_MUTED, Color.TRANSPARENT, 0, 99));
            autoRefreshBtn.setTextColor(UiStyle.INK_MUTED);
        }
    }

    private void loadData(final boolean silent) {
        if (isLoading) return;
        final String secret = AdminPrefs.getAdminSecret(this);
        if (secret.isEmpty()) return;
        isLoading = true;
        if (!silent && headerStatusView != null) {
            headerStatusView.setText("Memuat data dari server...");
        }
        executor.execute(new Runnable() {
            @Override
            public void run() {
                final ApiClient.HttpResult res = ApiClient.fetchOrders(secret);
                mainHandler.post(new Runnable() {
                    @Override
                    public void run() {
                        isLoading = false;
                        if (res.isOk()) {
                            parseOrdersAndLogs(res.json);
                            lastSyncTime = new SimpleDateFormat("HH:mm:ss", Locale.getDefault()).format(new Date());
                            if (headerStatusView != null) {
                                headerStatusView.setText("Update " + lastSyncTime + " · " + ordersList.size() + " order · 0 idle");
                            }
                            updateTabStyles();
                            renderActiveTab();
                        } else {
                            if (res.code == 401) {
                                AdminPrefs.setAdminSecret(MainActivity.this, "");
                                renderLoginScreen("ADMIN_SECRET tidak valid atau kedaluwarsa.");
                                return;
                            }
                            if (!silent) {
                                String msg = res.error != null ? res.error : ("HTTP " + res.code);
                                if (headerStatusView != null) {
                                    headerStatusView.setText("Gagal sync: " + msg);
                                }
                                Toast.makeText(MainActivity.this, "Gagal memuat: " + msg, Toast.LENGTH_SHORT).show();
                            }
                        }
                    }
                });
            }
        });
    }

    private void parseOrdersAndLogs(JSONObject json) {
        ordersList.clear();
        logsList.clear();
        vouchersList.clear();
        reviewsList.clear();
        if (json == null) return;
        JSONArray oArr = json.optJSONArray("orders");
        if (oArr != null) {
            for (int i = 0; i < oArr.length(); i++) {
                JSONObject obj = oArr.optJSONObject(i);
                if (obj != null) ordersList.add(obj);
            }
        }
        JSONArray lArr = json.optJSONArray("webhookLogs");
        if (lArr != null) {
            for (int i = 0; i < lArr.length(); i++) {
                JSONObject obj = lArr.optJSONObject(i);
                if (obj != null) logsList.add(obj);
            }
        }
        JSONArray vArr = json.optJSONArray("vouchers");
        if (vArr != null) {
            for (int i = 0; i < vArr.length(); i++) {
                JSONObject obj = vArr.optJSONObject(i);
                if (obj != null) vouchersList.add(obj);
            }
        }
        JSONArray rArr = json.optJSONArray("reviews");
        if (rArr != null) {
            for (int i = 0; i < rArr.length(); i++) {
                JSONObject obj = rArr.optJSONObject(i);
                if (obj != null) reviewsList.add(obj);
            }
        }
    }

    private int countByStatus(String status) {
        int c = 0;
        for (JSONObject o : ordersList) {
            if (status.equalsIgnoreCase(effectiveStatus(o))) c++;
        }
        return c;
    }

    private String effectiveStatus(JSONObject o) {
        String raw = o.optString("status", "PENDING");
        if ("PENDING".equals(raw)) {
            String exp = o.optString("expires_at", "");
            long expMs = parseIsoMillis(exp);
            if (expMs > 0 && expMs <= System.currentTimeMillis()) {
                return "EXPIRED";
            }
        }
        return raw;
    }

    private void renderActiveTab() {
        if (listContainer == null) return;
        listContainer.removeAllViews();
        if ("orders".equals(currentTab)) {
            renderOrdersTab();
        } else if ("logs".equals(currentTab)) {
            renderLogsTab();
        } else if ("vouchers".equals(currentTab)) {
            renderVouchersTab();
        } else if ("reviews".equals(currentTab)) {
            renderReviewsTab();
        } else {
            renderSettingsTab();
        }
    }

    private void renderOrdersTab() {
        List<JSONObject> filtered = new ArrayList<>();
        for (JSONObject o : ordersList) {
            String st = effectiveStatus(o);
            if ("ACTIVE".equals(statusFilter)) {
                if (!"PENDING".equals(st) && !"PAID".equals(st) && !"QUOTE".equals(st)) continue;
            } else if (!"ALL".equals(statusFilter) && !statusFilter.equals(st)) {
                continue;
            }
            if (!searchQuery.isEmpty()) {
                String hay = (o.optString("order_id") + " "
                        + o.optString("buyer_contact") + " "
                        + o.optString("township_target") + " "
                        + o.optInt("pay_amount", 0)).toLowerCase(Locale.ROOT);
                if (!hay.contains(searchQuery)) continue;
            }
            filtered.add(o);
        }

        if (("EXPIRED".equals(statusFilter) || "PROCESSED".equals(statusFilter)) && !filtered.isEmpty()) {
            final String mode = "EXPIRED".equals(statusFilter) ? "EXPIRED" : "PROCESSED";
            String label = "EXPIRED".equals(mode) ? "Bersihkan Semua Expired" : "Bersihkan Semua Selesai";
            TextView cleanBtn = UiStyle.pill(this, label, UiStyle.ST_ERR_BG, UiStyle.ST_ERR_FG, 12);
            cleanBtn.setPadding(UiStyle.dp(this, 12), UiStyle.dp(this, 10), UiStyle.dp(this, 12), UiStyle.dp(this, 10));
            cleanBtn.setOnClickListener(new View.OnClickListener() {
                @Override
                public void onClick(View v) { confirmBulkCleanup(mode); }
            });
            listContainer.addView(cleanBtn, UiStyle.matchWrap(0));
        }

        if (filtered.isEmpty()) {
            String emptyTitle = "ACTIVE".equals(statusFilter)
                    ? "Antrean aktif kosong"
                    : "Belum ada invoice di filter ini";
            String emptyDesc = "ACTIVE".equals(statusFilter)
                    ? "Semua orderan aktif sudah diproses. Cek tab Selesai/Semua untuk arsip 24 jam terakhir, atau tekan Refresh."
                    : "Tekan Refresh di atas untuk memuat ulang data terbaru dari D1.";
            listContainer.addView(emptyCard(emptyTitle, emptyDesc), UiStyle.matchWrap(UiStyle.dp(this, 6)));
            return;
        }

        for (final JSONObject o : filtered) {
            listContainer.addView(buildOrderCard(o), UiStyle.matchWrap(UiStyle.dp(this, 10)));
        }
    }

    private View buildOrderCard(final JSONObject o) {
        final String orderId = o.optString("order_id", "-");
        final String status = effectiveStatus(o);
        int baseAmt = o.optInt("base_amount", 0);
        int uniqueCode = o.optInt("unique_code", 0);
        final int payAmt = o.optInt("pay_amount", 0);
        final String contact = o.optString("buyer_contact", "-");
        final String target = o.optString("township_target", "-");
        String payName = o.optString("payment_method_name", "QRIS");
        String payer = o.optString("payer_sender", "");
        String note = o.optString("note", "");
        String createdAt = formatIsoLocal(o.optString("created_at", ""));
        String paidAt = formatIsoLocal(o.optString("paid_at", ""));

        LinearLayout card = new LinearLayout(this);
        card.setOrientation(LinearLayout.VERTICAL);
        card.setBackground(UiStyle.rounded(this, UiStyle.BG_CARD, UiStyle.BORDER, 1, 18));
        int cp = UiStyle.dp(this, 14);
        card.setPadding(cp, cp, cp, cp);

        // Header row: Order ID + Status badge
        LinearLayout top = new LinearLayout(this);
        top.setOrientation(LinearLayout.HORIZONTAL);
        top.setGravity(Gravity.CENTER_VERTICAL);
        TextView idTv = makeText(orderId, 14, UiStyle.INK, true);
        idTv.setTypeface(Typeface.MONOSPACE, Typeface.BOLD);
        top.addView(idTv, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));
        top.addView(buildStatusPill(status));
        card.addView(top);

        // Amount & Timing
        String amtLine = formatRupiah(payAmt) + (uniqueCode > 0
                ? "  (Subtotal " + formatRupiah(baseAmt) + " + kode " + uniqueCode + ")"
                : "");
        card.addView(makeText(amtLine, 15, UiStyle.INK, true), UiStyle.matchWrap(UiStyle.dp(this, 6)));

        String meta = createdAt + " · " + payName;
        if (!paidAt.isEmpty()) {
            meta += " · Lunas " + paidAt + (payer.isEmpty() ? "" : " via " + payer);
        }
        card.addView(makeText(meta, 11.5f, UiStyle.INK_MUTED, false), UiStyle.matchWrap(UiStyle.dp(this, 3)));

        // Target + WA Box
        LinearLayout infoBox = new LinearLayout(this);
        infoBox.setOrientation(LinearLayout.VERTICAL);
        infoBox.setBackground(UiStyle.rounded(this, UiStyle.BG_PAGE, UiStyle.BORDER, 1, 12));
        int bp = UiStyle.dp(this, 10);
        infoBox.setPadding(bp, bp, bp, bp);
        infoBox.addView(makeText("Kota / Target: " + target, 12, UiStyle.INK, true));
        infoBox.addView(makeText("WhatsApp: " + contact, 12, UiStyle.INK, false), UiStyle.matchWrap(UiStyle.dp(this, 2)));

        String itemsSummary = formatItemsSummary(o.optString("items_json", "[]"));
        if (!itemsSummary.isEmpty()) {
            infoBox.addView(makeText(itemsSummary, 11.5f, UiStyle.INK_MUTED, false), UiStyle.matchWrap(UiStyle.dp(this, 5)));
        }
        if (!note.isEmpty() && !"null".equals(note)) {
            infoBox.addView(makeText("Catatan: " + note, 11.5f, UiStyle.COBALT, true), UiStyle.matchWrap(UiStyle.dp(this, 4)));
        }
        card.addView(infoBox, UiStyle.matchWrap(UiStyle.dp(this, 8)));

        // Action Buttons Row
        LinearLayout actions = new LinearLayout(this);
        actions.setOrientation(LinearLayout.HORIZONTAL);
        actions.setGravity(Gravity.CENTER_VERTICAL);

        if (!"PAID".equals(status) && !"PROCESSED".equals(status)) {
            TextView accBtn = UiStyle.pill(this, "ACC Lunas", UiStyle.ST_PAID_BG, UiStyle.ST_PAID_FG, 12);
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, UiStyle.dp(this, 36), 1f);
            lp.rightMargin = UiStyle.dp(this, 6);
            accBtn.setOnClickListener(new View.OnClickListener() {
                @Override
                public void onClick(View v) { confirmStatusChange(orderId, payAmt, "PAID", "ACC Lunas"); }
            });
            actions.addView(accBtn, lp);
        }

        if (!"PROCESSED".equals(status)) {
            TextView procBtn = UiStyle.pill(this, "Selesai", UiStyle.LIME, UiStyle.LIME_INK, 12);
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(0, UiStyle.dp(this, 36), 1f);
            lp.rightMargin = UiStyle.dp(this, 6);
            procBtn.setOnClickListener(new View.OnClickListener() {
                @Override
                public void onClick(View v) { confirmStatusChange(orderId, payAmt, "PROCESSED", "Tandai Selesai"); }
            });
            actions.addView(procBtn, lp);
        }

        TextView waBtn = UiStyle.pill(this, "Chat WA", UiStyle.INK, UiStyle.WHITE, 12);
        LinearLayout.LayoutParams waLp = new LinearLayout.LayoutParams(0, UiStyle.dp(this, 36), 1f);
        waLp.rightMargin = UiStyle.dp(this, 6);
        waBtn.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) { openWhatsApp(contact, orderId, status, payAmt, target); }
        });
        actions.addView(waBtn, waLp);

        TextView delBtn = UiStyle.pill(this, "Hapus", UiStyle.ST_ERR_BG, UiStyle.ST_ERR_FG, 12);
        LinearLayout.LayoutParams delLp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, UiStyle.dp(this, 36));
        delBtn.setPadding(UiStyle.dp(this, 12), 0, UiStyle.dp(this, 12), 0);
        delBtn.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) { confirmDeleteOrder(orderId, payAmt); }
        });
        actions.addView(delBtn, delLp);

        card.addView(actions, UiStyle.matchWrap(UiStyle.dp(this, 10)));
        return card;
    }

    private void confirmDeleteOrder(final String orderId, int payAmt) {
        new AlertDialog.Builder(this)
                .setTitle("Hapus Invoice " + orderId + "?")
                .setMessage("Nominal: " + formatRupiah(payAmt) + "\nData invoice akan dihapus permanen dari D1 sekarang juga.")
                .setNegativeButton("Batal", null)
                .setPositiveButton("Hapus Permanen", new android.content.DialogInterface.OnClickListener() {
                    @Override
                    public void onClick(android.content.DialogInterface d, int w) {
                        final String secret = AdminPrefs.getAdminSecret(MainActivity.this);
                        executor.execute(new Runnable() {
                            @Override
                            public void run() {
                                final ApiClient.HttpResult res = ApiClient.deleteOrder(secret, orderId);
                                mainHandler.post(new Runnable() {
                                    @Override
                                    public void run() {
                                        if (res.isOk()) {
                                            Toast.makeText(MainActivity.this, "Terhapus: " + orderId, Toast.LENGTH_SHORT).show();
                                            loadData(true);
                                        } else {
                                            Toast.makeText(MainActivity.this, "Gagal: " + (res.error != null ? res.error : res.code), Toast.LENGTH_LONG).show();
                                        }
                                    }
                                });
                            }
                        });
                    }
                })
                .show();
    }

    private void confirmBulkCleanup(final String mode) {
        String title = "EXPIRED".equals(mode) ? "Bersihkan Semua Expired?" : "Bersihkan Semua Selesai?";
        String msg = "EXPIRED".equals(mode)
                ? "Semua invoice berstatus EXPIRED akan dihapus permanen dari D1."
                : "Semua invoice berstatus SELESAI akan dihapus permanen dari D1.";
        new AlertDialog.Builder(this)
                .setTitle(title)
                .setMessage(msg)
                .setNegativeButton("Batal", null)
                .setPositiveButton("Ya, Bersihkan", new android.content.DialogInterface.OnClickListener() {
                    @Override
                    public void onClick(android.content.DialogInterface d, int w) {
                        final String secret = AdminPrefs.getAdminSecret(MainActivity.this);
                        executor.execute(new Runnable() {
                            @Override
                            public void run() {
                                final ApiClient.HttpResult res = ApiClient.cleanupOrders(secret, mode);
                                mainHandler.post(new Runnable() {
                                    @Override
                                    public void run() {
                                        if (res.isOk()) {
                                            int deleted = res.json != null ? res.json.optInt("deleted", 0) : 0;
                                            Toast.makeText(MainActivity.this, deleted + " invoice dibersihkan", Toast.LENGTH_SHORT).show();
                                            loadData(true);
                                        } else {
                                            Toast.makeText(MainActivity.this, "Gagal: " + (res.error != null ? res.error : res.code), Toast.LENGTH_LONG).show();
                                        }
                                    }
                                });
                            }
                        });
                    }
                })
                .show();
    }

    private void confirmStatusChange(
            final String orderId, int payAmt, final String nextStatus, String label) {
        new AlertDialog.Builder(this)
                .setTitle(label + " (" + orderId + ")?")
                .setMessage("Nominal: " + formatRupiah(payAmt) + "\nStatus invoice di D1 akan diubah menjadi " + nextStatus + ".")
                .setNegativeButton("Batal", null)
                .setPositiveButton("Ya, Simpan", new android.content.DialogInterface.OnClickListener() {
                    @Override
                    public void onClick(android.content.DialogInterface d, int w) {
                        final String secret = AdminPrefs.getAdminSecret(MainActivity.this);
                        executor.execute(new Runnable() {
                            @Override
                            public void run() {
                                final ApiClient.HttpResult res = ApiClient.updateOrderStatus(secret, orderId, nextStatus);
                                mainHandler.post(new Runnable() {
                                    @Override
                                    public void run() {
                                        if (res.isOk()) {
                                            Toast.makeText(MainActivity.this, orderId + " -> " + nextStatus, Toast.LENGTH_SHORT).show();
                                            loadData(true);
                                        } else {
                                            Toast.makeText(MainActivity.this, "Gagal: " + (res.error != null ? res.error : res.code), Toast.LENGTH_LONG).show();
                                        }
                                    }
                                });
                            }
                        });
                    }
                })
                .show();
    }

    private void openWhatsApp(String rawPhone, String orderId, String status, int payAmt, String target) {
        String digits = rawPhone.replaceAll("[^0-9]", "");
        if (digits.startsWith("0")) {
            digits = "62" + digits.substring(1);
        }
        if (digits.isEmpty()) {
            Toast.makeText(this, "Nomor WA tidak valid", Toast.LENGTH_SHORT).show();
            return;
        }
        String msg = "Halo kak! Konfirmasi pesanan *" + orderId + "* (" + target + ") sebesar *"
                + formatRupiah(payAmt) + "* berstatus *" + status + "*. Terima kasih!";
        try {
            String url = "https://wa.me/" + digits + "?text=" + URLEncoder.encode(msg, "UTF-8");
            startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
        } catch (Exception e) {
            Toast.makeText(this, "Tidak bisa membuka WhatsApp", Toast.LENGTH_SHORT).show();
        }
    }

    private void renderLogsTab() {
        if (logsList.isEmpty()) {
            listContainer.addView(emptyCard("Belum ada mutasi webhook DANA",
                    "Semua notifikasi yang masuk ke /webhook/dana (MATCHED maupun UNMATCHED) akan tampil di sini."));
            return;
        }

        for (JSONObject log : logsList) {
            LinearLayout card = new LinearLayout(this);
            card.setOrientation(LinearLayout.VERTICAL);
            card.setBackground(UiStyle.rounded(this, UiStyle.BG_CARD, UiStyle.BORDER, 1, 16));
            int cp = UiStyle.dp(this, 12);
            card.setPadding(cp, cp, cp, cp);

            String matched = log.optString("matched_order_id", "-");
            String source = log.optString("source", "dana");
            int amount = log.optInt("amount", 0);
            String raw = log.optString("raw_text", "");
            String ts = formatIsoLocal(log.optString("created_at", ""));

            LinearLayout top = new LinearLayout(this);
            top.setOrientation(LinearLayout.HORIZONTAL);
            top.setGravity(Gravity.CENTER_VERTICAL);
            String amtText = amount > 0 ? formatRupiah(amount) : "Tanpa Nominal";
            top.addView(makeText(amtText, 14, UiStyle.INK, true),
                    new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));

            boolean isOkMatch = matched.startsWith("PVT-");
            int bg = isOkMatch ? UiStyle.ST_PAID_BG : ("UNMATCHED".equals(matched) ? UiStyle.ST_ERR_BG : UiStyle.ST_EXP_BG);
            int fg = isOkMatch ? UiStyle.ST_PAID_FG : ("UNMATCHED".equals(matched) ? UiStyle.ST_ERR_FG : UiStyle.ST_EXP_FG);
            top.addView(UiStyle.pill(this, matched, bg, fg, 10));
            card.addView(top);

            card.addView(makeText(ts + " · " + source, 11, UiStyle.INK_MUTED, false), UiStyle.matchWrap(UiStyle.dp(this, 3)));
            card.addView(makeText(raw, 12, UiStyle.INK, false), UiStyle.matchWrap(UiStyle.dp(this, 6)));

            listContainer.addView(card, UiStyle.matchWrap(UiStyle.dp(this, 8)));
        }
    }

    private void renderVouchersTab() {
        int cp = UiStyle.dp(this, 14);

        // Card 1: Create / Update Voucher Form
        LinearLayout formCard = new LinearLayout(this);
        formCard.setOrientation(LinearLayout.VERTICAL);
        formCard.setBackground(UiStyle.rounded(this, UiStyle.BG_CARD, UiStyle.BORDER, 1, 18));
        formCard.setPadding(cp, cp, cp, cp);
        formCard.addView(makeText("Buat / Update Voucher Promo", 14.5f, UiStyle.INK, true));

        formCard.addView(makeText("Kode Voucher", 11.5f, UiStyle.INK_MUTED, true), UiStyle.matchWrap(UiStyle.dp(this, 10)));
        final EditText codeInput = makeVoucherEditText("Contoh: PEVITA10", InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_CAP_CHARACTERS);
        formCard.addView(codeInput, UiStyle.matchWrap(UiStyle.dp(this, 4)));

        formCard.addView(makeText("Tipe Diskon", 11.5f, UiStyle.INK_MUTED, true), UiStyle.matchWrap(UiStyle.dp(this, 10)));
        LinearLayout typeRow = new LinearLayout(this);
        typeRow.setOrientation(LinearLayout.HORIZONTAL);
        final TextView nomPill = UiStyle.pill(
                this,
                "Potongan Rp",
                "nominal".equals(voucherFormType) ? UiStyle.INK : UiStyle.BG_MUTED,
                "nominal".equals(voucherFormType) ? UiStyle.WHITE : UiStyle.INK_MUTED,
                11.5f);
        final TextView pctPill = UiStyle.pill(
                this,
                "Diskon %",
                "percent".equals(voucherFormType) ? UiStyle.INK : UiStyle.BG_MUTED,
                "percent".equals(voucherFormType) ? UiStyle.WHITE : UiStyle.INK_MUTED,
                11.5f);
        LinearLayout.LayoutParams tp1 = new LinearLayout.LayoutParams(0, UiStyle.dp(this, 36), 1f);
        tp1.rightMargin = UiStyle.dp(this, 6);
        LinearLayout.LayoutParams tp2 = new LinearLayout.LayoutParams(0, UiStyle.dp(this, 36), 1f);
        typeRow.addView(nomPill, tp1);
        typeRow.addView(pctPill, tp2);
        formCard.addView(typeRow, UiStyle.matchWrap(UiStyle.dp(this, 4)));

        final TextView valueLabel = makeText(
                "nominal".equals(voucherFormType) ? "Nominal Potongan (Rp)" : "Persen Diskon (%)",
                11.5f, UiStyle.INK_MUTED, true);
        formCard.addView(valueLabel, UiStyle.matchWrap(UiStyle.dp(this, 10)));
        final EditText valueInput = makeVoucherEditText(
                "nominal".equals(voucherFormType) ? "Contoh: 5000 (diskon Rp 5.000)" : "Isi angka 1-90 (contoh: 50 untuk 50%)",
                InputType.TYPE_CLASS_NUMBER);
        formCard.addView(valueInput, UiStyle.matchWrap(UiStyle.dp(this, 4)));

        LinearLayout numRow = new LinearLayout(this);
        numRow.setOrientation(LinearLayout.HORIZONTAL);

        LinearLayout minCol = new LinearLayout(this);
        minCol.setOrientation(LinearLayout.VERTICAL);
        minCol.addView(makeText("Min. Belanja (Rp)", 11.5f, UiStyle.INK_MUTED, true));
        final EditText minInput = makeVoucherEditText("0 = bebas", InputType.TYPE_CLASS_NUMBER);
        minCol.addView(minInput, UiStyle.matchWrap(UiStyle.dp(this, 4)));

        LinearLayout quotaCol = new LinearLayout(this);
        quotaCol.setOrientation(LinearLayout.VERTICAL);
        quotaCol.addView(makeText("Kuota Pakai", 11.5f, UiStyle.INK_MUTED, true));
        final EditText quotaInput = makeVoucherEditText("Default: 50", InputType.TYPE_CLASS_NUMBER);
        quotaCol.addView(quotaInput, UiStyle.matchWrap(UiStyle.dp(this, 4)));

        LinearLayout.LayoutParams np1 = new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f);
        np1.rightMargin = UiStyle.dp(this, 8);
        LinearLayout.LayoutParams np2 = new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f);
        numRow.addView(minCol, np1);
        numRow.addView(quotaCol, np2);
        formCard.addView(numRow, UiStyle.matchWrap(UiStyle.dp(this, 10)));

        final LinearLayout maxCapGroup = new LinearLayout(this);
        maxCapGroup.setOrientation(LinearLayout.VERTICAL);
        maxCapGroup.addView(makeText("Batas Maks Potongan (Rp, 0 = tanpa batas)", 11.5f, UiStyle.INK_MUTED, true));
        final EditText maxInput = makeVoucherEditText("0 = tanpa batas (atau misal: 25000)", InputType.TYPE_CLASS_NUMBER);
        maxCapGroup.addView(maxInput, UiStyle.matchWrap(UiStyle.dp(this, 4)));
        maxCapGroup.addView(makeText(
                "Catatan: Isi 0 agar diskon % penuh tanpa batas rupiah, atau isi batas dalam Rupiah (contoh 25000 = maks Rp 25.000).",
                11, UiStyle.INK_MUTED, false), UiStyle.matchWrap(UiStyle.dp(this, 4)));
        maxCapGroup.setVisibility("percent".equals(voucherFormType) ? View.VISIBLE : View.GONE);
        formCard.addView(maxCapGroup, UiStyle.matchWrap(UiStyle.dp(this, 10)));

        final Runnable syncVoucherTypeUi = new Runnable() {
            @Override
            public void run() {
                boolean isPct = "percent".equals(voucherFormType);
                pctPill.setBackground(UiStyle.rounded(MainActivity.this, isPct ? UiStyle.INK : UiStyle.BG_MUTED, Color.TRANSPARENT, 0, 99));
                pctPill.setTextColor(isPct ? UiStyle.WHITE : UiStyle.INK_MUTED);
                nomPill.setBackground(UiStyle.rounded(MainActivity.this, isPct ? UiStyle.BG_MUTED : UiStyle.INK, Color.TRANSPARENT, 0, 99));
                nomPill.setTextColor(isPct ? UiStyle.INK_MUTED : UiStyle.WHITE);
                valueLabel.setText(isPct ? "Persen Diskon (%)" : "Nominal Potongan (Rp)");
                valueInput.setHint(isPct ? "Isi angka 1-90 (contoh: 50 untuk 50%)" : "Contoh: 5000 (diskon Rp 5.000)");
                maxCapGroup.setVisibility(isPct ? View.VISIBLE : View.GONE);
            }
        };

        nomPill.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                voucherFormType = "nominal";
                syncVoucherTypeUi.run();
            }
        });
        pctPill.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                voucherFormType = "percent";
                syncVoucherTypeUi.run();
            }
        });

        TextView saveVoucherBtn = UiStyle.pill(this, "Simpan Voucher", UiStyle.COBALT, UiStyle.WHITE, 12.5f);
        saveVoucherBtn.setPadding(cp, UiStyle.dp(this, 10), cp, UiStyle.dp(this, 10));
        saveVoucherBtn.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                final String code = codeInput.getText().toString().trim().toUpperCase(Locale.ROOT);
                final int val = parseIntSafe(valueInput.getText().toString(), 0);
                final int minOrder = parseIntSafe(minInput.getText().toString(), 0);
                final int maxDiscount = "percent".equals(voucherFormType)
                        ? parseIntSafe(maxInput.getText().toString(), 0)
                        : 0;
                final int quota = Math.max(1, parseIntSafe(quotaInput.getText().toString(), 50));
                if (code.length() < 3 || val <= 0) {
                    Toast.makeText(MainActivity.this, "Isi kode min 3 huruf & nilai diskon > 0", Toast.LENGTH_SHORT).show();
                    return;
                }
                if ("percent".equals(voucherFormType) && val > 90) {
                    Toast.makeText(MainActivity.this, "Persen diskon maksimal 90%", Toast.LENGTH_SHORT).show();
                    return;
                }
                final String secret = AdminPrefs.getAdminSecret(MainActivity.this);
                final String typeCopy = voucherFormType;
                executor.execute(new Runnable() {
                    @Override
                    public void run() {
                        final ApiClient.HttpResult res = ApiClient.saveVoucher(secret, code, typeCopy, val, minOrder, maxDiscount, quota);
                        mainHandler.post(new Runnable() {
                            @Override
                            public void run() {
                                if (res.isOk()) {
                                    Toast.makeText(MainActivity.this, "Voucher " + code + " tersimpan", Toast.LENGTH_SHORT).show();
                                    loadData(true);
                                } else {
                                    Toast.makeText(MainActivity.this, "Gagal: " + (res.error != null ? res.error : res.code), Toast.LENGTH_LONG).show();
                                }
                            }
                        });
                    }
                });
            }
        });
        formCard.addView(saveVoucherBtn, UiStyle.matchWrap(UiStyle.dp(this, 10)));
        listContainer.addView(formCard, UiStyle.matchWrap(0));

        if (vouchersList.isEmpty()) {
            listContainer.addView(emptyCard("Belum ada voucher promo",
                    "Buat kode voucher pertama di form atas (misal PEVITA10)."), UiStyle.matchWrap(UiStyle.dp(this, 10)));
            return;
        }

        for (final JSONObject vc : vouchersList) {
            final String code = vc.optString("code", "");
            final String type = vc.optString("type", "nominal");
            final int val = vc.optInt("value", 0);
            final int minOrder = vc.optInt("min_order", 0);
            final int maxDiscount = vc.optInt("max_discount", 0);
            final int quota = vc.optInt("quota", 0);
            final int used = vc.optInt("used", 0);
            final boolean isActive = vc.optInt("active", 1) == 1;

            LinearLayout card = new LinearLayout(this);
            card.setOrientation(LinearLayout.VERTICAL);
            card.setBackground(UiStyle.rounded(this, UiStyle.BG_CARD, UiStyle.BORDER, 1, 16));
            card.setPadding(cp, cp, cp, cp);

            LinearLayout top = new LinearLayout(this);
            top.setOrientation(LinearLayout.HORIZONTAL);
            top.setGravity(Gravity.CENTER_VERTICAL);
            top.addView(makeText(code, 14.5f, UiStyle.INK, true),
                    new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));
            top.addView(UiStyle.pill(
                    this,
                    isActive ? "AKTIF" : "NONAKTIF",
                    isActive ? UiStyle.ST_PAID_BG : UiStyle.ST_EXP_BG,
                    isActive ? UiStyle.ST_PAID_FG : UiStyle.ST_EXP_FG,
                    10));
            card.addView(top);

            String discDesc = "percent".equals(type)
                    ? val + "%" + (maxDiscount > 0 ? " (maks potongan " + formatRupiah(maxDiscount) + ")" : " (tanpa batas potongan)")
                    : "Potongan " + formatRupiah(val);
            card.addView(makeText(
                    "Diskon: " + discDesc + " · Terpakai: " + used + "/" + quota + " · Min: " + (minOrder > 0 ? formatRupiah(minOrder) : "Bebas"),
                    12, UiStyle.INK_MUTED, false), UiStyle.matchWrap(UiStyle.dp(this, 6)));

            LinearLayout btnRow = new LinearLayout(this);
            btnRow.setOrientation(LinearLayout.HORIZONTAL);

            TextView editBtn = UiStyle.pill(this, "Edit", UiStyle.BG_MUTED, UiStyle.INK, 11.5f);
            LinearLayout.LayoutParams bp0 = new LinearLayout.LayoutParams(0, UiStyle.dp(this, 36), 0.85f);
            bp0.rightMargin = UiStyle.dp(this, 6);
            editBtn.setOnClickListener(new View.OnClickListener() {
                @Override
                public void onClick(View v) {
                    codeInput.setText(code);
                    voucherFormType = "percent".equals(type) ? "percent" : "nominal";
                    syncVoucherTypeUi.run();
                    valueInput.setText(String.valueOf(val));
                    minInput.setText(String.valueOf(minOrder));
                    maxInput.setText(String.valueOf(maxDiscount));
                    quotaInput.setText(String.valueOf(quota));
                    if (bodyScroll != null) {
                        bodyScroll.smoothScrollTo(0, 0);
                    }
                    Toast.makeText(MainActivity.this, "Data " + code + " dimuat ke form atas", Toast.LENGTH_SHORT).show();
                }
            });
            btnRow.addView(editBtn, bp0);

            TextView toggleBtn = UiStyle.pill(
                    this,
                    isActive ? "Nonaktifkan" : "Aktifkan",
                    isActive ? UiStyle.ST_PENDING_BG : UiStyle.ST_PAID_BG,
                    isActive ? UiStyle.ST_PENDING_FG : UiStyle.ST_PAID_FG,
                    11.5f);
            LinearLayout.LayoutParams bp1 = new LinearLayout.LayoutParams(0, UiStyle.dp(this, 36), 1.15f);
            bp1.rightMargin = UiStyle.dp(this, 6);
            toggleBtn.setOnClickListener(new View.OnClickListener() {
                @Override
                public void onClick(View v) {
                    final String secret = AdminPrefs.getAdminSecret(MainActivity.this);
                    executor.execute(new Runnable() {
                        @Override
                        public void run() {
                            final ApiClient.HttpResult res = ApiClient.toggleVoucher(secret, code, !isActive);
                            mainHandler.post(new Runnable() {
                                @Override
                                public void run() {
                                    if (res.isOk()) loadData(true);
                                    else Toast.makeText(MainActivity.this, "Gagal ubah status voucher", Toast.LENGTH_SHORT).show();
                                }
                            });
                        }
                    });
                }
            });
            btnRow.addView(toggleBtn, bp1);

            TextView delBtn = UiStyle.pill(this, "Hapus", UiStyle.ST_ERR_BG, UiStyle.ST_ERR_FG, 11.5f);
            LinearLayout.LayoutParams bp2 = new LinearLayout.LayoutParams(0, UiStyle.dp(this, 36), 1f);
            delBtn.setOnClickListener(new View.OnClickListener() {
                @Override
                public void onClick(View v) {
                    new AlertDialog.Builder(MainActivity.this)
                            .setTitle("Hapus Voucher " + code + "?")
                            .setNegativeButton("Batal", null)
                            .setPositiveButton("Hapus", new android.content.DialogInterface.OnClickListener() {
                                @Override
                                public void onClick(android.content.DialogInterface d, int w) {
                                    final String secret = AdminPrefs.getAdminSecret(MainActivity.this);
                                    executor.execute(new Runnable() {
                                        @Override
                                        public void run() {
                                            final ApiClient.HttpResult res = ApiClient.deleteVoucher(secret, code);
                                            mainHandler.post(new Runnable() {
                                                @Override
                                                public void run() {
                                                    if (res.isOk()) loadData(true);
                                                    else Toast.makeText(MainActivity.this, "Gagal hapus voucher", Toast.LENGTH_SHORT).show();
                                                }
                                            });
                                        }
                                    });
                                }
                            })
                            .show();
                }
            });
            btnRow.addView(delBtn, bp2);
            card.addView(btnRow, UiStyle.matchWrap(UiStyle.dp(this, 10)));

            listContainer.addView(card, UiStyle.matchWrap(UiStyle.dp(this, 8)));
        }
    }

    private void renderReviewsTab() {
        if (reviewsList.isEmpty()) {
            listContainer.addView(emptyCard("Belum ada ulasan pembeli",
                    "Ulasan terverifikasi yang dikirim pembeli setelah invoice Lunas/Selesai akan tampil di sini."));
            return;
        }

        int cp = UiStyle.dp(this, 14);
        int visibleCount = 0;
        double starSum = 0;
        for (JSONObject rv : reviewsList) {
            if (rv.optInt("visible", 1) == 1) {
                visibleCount++;
                starSum += rv.optInt("stars", 5);
            }
        }
        String avgStr = visibleCount > 0 ? String.format(Locale.US, "%.1f", starSum / visibleCount) : "0.0";
        LinearLayout statCard = new LinearLayout(this);
        statCard.setOrientation(LinearLayout.VERTICAL);
        statCard.setBackground(UiStyle.rounded(this, UiStyle.BG_CARD, UiStyle.BORDER, 1, 16));
        statCard.setPadding(cp, cp, cp, cp);
        statCard.addView(makeText("Ringkasan Rating Publik: " + avgStr + " / 5.0 ★", 14, UiStyle.INK, true));
        statCard.addView(makeText(visibleCount + " tampil · " + reviewsList.size() + " total ulasan masuk", 12, UiStyle.INK_MUTED, false),
                UiStyle.matchWrap(UiStyle.dp(this, 4)));
        listContainer.addView(statCard, UiStyle.matchWrap(0));

        for (final JSONObject rv : reviewsList) {
            final int id = rv.optInt("id", 0);
            final String orderId = rv.optString("order_id", "-");
            final String name = rv.optString("display_name", "-");
            final String itemSummary = rv.optString("item_summary", "-");
            final int stars = rv.optInt("stars", 5);
            final String comment = rv.optString("comment", "");
            final boolean isVisible = rv.optInt("visible", 1) == 1;
            final String ts = formatIsoLocal(rv.optString("created_at", ""));

            LinearLayout card = new LinearLayout(this);
            card.setOrientation(LinearLayout.VERTICAL);
            card.setBackground(UiStyle.rounded(this, UiStyle.BG_CARD, UiStyle.BORDER, 1, 16));
            card.setPadding(cp, cp, cp, cp);

            LinearLayout top = new LinearLayout(this);
            top.setOrientation(LinearLayout.HORIZONTAL);
            top.setGravity(Gravity.CENTER_VERTICAL);
            top.addView(makeText(name + " · " + stars + "★", 14, UiStyle.INK, true),
                    new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));
            top.addView(UiStyle.pill(
                    this,
                    isVisible ? "TAMPIL" : "DISEMBUNYIKAN",
                    isVisible ? UiStyle.ST_PAID_BG : UiStyle.ST_EXP_BG,
                    isVisible ? UiStyle.ST_PAID_FG : UiStyle.ST_EXP_FG,
                    10));
            card.addView(top);

            card.addView(makeText(orderId + " · " + ts + " · " + itemSummary, 11, UiStyle.INK_MUTED, false),
                    UiStyle.matchWrap(UiStyle.dp(this, 4)));
            card.addView(makeText("\"" + comment + "\"", 12.5f, UiStyle.INK, false),
                    UiStyle.matchWrap(UiStyle.dp(this, 6)));

            LinearLayout btnRow = new LinearLayout(this);
            btnRow.setOrientation(LinearLayout.HORIZONTAL);
            TextView toggleBtn = UiStyle.pill(
                    this,
                    isVisible ? "Sembunyikan" : "Tampilkan",
                    isVisible ? UiStyle.ST_PENDING_BG : UiStyle.ST_PAID_BG,
                    isVisible ? UiStyle.ST_PENDING_FG : UiStyle.ST_PAID_FG,
                    11.5f);
            LinearLayout.LayoutParams bp1 = new LinearLayout.LayoutParams(0, UiStyle.dp(this, 36), 1f);
            bp1.rightMargin = UiStyle.dp(this, 8);
            toggleBtn.setOnClickListener(new View.OnClickListener() {
                @Override
                public void onClick(View v) {
                    final String secret = AdminPrefs.getAdminSecret(MainActivity.this);
                    executor.execute(new Runnable() {
                        @Override
                        public void run() {
                            final ApiClient.HttpResult res = ApiClient.toggleReview(secret, id, !isVisible);
                            mainHandler.post(new Runnable() {
                                @Override
                                public void run() {
                                    if (res.isOk()) loadData(true);
                                    else Toast.makeText(MainActivity.this, "Gagal update visibilitas ulasan", Toast.LENGTH_SHORT).show();
                                }
                            });
                        }
                    });
                }
            });
            btnRow.addView(toggleBtn, bp1);

            TextView delBtn = UiStyle.pill(this, "Hapus", UiStyle.ST_ERR_BG, UiStyle.ST_ERR_FG, 11.5f);
            LinearLayout.LayoutParams bp2 = new LinearLayout.LayoutParams(0, UiStyle.dp(this, 36), 1f);
            delBtn.setOnClickListener(new View.OnClickListener() {
                @Override
                public void onClick(View v) {
                    new AlertDialog.Builder(MainActivity.this)
                            .setTitle("Hapus Ulasan dari " + name + "?")
                            .setNegativeButton("Batal", null)
                            .setPositiveButton("Hapus", new android.content.DialogInterface.OnClickListener() {
                                @Override
                                public void onClick(android.content.DialogInterface d, int w) {
                                    final String secret = AdminPrefs.getAdminSecret(MainActivity.this);
                                    executor.execute(new Runnable() {
                                        @Override
                                        public void run() {
                                            final ApiClient.HttpResult res = ApiClient.deleteReview(secret, id);
                                            mainHandler.post(new Runnable() {
                                                @Override
                                                public void run() {
                                                    if (res.isOk()) loadData(true);
                                                    else Toast.makeText(MainActivity.this, "Gagal hapus ulasan", Toast.LENGTH_SHORT).show();
                                                }
                                            });
                                        }
                                    });
                                }
                            })
                            .show();
                }
            });
            btnRow.addView(delBtn, bp2);
            card.addView(btnRow, UiStyle.matchWrap(UiStyle.dp(this, 10)));

            listContainer.addView(card, UiStyle.matchWrap(UiStyle.dp(this, 8)));
        }
    }

    private EditText makeVoucherEditText(String hint, int inputType) {
        EditText et = new EditText(this);
        et.setHint(hint);
        et.setInputType(inputType);
        et.setSingleLine(true);
        et.setTextSize(TypedValue.COMPLEX_UNIT_SP, 12.5f);
        et.setTextColor(UiStyle.INK);
        et.setHintTextColor(UiStyle.INK_MUTED);
        et.setBackground(UiStyle.rounded(this, UiStyle.BG_PAGE, UiStyle.BORDER, 1, 12));
        int p = UiStyle.dp(this, 10);
        et.setPadding(p, p, p, p);
        return et;
    }

    private static int parseIntSafe(String raw, int fallback) {
        try {
            String digits = raw == null ? "" : raw.replaceAll("[^0-9]", "");
            if (digits.isEmpty()) return fallback;
            return Integer.parseInt(digits);
        } catch (Exception e) {
            return fallback;
        }
    }

    private void renderSettingsTab() {
        // Card 1: Quota Hygiene Info
        LinearLayout quotaCard = new LinearLayout(this);
        quotaCard.setOrientation(LinearLayout.VERTICAL);
        quotaCard.setBackground(UiStyle.rounded(this, UiStyle.BG_CARD, UiStyle.BORDER, 1, 18));
        int cp = UiStyle.dp(this, 16);
        quotaCard.setPadding(cp, cp, cp, cp);
        quotaCard.addView(makeText("Mode Irit Kuota Cloudflare Aktif", 15, UiStyle.INK, true));
        quotaCard.addView(makeText(
                "• 0 request di background saat app ditutup.\n"
                + "• Tab Aktif otomatis menyembunyikan order yang sudah ditandai Selesai.\n"
                + "• Auto-hapus otomatis di D1 setelah 24 jam + tersedia tombol Hapus manual kapan saja.\n"
                + "• Grace Window 30 menit aktif di Worker agar notif DANA telat tetap auto-lunas.",
                12, UiStyle.INK_MUTED, false), UiStyle.matchWrap(UiStyle.dp(this, 6)));
        listContainer.addView(quotaCard, UiStyle.matchWrap(0));

        // Card 2: Optional Anti-Delay DANA Forwarder
        LinearLayout fwdCard = new LinearLayout(this);
        fwdCard.setOrientation(LinearLayout.VERTICAL);
        fwdCard.setBackground(UiStyle.rounded(this, UiStyle.BG_CARD, UiStyle.BORDER, 1, 18));
        fwdCard.setPadding(cp, cp, cp, cp);

        LinearLayout swRow = new LinearLayout(this);
        swRow.setOrientation(LinearLayout.HORIZONTAL);
        swRow.setGravity(Gravity.CENTER_VERTICAL);
        TextView swTitle = makeText("Penerus DANA Anti-Delay (Opsional)", 14.5f, UiStyle.INK, true);
        swRow.addView(swTitle, new LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f));
        final Switch fwdSwitch = new Switch(this);
        fwdSwitch.setChecked(AdminPrefs.isDanaListenerEnabled(this));
        fwdSwitch.setOnCheckedChangeListener(new android.widget.CompoundButton.OnCheckedChangeListener() {
            @Override
            public void onCheckedChanged(android.widget.CompoundButton b, boolean checked) {
                AdminPrefs.setDanaListenerEnabled(MainActivity.this, checked);
                Toast.makeText(MainActivity.this, checked ? "DANA Listener diaktifkan" : "DANA Listener dimatikan", Toast.LENGTH_SHORT).show();
            }
        });
        swRow.addView(fwdSwitch);
        fwdCard.addView(swRow);

        boolean hasAccess = isNotificationListenerEnabled();
        TextView permBadge = UiStyle.pill(
                this,
                hasAccess ? "Izin Notifikasi: AKTIF" : "Izin Notifikasi: BELUM AKTIF",
                hasAccess ? UiStyle.ST_PAID_BG : UiStyle.ST_PENDING_BG,
                hasAccess ? UiStyle.ST_PAID_FG : UiStyle.ST_PENDING_FG,
                11);
        LinearLayout.LayoutParams pbLp = new LinearLayout.LayoutParams(
                ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
        pbLp.topMargin = UiStyle.dp(this, 8);
        fwdCard.addView(permBadge, pbLp);

        fwdCard.addView(makeText(
                "Opsional pengganti/backup NotifyHook: hanya kirim 1x ke /webhook/dana saat notif DANA masuk (0 polling, max 3x retry bila internet putus).",
                12, UiStyle.INK_MUTED, false), UiStyle.matchWrap(UiStyle.dp(this, 6)));

        final EditText whInput = new EditText(this);
        whInput.setHint("Masukkan DANA_WEBHOOK_SECRET...");
        whInput.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_PASSWORD);
        whInput.setText(AdminPrefs.getWebhookSecret(this));
        whInput.setTextSize(TypedValue.COMPLEX_UNIT_SP, 13);
        whInput.setTextColor(UiStyle.INK);
        whInput.setHintTextColor(UiStyle.INK_MUTED);
        whInput.setBackground(UiStyle.rounded(this, UiStyle.BG_PAGE, UiStyle.BORDER, 1, 12));
        int wp = UiStyle.dp(this, 12);
        whInput.setPadding(wp, wp, wp, wp);
        fwdCard.addView(whInput, UiStyle.matchWrap(UiStyle.dp(this, 10)));

        LinearLayout btnRow = new LinearLayout(this);
        btnRow.setOrientation(LinearLayout.HORIZONTAL);
        TextView saveWhBtn = UiStyle.pill(this, "Simpan Secret", UiStyle.INK, UiStyle.WHITE, 12);
        LinearLayout.LayoutParams sLp = new LinearLayout.LayoutParams(0, UiStyle.dp(this, 38), 1f);
        sLp.rightMargin = UiStyle.dp(this, 8);
        saveWhBtn.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                AdminPrefs.setWebhookSecret(MainActivity.this, whInput.getText().toString());
                Toast.makeText(MainActivity.this, "DANA_WEBHOOK_SECRET tersimpan lokal", Toast.LENGTH_SHORT).show();
            }
        });
        btnRow.addView(saveWhBtn, sLp);

        TextView permBtn = UiStyle.pill(this, "Buka Izin Notif", UiStyle.LIME, UiStyle.LIME_INK, 12);
        LinearLayout.LayoutParams pLp = new LinearLayout.LayoutParams(0, UiStyle.dp(this, 38), 1f);
        permBtn.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) { startActivity(new Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)); }
        });
        btnRow.addView(permBtn, pLp);
        fwdCard.addView(btnRow, UiStyle.matchWrap(UiStyle.dp(this, 10)));

        // Local forwarder logs preview
        JSONArray localLogs = AdminPrefs.getForwardLogs(this);
        if (localLogs.length() > 0) {
            fwdCard.addView(makeText("Riwayat Kirim Lokal Forwarder:", 12, UiStyle.INK, true),
                    UiStyle.matchWrap(UiStyle.dp(this, 12)));
            for (int i = 0; i < localLogs.length(); i++) {
                JSONObject item = localLogs.optJSONObject(i);
                if (item == null) continue;
                fwdCard.addView(makeText(
                        item.optString("ts") + " · " + item.optString("status") + "\n" + item.optString("detail"),
                        11, UiStyle.INK_MUTED, false), UiStyle.matchWrap(UiStyle.dp(this, 5)));
            }
            TextView clrBtn = UiStyle.pill(this, "Bersihkan Log Lokal", UiStyle.BG_MUTED, UiStyle.INK_MUTED, 11);
            clrBtn.setOnClickListener(new View.OnClickListener() {
                @Override
                public void onClick(View v) {
                    AdminPrefs.clearForwardLogs(MainActivity.this);
                    renderActiveTab();
                }
            });
            LinearLayout.LayoutParams cLp = new LinearLayout.LayoutParams(
                    ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT);
            cLp.topMargin = UiStyle.dp(this, 8);
            fwdCard.addView(clrBtn, cLp);
        }
        listContainer.addView(fwdCard, UiStyle.matchWrap(UiStyle.dp(this, 10)));

        // Card 3: Logout
        TextView logoutBtn = UiStyle.pill(this, "Keluar & Hapus ADMIN_SECRET dari HP Ini", UiStyle.ST_ERR_BG, UiStyle.ST_ERR_FG, 12.5f);
        logoutBtn.setPadding(UiStyle.dp(this, 14), UiStyle.dp(this, 12), UiStyle.dp(this, 14), UiStyle.dp(this, 12));
        logoutBtn.setOnClickListener(new View.OnClickListener() {
            @Override
            public void onClick(View v) {
                AdminPrefs.setAdminSecret(MainActivity.this, "");
                ordersList.clear();
                logsList.clear();
                vouchersList.clear();
                reviewsList.clear();
                renderLoginScreen("");
            }
        });
        listContainer.addView(logoutBtn, UiStyle.matchWrap(UiStyle.dp(this, 14)));
    }

    private boolean isNotificationListenerEnabled() {
        String flat = Settings.Secure.getString(getContentResolver(), "enabled_notification_listeners");
        if (flat == null || flat.isEmpty()) return false;
        ComponentName cn = new ComponentName(this, DanaListenerService.class);
        return flat.contains(cn.flattenToString());
    }

    private TextView buildStatusPill(String status) {
        if ("PAID".equals(status)) return UiStyle.pill(this, "LUNAS", UiStyle.ST_PAID_BG, UiStyle.ST_PAID_FG, 10.5f);
        if ("PROCESSED".equals(status)) return UiStyle.pill(this, "SELESAI", UiStyle.ST_PROC_BG, UiStyle.ST_PROC_FG, 10.5f);
        if ("EXPIRED".equals(status)) return UiStyle.pill(this, "EXPIRED", UiStyle.ST_EXP_BG, UiStyle.ST_EXP_FG, 10.5f);
        if ("QUOTE".equals(status)) return UiStyle.pill(this, "QUOTE WA", UiStyle.ST_ERR_BG, UiStyle.ST_ERR_FG, 10.5f);
        return UiStyle.pill(this, "PENDING", UiStyle.ST_PENDING_BG, UiStyle.ST_PENDING_FG, 10.5f);
    }

    private LinearLayout emptyCard(String title, String body) {
        LinearLayout card = new LinearLayout(this);
        card.setOrientation(LinearLayout.VERTICAL);
        card.setBackground(UiStyle.rounded(this, UiStyle.BG_CARD, UiStyle.BORDER, 1, 18));
        int cp = UiStyle.dp(this, 20);
        card.setPadding(cp, cp, cp, cp);
        card.addView(makeText(title, 15, UiStyle.INK, true));
        card.addView(makeText(body, 12.5f, UiStyle.INK_MUTED, false), UiStyle.matchWrap(UiStyle.dp(this, 6)));
        return card;
    }

    private TextView makeText(String text, float sizeSp, int color, boolean bold) {
        TextView tv = new TextView(this);
        tv.setText(text);
        tv.setTextSize(TypedValue.COMPLEX_UNIT_SP, sizeSp);
        tv.setTextColor(color);
        if (bold) tv.setTypeface(tv.getTypeface(), Typeface.BOLD);
        return tv;
    }

    private static String formatRupiah(int amount) {
        NumberFormat nf = NumberFormat.getNumberInstance(new Locale("id", "ID"));
        return "Rp " + nf.format(amount);
    }

    private static String formatItemsSummary(String itemsJson) {
        try {
            JSONArray arr = new JSONArray(itemsJson);
            if (arr.length() == 0) return "";
            StringBuilder sb = new StringBuilder();
            for (int i = 0; i < arr.length(); i++) {
                JSONObject it = arr.optJSONObject(i);
                if (it == null) continue;
                if (i > 0) sb.append("\n");
                sb.append("• ")
                  .append(it.optString("productName", "-"))
                  .append(" · ")
                  .append(it.optString("variantLabel", "-"))
                  .append(" ×")
                  .append(it.optInt("quantity", 1))
                  .append(" = ")
                  .append(formatRupiah(it.optInt("subtotal", 0)));
            }
            return sb.toString();
        } catch (Exception e) {
            return "";
        }
    }

    private static long parseIsoMillis(String iso) {
        if (iso == null || iso.isEmpty() || "null".equals(iso)) return -1L;
        try {
            String clean = iso.replaceAll("\\.\\d+Z$", "Z");
            SimpleDateFormat sdf = new SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss'Z'", Locale.US);
            sdf.setTimeZone(TimeZone.getTimeZone("UTC"));
            Date d = sdf.parse(clean);
            return d != null ? d.getTime() : -1L;
        } catch (Exception e) {
            return -1L;
        }
    }

    private static String formatIsoLocal(String iso) {
        long ms = parseIsoMillis(iso);
        if (ms <= 0) return "";
        return new SimpleDateFormat("dd MMM HH:mm", new Locale("id", "ID")).format(new Date(ms));
    }
}
