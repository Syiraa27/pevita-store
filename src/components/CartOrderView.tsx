import { motion } from "framer-motion";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  ClipboardList,
  Clock,
  Copy,
  Download,
  ExternalLink,
  Loader2,
  Minus,
  Plus,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Star,
  Tag,
  Trash2,
} from "lucide-react";
import QRCode from "qrcode";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PAYMENT_METHODS, STORE_CONFIG } from "../config/store";
import {
  computeCartBundleAdjustments,
  computeSpecPrice,
  getAssetPricing,
  getGalleryPackAllPrice,
  getServiceOptionPricing,
  MIN_ORDER_IDR,
  parseServiceDraftId,
} from "../data/pricing";
import { WORKSPACE_AND_SCRIPT_PRODUCTS } from "../data/products";
import { TOWNSHIP_SERVICES } from "../data/townshipServices";
import {
  GROUP_LABELS_BY_LANG,
  UI_COPY,
  getAssetName,
  getAssetSubLabel,
  getLocalizedProduct,
  getServiceOptionLabel,
  getServiceTitle,
  type Lang,
} from "../i18n";
import type {
  OrderDraftItem,
  OrderRecord,
  ReviewItem,
  SelectedAssetEntry,
} from "../types/store";
import {
  buildWhatsAppOrderUrl,
  formatRupiah,
  generateOrderId,
} from "../utils/format";

interface CartOrderViewProps {
  mode: "cart" | "orders";
  lang: Lang;
  draftItems: OrderDraftItem[];
  selectedAssets: SelectedAssetEntry[];
  orders: OrderRecord[];
  onBack: () => void;
  onScrollTop?: () => void;
  onUpdateDraftQty: (id: string, nextQuantity: number) => void;
  onUpdateAssetQty: (path: string, nextQuantity: number) => void;
  onRemoveDraft: (id: string) => void;
  onRemoveAsset: (pathOrPackId: string) => void;
  onClearAllDrafts: () => void;
  onCreateOrder: (order: OrderRecord) => void;
  onUpdateOrder: (order: OrderRecord) => void;
  onDeleteOrder: (orderId: string) => void;
  onClearOrders: () => void;
  onSwitchMode: (mode: "cart" | "orders") => void;
  onReviewSubmitted?: (review: ReviewItem) => void;
}

interface DynamicQrisCardProps {
  orderId: string;
  qrisPayload: string;
  baseAmount: number;
  uniqueCode: number;
  payAmount: number;
  expiresAt?: string;
  lang: Lang;
  checking: boolean;
  pendingFeedback?: string | null;
  onCheckStatus: () => void;
}

