package com.pevita.storeadmin;

import android.content.Context;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.util.TypedValue;
import android.view.Gravity;
import android.widget.LinearLayout;
import android.widget.TextView;

/** Styling constants and shape helpers matching Pevita Store's editorial theme. */
public final class UiStyle {
    public static final int BG_PAGE = Color.parseColor("#F7F4EE");
    public static final int BG_CARD = Color.parseColor("#FFFFFF");
    public static final int BG_MUTED = Color.parseColor("#EFECE4");
    public static final int BORDER = Color.parseColor("#E3DFD4");
    public static final int INK = Color.parseColor("#141923");
    public static final int INK_MUTED = Color.parseColor("#5C6473");
    public static final int LIME = Color.parseColor("#DDF247");
    public static final int LIME_INK = Color.parseColor("#141923");
    public static final int COBALT = Color.parseColor("#2B4C7E");
    public static final int WHITE = Color.WHITE;

    public static final int ST_PENDING_BG = Color.parseColor("#FEF3C7");
    public static final int ST_PENDING_FG = Color.parseColor("#92400E");
    public static final int ST_PAID_BG = Color.parseColor("#DCFCE7");
    public static final int ST_PAID_FG = Color.parseColor("#166534");
    public static final int ST_PROC_BG = Color.parseColor("#DBEAFE");
    public static final int ST_PROC_FG = Color.parseColor("#1E40AF");
    public static final int ST_EXP_BG = Color.parseColor("#F1F5F9");
    public static final int ST_EXP_FG = Color.parseColor("#475569");
    public static final int ST_ERR_BG = Color.parseColor("#FEE2E2");
    public static final int ST_ERR_FG = Color.parseColor("#991B1B");

    private UiStyle() {}

    public static int dp(Context ctx, int value) {
        return Math.round(TypedValue.applyDimension(
                TypedValue.COMPLEX_UNIT_DIP, value, ctx.getResources().getDisplayMetrics()));
    }

    public static GradientDrawable rounded(Context ctx, int fillColor, int strokeColor, int strokeDp, int radiusDp) {
        GradientDrawable d = new GradientDrawable();
        d.setColor(fillColor);
        d.setCornerRadius(dp(ctx, radiusDp));
        if (strokeDp > 0) {
            d.setStroke(dp(ctx, strokeDp), strokeColor);
        }
        return d;
    }

    public static TextView pill(Context ctx, String text, int bg, int fg, float textSp) {
        TextView tv = new TextView(ctx);
        tv.setText(text);
        tv.setTextColor(fg);
        tv.setTextSize(TypedValue.COMPLEX_UNIT_SP, textSp);
        tv.setTypeface(tv.getTypeface(), android.graphics.Typeface.BOLD);
        tv.setBackground(rounded(ctx, bg, Color.TRANSPARENT, 0, 99));
        int h = dp(ctx, 10);
        int v = dp(ctx, 4);
        tv.setPadding(h, v, h, v);
        tv.setGravity(Gravity.CENTER);
        return tv;
    }

    public static LinearLayout.LayoutParams matchWrap(int topDp) {
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.MATCH_PARENT,
                LinearLayout.LayoutParams.WRAP_CONTENT);
        lp.topMargin = topDp;
        return lp;
    }
}