function DynamicQrisCard({
  orderId,
  qrisPayload,
  baseAmount,
  uniqueCode,
  payAmount,
  expiresAt,
  lang,
  checking,
  pendingFeedback,
  onCheckStatus,
}: DynamicQrisCardProps) {
  const t = UI_COPY[lang];
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [copiedAmount, setCopiedAmount] = useState(false);
  const [remainingSec, setRemainingSec] = useState<number | null>(() => {
    if (!expiresAt) return null;
    const ms = new Date(expiresAt).getTime() - Date.now();
    return Number.isFinite(ms) ? Math.max(0, Math.ceil(ms / 1000)) : null;
  });

  useEffect(() => {
    if (!expiresAt) {
      setRemainingSec(null);
      return;
    }
    const updateTick = () => {
      const ms = new Date(expiresAt).getTime() - Date.now();
      const next = Number.isFinite(ms) ? Math.max(0, Math.ceil(ms / 1000)) : 0;
      setRemainingSec(next);
    };
    updateTick();
    const iv = window.setInterval(updateTick, 1000);
    return () => window.clearInterval(iv);
  }, [expiresAt]);

  const countdownText = useMemo(() => {
    if (remainingSec === null) return "";
    if (remainingSec <= 0) return t.expiredSoonLabel;
    const mins = Math.floor(remainingSec / 60);
    const secs = remainingSec % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }, [remainingSec, t.expiredSoonLabel]);

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(qrisPayload, {
      width: 300,
      margin: 2,
      color: { dark: "#111827", light: "#FFFFFF" },
      errorCorrectionLevel: "M",
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl("");
      });
    return () => {
      active = false;
    };
  }, [qrisPayload]);

  const handleCopyAmount = async () => {
    try {
      await navigator.clipboard.writeText(String(payAmount));
      setCopiedAmount(true);
      window.setTimeout(() => setCopiedAmount(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-muted)] p-3.5 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="mono-font rounded-full bg-[var(--bg-card)] px-2.5 py-0.5 text-[10px] font-bold text-[var(--ink)]">
          QRIS · {STORE_CONFIG.qrisMerchantName}
        </span>
        {expiresAt && (
          <span
            className={`tabular-nums inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-bold ${
              remainingSec !== null && remainingSec <= 120
                ? "bg-amber-100 text-amber-800"
                : "bg-[var(--bg-card)] text-[var(--ink-body)]"
            }`}
          >
            <Clock className="h-3 w-3" />
            {t.expiresAtLabel} {countdownText}
          </span>
        )}
      </div>

      <p className="text-center text-[11.5px] font-semibold text-[var(--ink)]">
        {t.scanDynamicQrisLabel}
      </p>

      <div className="flex justify-center">
        {qrDataUrl ? (
          <img
            src={qrDataUrl}
            alt={`Dynamic QRIS ${orderId}`}
            className="h-52 w-52 rounded-2xl border border-[var(--border)] bg-white p-2 shadow-sm object-contain"
          />
        ) : (
          <div className="flex h-52 w-52 items-center justify-center rounded-2xl border border-[var(--border)] bg-white text-[var(--ink-muted)]">
            <Loader2 className="h-6 w-6 animate-spin" />
          </div>
        )}
      </div>

      <div className="rounded-xl border border-[var(--border)] bg-[var(--bg-card)] p-2.5 space-y-1.5">
        <p className="text-[10.5px] leading-snug text-[var(--ink-muted)]">
          {t.payExactNotice}
        </p>
        <div className="flex items-center justify-between gap-2">
          <span className="tabular-nums text-base font-extrabold text-[var(--cobalt)]">
            {formatRupiah(payAmount, lang)}
          </span>
          <button
            type="button"
            onClick={handleCopyAmount}
            className="inline-flex h-8 items-center gap-1 rounded-full border border-[var(--border-strong)] bg-[var(--bg-muted)] px-2.5 text-[11px] font-bold text-[var(--ink)] active:scale-95"
          >
            {copiedAmount ? (
              <>
                <Check className="h-3 w-3 text-emerald-600" />
                <span>{t.copiedAmountBtn}</span>
              </>
            ) : (
              <>
                <Copy className="h-3 w-3" />
                <span>{t.copyAmountBtn}</span>
              </>
            )}
          </button>
        </div>
        {uniqueCode > 0 && (
          <div className="flex items-center justify-between border-t border-[var(--border)] pt-1.5 text-[10.5px] text-[var(--ink-muted)]">
            <span>
              {t.baseSubtotalLabel}: {formatRupiah(baseAmount, lang)}
            </span>
            <span className="font-semibold text-[var(--ink)]">
              +{formatRupiah(uniqueCode, lang)}
            </span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2">
        {qrDataUrl && (
          <a
            href={qrDataUrl}
            download={`${orderId}-qris.png`}
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-card)] px-3 text-[11px] font-bold text-[var(--ink)] active:scale-95"
          >
            <Download className="h-3.5 w-3.5" />
            <span>{t.saveQrisBtn}</span>
          </a>
        )}
        <button
          type="button"
          onClick={onCheckStatus}
          disabled={checking}
          className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-full bg-[var(--cobalt)] px-3 text-[11px] font-bold text-[var(--cobalt-ink)] active:scale-95 disabled:opacity-60 ${qrDataUrl ? "" : "col-span-2"}`}
        >
          <RefreshCw className={`h-3.5 w-3.5 ${checking ? "animate-spin" : ""}`} />
          <span>{checking ? t.checkingStatusBtn : t.checkStatusBtn}</span>
        </button>
      </div>

      <p className="text-center text-[10.5px] leading-snug text-[var(--ink-muted)]">
        {t.autoDetectHint}
      </p>

      {pendingFeedback && (
        <p className="rounded-xl border border-amber-300/80 bg-amber-50/90 px-3 py-2 text-center text-[11px] font-medium text-amber-800">
          {pendingFeedback}
        </p>
      )}
    </div>
  );
}

function formatAssetQty(entry: SelectedAssetEntry, lang: Lang): string {
  if (entry.modeLabel) {
    if (lang === "en") {
      return `All ${entry.quantity.toLocaleString("id-ID")} Items`;
    }
    return entry.modeLabel;
  }
  const spec = getAssetPricing(entry.group, entry.item);
  if (spec.mode === "unit") {
    return lang === "en" ? "Unit Pack" : "Paket Satuan";
  }
  return `×${entry.quantity.toLocaleString("id-ID")}`;
}

function resolveDraftLinePricing(item: OrderDraftItem): {
  mode: "qty" | "unit" | "tiered" | "quote";
  subtotal: number;
  isFreeBonus: boolean;
} {
  if (item.price && item.price > 0) {
    return {
      mode: "qty",
      subtotal: item.price * item.quantity,
      isFreeBonus: false,
    };
  }
  const parsed = parseServiceDraftId(item.id);
  if (!parsed) {
    return { mode: "quote", subtotal: 0, isFreeBonus: false };
  }
  const spec = getServiceOptionPricing(parsed.serviceId, parsed.optionLabel);
  if (spec.mode === "unit" && spec.basePrice === 0) {
    return { mode: "unit", subtotal: 0, isFreeBonus: true };
  }
  return {
    mode: spec.mode,
    subtotal: computeSpecPrice(spec, item.quantity),
    isFreeBonus: false,
  };
}

function resolveAssetLinePricing(entry: SelectedAssetEntry): {
  mode: "qty" | "unit" | "tiered" | "quote";
  subtotal: number;
} {
  if (entry.packId) {
    const sub = entry.packId.split(":")[2] ?? entry.item.s;
    const packPrice = getGalleryPackAllPrice(entry.group, sub);
    return { mode: packPrice > 0 ? "unit" : "quote", subtotal: packPrice };
  }
  const spec = getAssetPricing(entry.group, entry.item);
  return {
    mode: spec.mode,
    subtotal: computeSpecPrice(spec, entry.quantity),
  };
}

function getDraftDisplay(
  item: OrderDraftItem,
  lang: Lang,
): { title: string; subtitle: string } {
  if (item.id.startsWith("ts-")) {
    const rest = item.id.slice(3);
    const svc = TOWNSHIP_SERVICES.find((s) => rest.startsWith(`${s.id}-`));
    if (svc) {
      return {
        title: getServiceTitle(svc, lang),
        subtitle: getServiceOptionLabel(item.subtitle, lang),
      };
    }
  }
  if (item.id.startsWith("dp-")) {
    const rest = item.id.slice(3);
    const prod = WORKSPACE_AND_SCRIPT_PRODUCTS.find((p) =>
      rest.startsWith(`${p.id}-`),
    );
    if (prod) {
      const lp = getLocalizedProduct(prod, lang);
      const matchedVar = prod.variants.find((v) =>
        rest.startsWith(`${prod.id}-${v.id}-`),
      );
      const localizedVar = matchedVar
        ? lp.variants.find((v) => v.id === matchedVar.id)
        : undefined;
      return {
        title: lp.name,
        subtitle: localizedVar?.label ?? item.subtitle,
      };
    }
  }
  return { title: item.title, subtitle: item.subtitle };
}

function getAssetEntryDisplay(entry: SelectedAssetEntry, lang: Lang): string {
  if (entry.packId) {
    const parts = entry.packId.split(":");
    const sub = parts[2] ?? entry.item.s;
    const baseName =
      lang === "en"
        ? `All ${GROUP_LABELS_BY_LANG.en[entry.group]}`
        : `Semua ${GROUP_LABELS_BY_LANG.id[entry.group]}`;
    if (sub && sub !== "Semua") {
      return `${baseName} · ${getAssetSubLabel(sub, lang)}`;
    }
    return baseName;
  }
  return getAssetName(entry.item, lang);
}

function formatDateTime(iso: string, lang: Lang): string {
  try {
    return new Intl.DateTimeFormat(lang === "en" ? "en-US" : "id-ID", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

function OrderReviewBox({
  order,
  lang,
  onMarkReviewed,
  onReviewSubmitted,
}: {
  order: OrderRecord;
  lang: Lang;
  onMarkReviewed: () => void;
  onReviewSubmitted?: (review: ReviewItem) => void;
}) {
  const t = UI_COPY[lang];
  const [stars, setStars] = useState(5);
  const [displayName, setDisplayName] = useState(
    order.townshipTarget && order.townshipTarget !== "-"
      ? order.townshipTarget
      : "",
  );
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  if (order.reviewed) {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-[11px] font-bold text-emerald-700">
        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
        <span>{t.reviewSentBadge}</span>
      </div>
    );
  }

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    const trimmedName = displayName.trim();
    const trimmedComment = comment.trim();
    if (trimmedName.length < 2 || trimmedComment.length < 5) {
      setErrorMsg(t.reviewErrInvalid);
      return;
    }
    setErrorMsg("");
    setSubmitting(true);
    try {
      const res = await fetch(`${STORE_CONFIG.payApiUrl}/api/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: order.orderId,
          displayName: trimmedName,
          stars,
          comment: trimmedComment,
          lang,
        }),
      });
      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
        review?: ReviewItem;
      } | null;
      if (res.status === 409) {
        onMarkReviewed();
        return;
      }
      if (!res.ok || !data?.ok) {
        setErrorMsg(data?.error || t.reviewErrInvalid);
        return;
      }
      onMarkReviewed();
      if (data.review) {
        onReviewSubmitted?.(data.review);
      }
    } catch {
      setErrorMsg(t.reviewErrInvalid);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmitReview}
      className="space-y-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg-muted)] p-3"
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11.5px] font-extrabold text-[var(--ink)]">
          {t.reviewCardTitle}
        </p>
        <div className="flex items-center gap-1" aria-label={t.reviewRatingLabel}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setStars(n)}
              aria-label={`${n} stars`}
              className="p-0.5 transition-transform active:scale-90"
            >
              <Star
                className={`h-4 w-4 ${
                  n <= stars
                    ? "fill-amber-400 text-amber-400"
                    : "text-[var(--border-strong)]"
                }`}
              />
            </button>
          ))}
        </div>
      </div>

      <input
        type="text"
        maxLength={32}
        value={displayName}
        onChange={(e) => setDisplayName(e.target.value)}
        placeholder={t.reviewNamePlaceholder}
        aria-label={t.reviewNameLabel}
        className="h-9 w-full rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] px-2.5 text-[11.5px] text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--cobalt)] focus:outline-none"
      />

      <textarea
        rows={2}
        maxLength={260}
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        placeholder={t.reviewCommentPlaceholder}
        aria-label={t.reviewCommentLabel}
        className="w-full resize-none rounded-lg border border-[var(--border-strong)] bg-[var(--bg)] p-2.5 text-[11.5px] text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--cobalt)] focus:outline-none"
      />

      {errorMsg && (
        <p className="text-[11px] font-semibold text-red-600">{errorMsg}</p>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-full bg-[var(--cobalt)] px-4 text-[11.5px] font-bold text-[var(--cobalt-ink)] active:scale-[0.98] disabled:opacity-65"
      >
        {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
        <span>{submitting ? t.reviewSubmittingBtn : t.reviewSubmitBtn}</span>
      </button>
    </form>
  );
}

export function CartOrderView({
  mode,
  lang,
  draftItems,
  selectedAssets,
  orders,
  onBack,
  onScrollTop,
  onUpdateDraftQty,
  onUpdateAssetQty,
  onRemoveDraft,
  onRemoveAsset,
  onClearAllDrafts,
  onCreateOrder,
  onUpdateOrder,
  onDeleteOrder,
  onClearOrders,
  onSwitchMode,
  onReviewSubmitted,
}: CartOrderViewProps) {
  const t = UI_COPY[lang];
  const groupLabels = GROUP_LABELS_BY_LANG[lang];
  const [checkoutStep, setCheckoutStep] = useState<"cart" | "checkout">("cart");
  const [townshipTarget, setTownshipTarget] = useState("");
  const [buyerContact, setBuyerContact] = useState("");
  const [paymentId, setPaymentId] = useState<string>(PAYMENT_METHODS[0].id);
  const [note, setNote] = useState("");
  const [voucherInput, setVoucherInput] = useState("");
  const [voucherChecking, setVoucherChecking] = useState(false);
  const [voucherError, setVoucherError] = useState("");
  const [appliedVoucher, setAppliedVoucher] = useState<{
    code: string;
    discount: number;
  } | null>(null);
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [checkingOrderId, setCheckingOrderId] = useState<string | null>(null);
  const [manualFeedback, setManualFeedback] = useState<Record<string, string>>({});
  const [confirmDelete, setConfirmDelete] = useState<
    { type: "single"; orderId: string } | { type: "all" } | null
  >(null);
  const ordersRef = useRef(orders);
  ordersRef.current = orders;
  const onUpdateOrderRef = useRef(onUpdateOrder);
  onUpdateOrderRef.current = onUpdateOrder;
  const inFlightSyncRef = useRef<Set<string>>(new Set());
  const lastPollAtRef = useRef(0);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
    setCheckoutStep("cart");
    setFormError("");
  }, [mode]);

  const syncOrderStatus = useCallback(
    async (orderId: string, silent = false) => {
      if (silent && inFlightSyncRef.current.has(orderId)) return;
      inFlightSyncRef.current.add(orderId);
      if (!silent) {
        setCheckingOrderId(orderId);
        setManualFeedback((prev) => {
          if (!prev[orderId]) return prev;
          const next = { ...prev };
          delete next[orderId];
          return next;
        });
      }
      try {
        const res = await fetch(
          `${STORE_CONFIG.payApiUrl}/api/orders/${encodeURIComponent(orderId)}`,
        );
        if (!res.ok) return;
        const data = (await res.json()) as {
          ok?: boolean;
          order?: {
            orderId: string;
            status: OrderRecord["status"];
            baseAmount?: number;
            uniqueCode?: number;
            payAmount?: number;
            qrisPayload?: string | null;
            paidAt?: string | null;
            payerSender?: string | null;
            expiresAt?: string;
          };
        };
        if (!data?.ok || !data.order) return;
        const existing = ordersRef.current.find((o) => o.orderId === orderId);
        if (!existing) return;
        if (
          existing.status !== data.order.status ||
          existing.paidAt !== (data.order.paidAt ?? null) ||
          existing.payerSender !== (data.order.payerSender ?? null)
        ) {
          onUpdateOrderRef.current({
            ...existing,
            status: data.order.status,
            baseAmount: data.order.baseAmount ?? existing.baseAmount,
            uniqueCode: data.order.uniqueCode ?? existing.uniqueCode,
            payAmount: data.order.payAmount ?? existing.payAmount,
            qrisPayload: data.order.qrisPayload ?? existing.qrisPayload,
            paidAt: data.order.paidAt ?? existing.paidAt,
            payerSender: data.order.payerSender ?? existing.payerSender,
            expiresAt: data.order.expiresAt ?? existing.expiresAt,
            totalAmount: data.order.payAmount ?? existing.totalAmount,
          });
        } else if (!silent && data.order.status === "PENDING") {
          setManualFeedback((prev) => ({
            ...prev,
            [orderId]: t.checkPendingFeedback,
          }));
        }
      } catch {
        // ignore transient polling error
      } finally {
        inFlightSyncRef.current.delete(orderId);
        if (!silent) {
          setCheckingOrderId((curr) => (curr === orderId ? null : curr));
        }
      }
    },
    [t.checkPendingFeedback],
  );

  const hasPendingOrders = useMemo(
    () => orders.some((o) => o.status === "PENDING" && Boolean(o.qrisPayload)),
    [orders],
  );

  useEffect(() => {
    if (mode !== "orders" || !hasPendingOrders) return;

    const pollPending = (force = false) => {
      if (document.visibilityState !== "visible") return;
      const now = Date.now();
      if (!force && now - lastPollAtRef.current < 2500) return;
      lastPollAtRef.current = now;
      const pendingList = ordersRef.current.filter(
        (o) => o.status === "PENDING" && Boolean(o.qrisPayload),
      );
      pendingList.forEach((o) => {
        void syncOrderStatus(o.orderId, true);
      });
    };

    const handleResume = () => {
      if (document.visibilityState === "visible") {
        pollPending(false);
      }
    };

    pollPending(true);
    const timer = window.setInterval(() => pollPending(false), 10000);
    document.addEventListener("visibilitychange", handleResume);
    window.addEventListener("focus", handleResume);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", handleResume);
      window.removeEventListener("focus", handleResume);
    };
  }, [mode, hasPendingOrders, syncOrderStatus]);

  const totalLineCount = draftItems.length + selectedAssets.length;
  const rawPriceTotal = useMemo(() => {
    const draftSum = draftItems.reduce(
      (sum, item) => sum + resolveDraftLinePricing(item).subtotal,
      0,
    );
    const assetSum = selectedAssets.reduce(
      (sum, entry) => sum + resolveAssetLinePricing(entry).subtotal,
      0,
    );
    return draftSum + assetSum;
  }, [draftItems, selectedAssets]);

  const bundleAdjustments = useMemo(
    () => computeCartBundleAdjustments(draftItems, selectedAssets),
    [draftItems, selectedAssets],
  );
  const bundleDiscountTotal = useMemo(
    () => bundleAdjustments.reduce((sum, b) => sum + b.discount, 0),
    [bundleAdjustments],
  );
  const fixedPriceTotal = Math.max(0, rawPriceTotal - bundleDiscountTotal);

  const hasCustomPriceItems = useMemo(() => {
    const unpricedAsset = selectedAssets.some(
      (entry) => resolveAssetLinePricing(entry).subtotal <= 0,
    );
    const unpricedDraft = draftItems.some((item) => {
      const p = resolveDraftLinePricing(item);
      return p.subtotal <= 0 && !p.isFreeBonus;
    });
    return unpricedAsset || unpricedDraft;
  }, [draftItems, selectedAssets]);

  const effectiveCheckoutTotal =
    appliedVoucher && paymentId === "qris" && !hasCustomPriceItems
      ? Math.max(0, fixedPriceTotal - appliedVoucher.discount)
      : fixedPriceTotal;

  const isBelowMinOrder =
    totalLineCount > 0 && !hasCustomPriceItems && fixedPriceTotal < MIN_ORDER_IDR;
  const minOrderShortfall = isBelowMinOrder
    ? Math.max(0, MIN_ORDER_IDR - fixedPriceTotal)
    : 0;
  const isBelowMinAfterVoucher =
    totalLineCount > 0 &&
    !hasCustomPriceItems &&
    fixedPriceTotal >= MIN_ORDER_IDR &&
    effectiveCheckoutTotal < MIN_ORDER_IDR;

  useEffect(() => {
    setAppliedVoucher(null);
    setVoucherError("");
  }, [fixedPriceTotal, paymentId, hasCustomPriceItems]);

  const handleApplyVoucher = async () => {
    if (voucherChecking) return;
    const cleanCode = voucherInput.trim().toUpperCase();
    if (!cleanCode) {
      setVoucherError(t.voucherInvalidFallback);
      return;
    }
    setVoucherError("");
    setVoucherChecking(true);
    try {
      const res = await fetch(`${STORE_CONFIG.payApiUrl}/api/voucher/check`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: cleanCode,
          baseAmount: fixedPriceTotal,
          lang,
        }),
      });
      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
        voucher?: { code: string; discount: number };
      } | null;
      if (!res.ok || !data?.ok || !data.voucher) {
        setAppliedVoucher(null);
        setVoucherError(data?.error || t.voucherInvalidFallback);
        return;
      }
      setVoucherInput(data.voucher.code);
      setAppliedVoucher({
        code: data.voucher.code,
        discount: data.voucher.discount,
      });
      setVoucherError("");
    } catch {
      setVoucherError(t.voucherInvalidFallback);
    } finally {
      setVoucherChecking(false);
    }
  };
  const needsTownshipTarget = useMemo(
    () =>
      selectedAssets.length > 0 ||
      draftItems.some((item) => !item.targetInfo?.trim()),
    [draftItems, selectedAssets],
  );

  const selectedPayment =
    PAYMENT_METHODS.find((m) => m.id === paymentId) ?? PAYMENT_METHODS[0];

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (totalLineCount === 0) {
      setFormError(t.emptyCartTitle);
      return;
    }
    if (isBelowMinOrder) {
      setFormError(
        t.minOrderBanner(
          formatRupiah(MIN_ORDER_IDR, lang),
          formatRupiah(minOrderShortfall, lang),
        ),
      );
      return;
    }
    if (isBelowMinAfterVoucher) {
      setFormError(
        t.minOrderAfterVoucherErr(formatRupiah(MIN_ORDER_IDR, lang)),
      );
      return;
    }
    if (needsTownshipTarget && !townshipTarget.trim()) {
      setFormError(t.errTownshipRequired);
      return;
    }
    if (!buyerContact.trim()) {
      setFormError(t.errWaRequired);
      return;
    }

    setFormError("");
    setIsSubmitting(true);

    const orderItems: OrderRecord["items"] = [
      ...draftItems.map((item) => {
        const disp = getDraftDisplay(item, lang);
        const linePricing = resolveDraftLinePricing(item);
        return {
          productName: disp.title,
          variantLabel: disp.subtitle,
          quantity: linePricing.mode === "unit" ? 1 : item.quantity,
          subtotal: linePricing.subtotal,
          targetPrimary: item.targetInfo?.trim() || townshipTarget.trim() || "-",
        };
      }),
      ...selectedAssets.map((entry) => {
        const linePricing = resolveAssetLinePricing(entry);
        return {
          productName: getAssetEntryDisplay(entry, lang),
          variantLabel: `${groupLabels[entry.group]}${entry.modeLabel || linePricing.mode === "unit" ? ` · ${formatAssetQty(entry, lang)}` : ""}`,
          quantity: entry.modeLabel || linePricing.mode === "unit" ? 1 : entry.quantity,
          subtotal: linePricing.subtotal,
          targetPrimary: townshipTarget.trim() || "-",
        };
      }),
    ];

    const localizedPayName =
      t.paymentMethods[selectedPayment.id as keyof typeof t.paymentMethods]
        ?.name ?? selectedPayment.name;

    const bundleSummaryText =
      bundleAdjustments.length > 0
        ? bundleAdjustments
            .map(
              (b) =>
                `${lang === "en" ? b.labelEn : b.labelId} (-${formatRupiah(b.discount, lang)})`,
            )
            .join(", ")
        : "";
    const mergedNote = [note.trim(), bundleSummaryText]
      .filter(Boolean)
      .join(" | ");

    const activeVoucherCode =
      appliedVoucher && paymentId === "qris" && !hasCustomPriceItems
        ? appliedVoucher.code
        : undefined;

    let finalOrder: OrderRecord | null = null;
    try {
      const res = await fetch(`${STORE_CONFIG.payApiUrl}/api/checkout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          draftItems,
          selectedAssets,
          paymentMethod: paymentId,
          paymentMethodName: localizedPayName,
          buyerContact: buyerContact.trim(),
          townshipTarget: townshipTarget.trim(),
          note: note.trim(),
          voucherCode: activeVoucherCode,
          lang,
        }),
      });
      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
        order?: {
          orderId: string;
          status: OrderRecord["status"];
          baseAmount: number;
          voucherCode?: string;
          voucherDiscount?: number;
          uniqueCode: number;
          payAmount: number;
          qrisPayload?: string | null;
          paymentMethod: string;
          paymentMethodName: string;
          buyerContact: string;
          townshipTarget?: string;
          note?: string;
          items?: OrderRecord["items"];
          createdAt: string;
          expiresAt?: string;
        };
      } | null;

      if (!res.ok && (res.status === 400 || res.status === 409) && activeVoucherCode) {
        setAppliedVoucher(null);
        setFormError(data?.error || t.voucherInvalidFallback);
        setIsSubmitting(false);
        return;
      }

      if (res.ok && data?.ok && data.order) {
        finalOrder = {
          orderId: data.order.orderId,
          createdAt: data.order.createdAt,
          items: data.order.items?.length ? data.order.items : orderItems,
          totalAmount: data.order.payAmount || effectiveCheckoutTotal,
          baseAmount: data.order.baseAmount,
          voucherCode: data.order.voucherCode,
          voucherDiscount: data.order.voucherDiscount,
          uniqueCode: data.order.uniqueCode,
          payAmount: data.order.payAmount,
          qrisPayload: data.order.qrisPayload ?? null,
          paymentMethod: data.order.paymentMethod,
          paymentMethodName: data.order.paymentMethodName || localizedPayName,
          buyerContact: data.order.buyerContact || buyerContact.trim(),
          townshipTarget: data.order.townshipTarget || townshipTarget.trim() || "-",
          note: data.order.note ?? (mergedNote || undefined),
          expiresAt: data.order.expiresAt,
          status: data.order.status,
        };
      }
    } catch {
      // fallback cleanly to local invoice + WA if API unreachable
    }

    const isRemoteQrisPending = Boolean(
      finalOrder && finalOrder.status === "PENDING" && finalOrder.qrisPayload,
    );

    if (!finalOrder) {
      finalOrder = {
        orderId: generateOrderId(),
        createdAt: new Date().toISOString(),
        items: orderItems,
        totalAmount: fixedPriceTotal,
        paymentMethod: paymentId,
        paymentMethodName: localizedPayName,
        buyerContact: buyerContact.trim(),
        townshipTarget: townshipTarget.trim() || "-",
        note: mergedNote || undefined,
        status: "Menunggu Konfirmasi Admin",
      };
    }

    onCreateOrder(finalOrder);
    onClearAllDrafts();
    setNote("");
    setCheckoutStep("cart");
    setIsSubmitting(false);

    if (!isRemoteQrisPending) {
      const waUrl = buildWhatsAppOrderUrl(finalOrder, lang);
      window.open(waUrl, "_blank", "noopener,noreferrer");
    }
    onSwitchMode("orders");
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.16 }}
      className="px-4 pb-10 pt-3"
    >
      {/* Top Breadcrumb Row */}
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--border)]">
        <span className="mono-font text-[11px] font-medium text-[var(--ink-muted)]">
          {mode === "cart" ? t.cartCrumb : t.ordersCrumb}
        </span>
        {mode === "cart" && checkoutStep === "checkout" ? (
          <button
            type="button"
            onClick={() => {
              setCheckoutStep("cart");
              setFormError("");
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-card)] px-3.5 text-xs font-bold text-[var(--ink)] active:scale-95"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{t.backToCart}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onBack}
            className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-card)] px-3.5 text-xs font-bold text-[var(--ink)] active:scale-95"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{t.continueShopping}</span>
          </button>
        )}
      </div>

      {/* Mode Switcher */}
      {checkoutStep === "cart" && (
        <div className="mt-4 flex items-center gap-2">
          <button
            type="button"
            onClick={() => onSwitchMode("cart")}
            className={`inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-xs font-bold transition-colors ${
              mode === "cart"
                ? "bg-[var(--ink)] text-[var(--bg)]"
                : "border border-[var(--border)] bg-[var(--bg-card)] text-[var(--ink-body)]"
            }`}
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            <span>{t.cartTab(totalLineCount)}</span>
          </button>
          <button
            type="button"
            onClick={() => onSwitchMode("orders")}
            className={`inline-flex h-10 items-center gap-1.5 rounded-full px-4 text-xs font-bold transition-colors ${
              mode === "orders"
                ? "bg-[var(--ink)] text-[var(--bg)]"
                : "border border-[var(--border)] bg-[var(--bg-card)] text-[var(--ink-body)]"
            }`}
          >
            <ClipboardList className="h-3.5 w-3.5" />
            <span>{t.invoiceTab(orders.length)}</span>
          </button>
        </div>
      )}

      {/* Body */}
      <div className="mt-4 space-y-3">
        {mode === "cart" && checkoutStep === "cart" && (
          <>
            {totalLineCount === 0 ? (
              <div className="ed-card rounded-3xl p-8 text-center">
                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--lime)] text-[var(--lime-ink)]">
                  <ShoppingBag className="h-6 w-6" />
                </div>
                <p className="display-font text-base font-extrabold text-[var(--ink)]">
                  {t.emptyCartTitle}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--ink-muted)]">
                  {t.emptyCartDesc}
                </p>
                <button
                  type="button"
                  onClick={onBack}
                  className="mt-4 h-10 rounded-full bg-[var(--cobalt)] px-6 text-xs font-bold text-[var(--cobalt-ink)] active:scale-95"
                >
                  {t.viewCatalogBtn}
                </button>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between gap-2 rounded-2xl border border-[var(--border)] bg-[var(--bg-muted)] px-3.5 py-2.5">
                  <p className="text-[11.5px] leading-snug text-[var(--ink-body)]">
                    {t.cartHint}
                  </p>
                  <button
                    type="button"
                    onClick={onClearAllDrafts}
                    className="shrink-0 text-[11px] font-bold text-red-500 underline underline-offset-2"
                  >
                    {t.clearCartBtn}
                  </button>
                </div>

                {draftItems.map((item) => {
                  const disp = getDraftDisplay(item, lang);
                  const linePricing = resolveDraftLinePricing(item);
                  const isUnitLine =
                    linePricing.mode === "unit" || linePricing.mode === "tiered";
                  return (
                  <div
                    key={item.id}
                    className="ed-card flex items-center gap-3 rounded-2xl p-3"
                  >
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--bg-muted)]">
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={disp.title}
                          decoding="async"
                          className="h-10 w-10 object-contain"
                        />
                      ) : (
                        <ShoppingBag className="h-5 w-5 text-[var(--ink)]" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-bold text-[var(--ink)]">
                        {disp.title}
                      </p>
                      <p className="truncate text-[11px] text-[var(--ink-muted)]">
                        {disp.subtitle}
                        {linePricing.mode === "tiered"
                          ? ` · +${item.quantity.toLocaleString("id-ID")}`
                          : ""}
                      </p>
                      {item.targetInfo && (
                        <p className="mt-0.5 truncate text-[10.5px] font-semibold text-[var(--ink-body)]">
                          {t.accountPrefix} {item.targetInfo}
                        </p>
                      )}
                      <p className="mt-1 text-xs font-extrabold text-[var(--ink)]">
                        {linePricing.subtotal > 0
                          ? formatRupiah(linePricing.subtotal, lang)
                          : linePricing.isFreeBonus
                            ? lang === "en"
                              ? "Free Bonus"
                              : "Bonus Gratis"
                            : t.priceAdminConfirm}
                      </p>
                    </div>

                    <div className="flex shrink-0 flex-col items-end gap-2">
                      <button
                        type="button"
                        onClick={() => onRemoveDraft(item.id)}
                        aria-label={`Hapus ${item.title}`}
                        className="p-1 text-[var(--ink-muted)] hover:text-red-500"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                      {isUnitLine ? (
                        <span className="rounded-full bg-[var(--lime)] px-2 py-0.5 text-[10px] font-bold text-[var(--lime-ink)]">
                          {linePricing.mode === "tiered"
                            ? `+${(item.quantity / 1000).toLocaleString("id-ID")}K`
                            : t.unitFixedBadge.split(" · ")[0]}
                        </span>
                      ) : (
                      <div className="inline-flex items-center rounded-full border border-[var(--border)] bg-[var(--bg)] p-0.5">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateDraftQty(item.id, item.quantity - 1)
                          }
                          aria-label="Kurangi jumlah"
                          className="flex h-7 w-7 items-center justify-center rounded-full text-[var(--ink)]"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <input
                          type="number"
                          inputMode="numeric"
                          min={1}
                          value={item.quantity}
                          onChange={(e) => {
                            const val = parseInt(e.target.value, 10);
                            onUpdateDraftQty(
                              item.id,
                              Number.isFinite(val) && val > 0 ? val : 1,
                            );
                          }}
                          aria-label={`Jumlah ${item.title}`}
                          className="tabular-nums w-12 bg-transparent text-center text-xs font-bold text-[var(--ink)] focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateDraftQty(item.id, item.quantity + 1)
                          }
                          aria-label="Tambah jumlah"
                          className="flex h-7 w-7 items-center justify-center rounded-full text-[var(--ink)]"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      )}
                    </div>
                  </div>
                  );
                })}

                {selectedAssets.map((entry) => {
                  const assetKey = entry.packId ?? entry.item.p;
                  const assetName = getAssetEntryDisplay(entry, lang);
                  const linePricing = resolveAssetLinePricing(entry);
                  const isUnitAsset = linePricing.mode === "unit" || Boolean(entry.packId);
                  const subDisplay =
                    entry.item.s && entry.item.s !== "Semua"
                      ? ` · ${getAssetSubLabel(entry.item.s, lang)}`
                      : "";
                  return (
                    <div
                      key={assetKey}
                      className="ed-card flex items-center gap-3 rounded-2xl p-3"
                    >
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--bg-muted)] p-1">
                        <img
                          src={entry.item.p}
                          alt={assetName}
                          decoding="async"
                          className="h-full w-full object-contain"
                        />
                      </div>

                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-bold text-[var(--ink)]">
                          {assetName}
                        </p>
                        <p className="truncate text-[11px] text-[var(--ink-muted)]">
                          {groupLabels[entry.group]}
                          {subDisplay}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                          <span className="inline-block rounded-full bg-[var(--lime)] px-2 py-0.5 text-[10.5px] font-bold text-[var(--lime-ink)]">
                            {formatAssetQty(entry, lang)}
                          </span>
                          <span className="tabular-nums text-[11px] font-extrabold text-[var(--ink)]">
                            {linePricing.subtotal > 0
                              ? formatRupiah(linePricing.subtotal, lang)
                              : t.priceViaAdminWa}
                          </span>
                        </div>
                      </div>

                      <div className="flex shrink-0 flex-col items-end gap-2">
                        <button
                          type="button"
                          onClick={() => onRemoveAsset(assetKey)}
                          aria-label={`Hapus ${entry.item.n}`}
                          className="p-1 text-[var(--ink-muted)] hover:text-red-500"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                        {!entry.modeLabel && !entry.packId && !isUnitAsset && (
                          <div className="inline-flex items-center rounded-full border border-[var(--border)] bg-[var(--bg)] p-0.5">
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateAssetQty(
                                  entry.item.p,
                                  entry.quantity - 1,
                                )
                              }
                              aria-label="Kurangi jumlah item"
                              className="flex h-7 w-7 items-center justify-center rounded-full text-[var(--ink)]"
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <input
                              type="number"
                              inputMode="numeric"
                              min={1}
                              value={entry.quantity}
                              onChange={(e) => {
                                const val = parseInt(e.target.value, 10);
                                onUpdateAssetQty(
                                  entry.item.p,
                                  Number.isFinite(val) && val > 0 ? val : 1,
                                );
                              }}
                              aria-label={`Jumlah ${entry.item.n}`}
                              className="tabular-nums w-12 bg-transparent text-center text-[11.5px] font-bold text-[var(--ink)] focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateAssetQty(
                                  entry.item.p,
                                  entry.quantity + 1,
                                )
                              }
                              aria-label="Tambah jumlah item"
                              className="flex h-7 w-7 items-center justify-center rounded-full text-[var(--ink)]"
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
                {bundleAdjustments.map((b) => (
                  <div
                    key={b.id}
                    className="flex items-center justify-between gap-2 rounded-2xl border border-[var(--border)] bg-[var(--lime)]/45 px-3.5 py-2.5 text-xs"
                  >
                    <span className="font-bold text-[var(--ink)]">
                      {lang === "en" ? b.labelEn : b.labelId}
                    </span>
                    <span className="tabular-nums shrink-0 font-extrabold text-[var(--ink)]">
                      -{formatRupiah(b.discount, lang)}
                    </span>
                  </div>
                ))}
              </>
            )}
          </>
        )}

        {mode === "cart" && checkoutStep === "checkout" && (
          <form
            id="pevita-checkout-form"
            onSubmit={handleCheckoutSubmit}
            className="space-y-3.5"
          >
            <div className="ed-card rounded-2xl p-3.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[var(--ink-muted)]">
                  {t.totalItemsLabel}
                </span>
                <span className="font-bold text-[var(--ink)]">
                  {totalLineCount} {t.itemUnit}
                </span>
              </div>
              {bundleAdjustments.length > 0 && (
                <div className="mt-2 space-y-1 border-t border-[var(--border)] pt-2 text-xs">
                  {bundleAdjustments.map((b) => (
                    <div key={b.id} className="flex items-center justify-between gap-2">
                      <span className="text-[var(--ink-muted)]">
                        {lang === "en" ? b.labelEn : b.labelId}
                      </span>
                      <span className="tabular-nums font-bold text-[var(--ink)]">
                        -{formatRupiah(b.discount, lang)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
              {fixedPriceTotal > 0 && (
                <div className="mt-2 space-y-1 border-t border-[var(--border)] pt-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[var(--ink-muted)]">
                      {t.subtotalFixedLabel}
                    </span>
                    <span className="font-extrabold text-[var(--ink)]">
                      {formatRupiah(fixedPriceTotal, lang)}
                    </span>
                  </div>
                  {appliedVoucher && paymentId === "qris" && !hasCustomPriceItems && (
                    <>
                      <div className="flex items-center justify-between text-emerald-600">
                        <span className="font-semibold">
                          {t.voucherDiscountLabel(appliedVoucher.code)}
                        </span>
                        <span className="font-bold">
                          -{formatRupiah(appliedVoucher.discount, lang)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between pt-0.5">
                        <span className="font-bold text-[var(--ink)]">
                          {t.voucherTotalPayLabel}
                        </span>
                        <span className="font-extrabold text-[var(--cobalt)]">
                          {formatRupiah(effectiveCheckoutTotal, lang)}
                        </span>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>

            {needsTownshipTarget && (
              <div className="ed-card rounded-2xl p-3.5">
                <label className="mb-1.5 block text-xs font-bold text-[var(--ink)]">
                  {t.townNameLabel}
                </label>
                <input
                  type="text"
                  value={townshipTarget}
                  onChange={(e) => setTownshipTarget(e.target.value)}
                  placeholder={t.townNamePlaceholder}
                  className="h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] px-3.5 text-xs text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--cobalt)] focus:outline-none"
                />
              </div>
            )}

            <div className="ed-card rounded-2xl p-3.5">
              <label className="mb-1.5 block text-xs font-bold text-[var(--ink)]">
                {t.waNumberLabel}
              </label>
              <input
                type="tel"
                value={buyerContact}
                onChange={(e) => setBuyerContact(e.target.value)}
                placeholder={t.waNumberPlaceholder}
                className="h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] px-3.5 text-xs text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--cobalt)] focus:outline-none"
              />
            </div>

            <div className="ed-card space-y-2 rounded-2xl p-3.5">
              <label className="block text-xs font-bold text-[var(--ink)]">
                {t.paymentMethodLabel}
              </label>
              <div className="space-y-2">
                {PAYMENT_METHODS.map((method) => {
                  const active = paymentId === method.id;
                  const payCopy =
                    t.paymentMethods[method.id as keyof typeof t.paymentMethods];
                  return (
                    <button
                      key={method.id}
                      type="button"
                      onClick={() => setPaymentId(method.id)}
                      className={`w-full rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                        active
                          ? "border-[var(--cobalt)] bg-[var(--bg-muted)]"
                          : "border-[var(--border)] bg-[var(--bg)]"
                      }`}
                    >
                      <p className="text-xs font-bold text-[var(--ink)]">
                        {payCopy?.name ?? method.name}
                      </p>
                      <p className="text-[11px] text-[var(--ink-muted)]">
                        {payCopy?.note ?? method.note}
                      </p>
                    </button>
                  );
                })}
              </div>

              {paymentId === "qris" ? (
                <div className="mt-2 flex flex-col items-center rounded-2xl border border-[var(--border)] bg-[var(--bg-muted)] p-3.5 text-center">
                  <span className="mono-font mb-1.5 rounded-full bg-[var(--bg-card)] px-2.5 py-0.5 text-[10px] font-bold text-[var(--ink)]">
                    QRIS · {STORE_CONFIG.qrisMerchantName}
                  </span>
                  <p className="text-[11.5px] leading-relaxed text-[var(--ink-body)]">
                    {fixedPriceTotal > 0 && !hasCustomPriceItems
                      ? t.qrisCheckoutHint
                      : t.qrisGuide}
                  </p>
                </div>
              ) : (
                <div className="mt-2 flex flex-col items-center rounded-2xl border border-[var(--border)] bg-[var(--bg-muted)] p-3.5 text-center">
                  <span className="mono-font mb-1.5 rounded-full bg-[var(--bg-card)] px-2.5 py-0.5 text-[10px] font-bold text-[var(--ink)]">
                    INTERNATIONAL · WHATSAPP ADMIN
                  </span>
                  <p className="text-[11.5px] leading-relaxed text-[var(--ink-body)]">
                    {t.intlWaHint}
                  </p>
                </div>
              )}
            </div>

            {paymentId === "qris" && fixedPriceTotal > 0 && !hasCustomPriceItems && (
              <div className="ed-card space-y-2 rounded-2xl p-3.5">
                <label className="flex items-center gap-1.5 text-xs font-bold text-[var(--ink)]">
                  <Tag className="h-3.5 w-3.5 text-[var(--cobalt)]" />
                  <span>{t.voucherTitle}</span>
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    maxLength={24}
                    value={voucherInput}
                    disabled={Boolean(appliedVoucher)}
                    onChange={(e) => {
                      setVoucherInput(e.target.value.toUpperCase());
                      if (voucherError) setVoucherError("");
                    }}
                    placeholder={t.voucherPlaceholder}
                    className="mono-font h-10 min-w-0 flex-1 rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] px-3 text-xs font-bold uppercase text-[var(--ink)] placeholder:font-normal placeholder:normal-case placeholder:text-[var(--ink-muted)] focus:border-[var(--cobalt)] focus:outline-none disabled:opacity-75"
                  />
                  {appliedVoucher ? (
                    <button
                      type="button"
                      onClick={() => {
                        setAppliedVoucher(null);
                        setVoucherInput("");
                        setVoucherError("");
                      }}
                      className="h-10 shrink-0 rounded-xl border border-red-200 bg-red-50 px-3.5 text-xs font-bold text-red-600 active:scale-95"
                    >
                      {t.voucherRemoveBtn}
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={voucherChecking}
                      onClick={() => void handleApplyVoucher()}
                      className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[var(--cobalt)] px-4 text-xs font-bold text-[var(--cobalt-ink)] active:scale-95 disabled:opacity-65"
                    >
                      {voucherChecking && (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      )}
                      <span>
                        {voucherChecking ? t.voucherChecking : t.voucherApplyBtn}
                      </span>
                    </button>
                  )}
                </div>
                {appliedVoucher && (
                  <p className="text-[11px] font-bold text-emerald-600">
                    {t.voucherAppliedMsg(
                      appliedVoucher.code,
                      formatRupiah(appliedVoucher.discount, lang),
                    )}
                  </p>
                )}
                {voucherError && (
                  <p className="text-[11px] font-semibold text-red-600">
                    {voucherError}
                  </p>
                )}
              </div>
            )}

            <div className="ed-card rounded-2xl p-3.5">
              <label className="mb-1.5 block text-xs font-bold text-[var(--ink)]">
                {t.noteLabel}
              </label>
              <textarea
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={t.notePlaceholder}
                className="w-full resize-none rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] p-3 text-xs text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--cobalt)] focus:outline-none"
              />
            </div>

            {formError && (
              <p className="rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700">
                {formError}
              </p>
            )}
          </form>
        )}

        {mode === "orders" && (
          <>
            {orders.length === 0 ? (
              <div className="ed-card rounded-3xl p-8 text-center">
                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--bg-muted)] text-[var(--ink-muted)]">
                  <ClipboardList className="h-6 w-6" />
                </div>
                <p className="display-font text-base font-extrabold text-[var(--ink)]">
                  {t.ordersEmptyTitle}
                </p>
                <p className="mt-1 text-xs text-[var(--ink-muted)]">
                  {t.ordersEmptyDesc}
                </p>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between gap-2 rounded-2xl border border-[var(--border)] bg-[var(--bg-muted)] px-3.5 py-2.5">
                  <p className="text-[11.5px] leading-snug text-[var(--ink-body)]">
                    {t.ordersArchiveHint}
                  </p>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete({ type: "all" })}
                    className="shrink-0 text-[11px] font-bold text-red-500 underline underline-offset-2"
                  >
                    {t.clearOrdersBtn}
                  </button>
                </div>

                {orders.map((order) => {
                  const isPaid =
                    order.status === "PAID" ||
                    order.status === "PROCESSED" ||
                    order.status === "Selesai";
                  const isPendingQris =
                    order.status === "PENDING" && Boolean(order.qrisPayload);
                  const isExpired = order.status === "EXPIRED";
                  const displayPayTotal = order.payAmount ?? order.totalAmount;
                  const statusLabel =
                    order.status === "PAID"
                      ? t.statusPaid
                      : order.status === "PROCESSED" || order.status === "Selesai"
                        ? t.statusProcessed
                        : order.status === "EXPIRED"
                          ? t.statusExpired
                          : isPendingQris
                            ? t.statusPending
                            : order.status === "QUOTE"
                              ? t.statusQuote
                              : t.statusWaiting;

                  const badgeStyle = isPaid
                    ? "bg-emerald-600 text-white shadow-sm"
                    : isExpired
                      ? "bg-red-100 text-red-700 border border-red-200"
                      : isPendingQris
                        ? "bg-[var(--cobalt)]/12 text-[var(--cobalt)] border border-[var(--cobalt)]/30"
                        : "bg-[var(--lime)] text-[var(--lime-ink)]";

                  return (
                    <div
                      key={order.orderId}
                      className={`ed-card space-y-3 rounded-2xl p-4 ${
                        isPaid ? "ring-2 ring-emerald-500/45" : ""
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-[13px] font-bold text-[var(--ink)]">
                            {order.orderId}
                          </p>
                          <p className="text-[11px] text-[var(--ink-muted)]">
                            {formatDateTime(order.createdAt, lang)} ·{" "}
                            {order.paymentMethodName}
                          </p>
                        </div>
                        <span
                          className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[10.5px] font-bold ${badgeStyle}`}
                        >
                          {isPaid ? (
                            <ShieldCheck className="h-3.5 w-3.5" />
                          ) : isPendingQris ? (
                            <Clock className="h-3 w-3" />
                          ) : (
                            <CheckCircle2 className="h-3 w-3" />
                          )}
                          {statusLabel}
                        </span>
                      </div>

                      {isPendingQris && order.qrisPayload && (
                        <DynamicQrisCard
                          orderId={order.orderId}
                          qrisPayload={order.qrisPayload}
                          baseAmount={order.baseAmount ?? order.totalAmount}
                          uniqueCode={order.uniqueCode ?? 0}
                          payAmount={displayPayTotal}
                          expiresAt={order.expiresAt}
                          lang={lang}
                          checking={checkingOrderId === order.orderId}
                          pendingFeedback={manualFeedback[order.orderId]}
                          onCheckStatus={() => void syncOrderStatus(order.orderId, false)}
                        />
                      )}

                      {isPaid && (
                        <>
                          <div className="flex items-start gap-2.5 rounded-xl border border-emerald-500/40 bg-emerald-500/12 px-3.5 py-3">
                            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                            <div className="min-w-0 text-[11.5px] leading-snug">
                              <p className="font-extrabold text-emerald-700">
                                {t.paidSuccessBanner}
                              </p>
                              <p className="mt-0.5 text-[11px] text-[var(--ink-body)]">
                                {t.paidSuccessSubtext}
                              </p>
                              {order.paidAt && (
                                <p className="mt-1 text-[10.5px] font-medium text-emerald-700">
                                  {formatDateTime(order.paidAt, lang)}
                                  {order.payerSender
                                    ? ` · ${order.payerSender}`
                                    : ""}
                                </p>
                              )}
                            </div>
                          </div>

                          <OrderReviewBox
                            order={order}
                            lang={lang}
                            onMarkReviewed={() =>
                              onUpdateOrder({ ...order, reviewed: true })
                            }
                            onReviewSubmitted={onReviewSubmitted}
                          />
                        </>
                      )}

                      {order.voucherCode && (order.voucherDiscount ?? 0) > 0 && (
                        <div className="flex items-center justify-between rounded-xl border border-emerald-500/25 bg-emerald-500/8 px-3 py-2 text-[11px]">
                          <span className="font-bold text-emerald-700">
                            {t.voucherDiscountLabel(order.voucherCode)}
                          </span>
                          <span className="font-extrabold text-emerald-700">
                            -{formatRupiah(order.voucherDiscount ?? 0, lang)}
                          </span>
                        </div>
                      )}

                      <div className="space-y-1.5 rounded-xl bg-[var(--bg-muted)] p-2.5">
                        {order.items.map((item, idx) => (
                          <div
                            key={`${order.orderId}-${idx}`}
                            className="flex items-start justify-between gap-2 text-[11.5px]"
                          >
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-[var(--ink)]">
                                {item.productName}{" "}
                                <span className="text-[var(--ink-muted)]">
                                  ({item.quantity.toLocaleString("id-ID")}×)
                                </span>
                              </p>
                              <p className="truncate text-[10.5px] text-[var(--ink-muted)]">
                                {item.variantLabel} · {item.targetPrimary}
                              </p>
                            </div>
                            <span className="shrink-0 font-semibold text-[var(--ink)]">
                              {item.subtotal > 0
                                ? formatRupiah(item.subtotal, lang)
                                : t.confirmShort}
                            </span>
                          </div>
                        ))}
                      </div>

                      <div className="flex items-center justify-between pt-1">
                        <div>
                          <p className="text-[10.5px] text-[var(--ink-muted)]">
                            {isPendingQris || order.uniqueCode
                              ? t.totalPayLabel
                              : t.recordedTotalLabel}
                          </p>
                          <p className="text-[13px] font-extrabold text-[var(--ink)]">
                            {displayPayTotal > 0
                              ? formatRupiah(displayPayTotal, lang)
                              : t.confirmAdminWa}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmDelete({
                                type: "single",
                                orderId: order.orderId,
                              })
                            }
                            aria-label={`${t.deleteInvoiceLabel} ${order.orderId}`}
                            title={t.deleteInvoiceLabel}
                            className="flex h-9 w-9 items-center justify-center rounded-full border border-red-200 bg-red-50 text-red-600 active:scale-95"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                          <a
                            href={buildWhatsAppOrderUrl(order, lang)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-bold active:scale-95 ${
                              isPaid
                                ? "bg-emerald-600 text-white"
                                : "bg-[var(--cobalt)] text-[var(--cobalt-ink)]"
                            }`}
                          >
                            <span>
                              {isPaid ? t.paidConfirmWaBtn : t.sendToWaBtn}
                            </span>
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        </div>
                      </div>
                    </div>
                  );
                })}
                {bundleAdjustments.map((b) => (
                  <div
                    key={b.id}
                    className="flex items-center justify-between gap-2 rounded-2xl border border-[var(--border)] bg-[var(--lime)]/45 px-3.5 py-2.5 text-xs"
                  >
                    <span className="font-bold text-[var(--ink)]">
                      {lang === "en" ? b.labelEn : b.labelId}
                    </span>
                    <span className="tabular-nums shrink-0 font-extrabold text-[var(--ink)]">
                      -{formatRupiah(b.discount, lang)}
                    </span>
                  </div>
                ))}
              </>
            )}
          </>
        )}
      </div>

      {/* Inline Editorial Bottom CTA (in normal flow, never overlaps QRIS or jumps on scroll) */}
      {mode === "cart" && totalLineCount > 0 && (
        <div className="mt-5 space-y-2.5">
          {isBelowMinOrder && (
            <div className="rounded-2xl border border-amber-300/80 bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-900">
              {t.minOrderBanner(
                formatRupiah(MIN_ORDER_IDR, lang),
                formatRupiah(minOrderShortfall, lang),
              )}
            </div>
          )}
          {isBelowMinAfterVoucher && (
            <div className="rounded-2xl border border-amber-300/80 bg-amber-50 px-3.5 py-2.5 text-xs font-semibold text-amber-900">
              {t.minOrderAfterVoucherErr(formatRupiah(MIN_ORDER_IDR, lang))}
            </div>
          )}
          {checkoutStep === "cart" ? (
            <div className="ed-card flex items-center justify-between gap-3 rounded-full p-2 pl-4">
              <div className="min-w-0">
                <p className="text-[10.5px] text-[var(--ink-muted)]">
                  {fixedPriceTotal > 0
                    ? t.estFixedLabel
                    : t.readyCheckoutLabel(totalLineCount)}
                </p>
                <p className="truncate text-xs font-extrabold text-[var(--ink)]">
                  {fixedPriceTotal > 0
                    ? formatRupiah(fixedPriceTotal, lang)
                    : t.confirmWaPriceShort}
                  {fixedPriceTotal > 0 && hasCustomPriceItems
                    ? " + Custom"
                    : ""}
                </p>
              </div>
              <button
                type="button"
                disabled={isBelowMinOrder}
                onClick={() => {
                  onScrollTop?.();
                  window.scrollTo({ top: 0, behavior: "smooth" });
                  setCheckoutStep("checkout");
                }}
                className="h-10 shrink-0 rounded-full bg-[var(--cobalt)] px-4 text-xs font-bold text-[var(--cobalt-ink)] active:scale-95 disabled:cursor-not-allowed disabled:opacity-45"
              >
                {t.proceedCheckoutBtn(totalLineCount)}
              </button>
            </div>
          ) : (
            <button
              type="submit"
              form="pevita-checkout-form"
              disabled={isSubmitting || isBelowMinOrder || isBelowMinAfterVoucher}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[var(--cobalt)] text-xs font-bold text-[var(--cobalt-ink)] shadow-lg active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>
                {isSubmitting
                  ? t.creatingInvoiceBtn
                  : paymentId === "qris"
                    ? t.createInvoiceBtn
                    : t.createInvoiceWaBtn}
              </span>
            </button>
          )}
        </div>
      )}
      {confirmDelete && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setConfirmDelete(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-5 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="ed-card w-full max-w-xs space-y-4 rounded-3xl p-5 shadow-2xl"
          >
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-red-50 text-red-600 border border-red-200">
                <Trash2 className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <h3 className="display-font text-sm font-extrabold text-[var(--ink)]">
                  {confirmDelete.type === "all"
                    ? t.confirmDeleteAllTitle
                    : t.confirmDeleteSingleTitle(confirmDelete.orderId)}
                </h3>
                <p className="mt-1 text-[11.5px] leading-snug text-[var(--ink-muted)]">
                  {t.confirmDeleteDesc}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="h-10 rounded-full border border-[var(--border-strong)] bg-[var(--bg)] text-xs font-bold text-[var(--ink)] active:scale-95"
              >
                {t.cancelDeleteBtn}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (confirmDelete.type === "all") {
                    onClearOrders();
                  } else {
                    onDeleteOrder(confirmDelete.orderId);
                  }
                  setConfirmDelete(null);
                }}
                className="h-10 rounded-full bg-red-600 text-xs font-bold text-white shadow-sm active:scale-95"
              >
                {t.confirmDeleteBtn}
              </button>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
}
