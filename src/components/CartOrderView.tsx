import { motion } from "framer-motion";
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { PAYMENT_METHODS, STORE_CONFIG } from "../config/store";
import {
  computeCartBundleAdjustments,
  computeSpecPrice,
  getAssetPricing,
  getGalleryPackAllPrice,
  getServiceOptionPricing,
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
  onDeleteOrder: (orderId: string) => void;
  onClearOrders: () => void;
  onSwitchMode: (mode: "cart" | "orders") => void;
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
        : entry.item.n;
    if (sub && sub !== "Semua" && lang === "en") {
      return `${baseName} (${getAssetSubLabel(sub, "en")})`;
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
  onDeleteOrder,
  onClearOrders,
  onSwitchMode,
}: CartOrderViewProps) {
  const t = UI_COPY[lang];
  const groupLabels = GROUP_LABELS_BY_LANG[lang];
  const [checkoutStep, setCheckoutStep] = useState<"cart" | "checkout">("cart");
  const [townshipTarget, setTownshipTarget] = useState("");
  const [buyerContact, setBuyerContact] = useState("");
  const [paymentId, setPaymentId] = useState<string>(PAYMENT_METHODS[0].id);
  const [note, setNote] = useState("");
  const [formError, setFormError] = useState("");

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
    setCheckoutStep("cart");
    setFormError("");
  }, [mode]);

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
  const needsTownshipTarget = useMemo(
    () =>
      selectedAssets.length > 0 ||
      draftItems.some((item) => !item.targetInfo?.trim()),
    [draftItems, selectedAssets],
  );

  const selectedPayment =
    PAYMENT_METHODS.find((m) => m.id === paymentId) ?? PAYMENT_METHODS[0];

  const handleCheckoutSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (totalLineCount === 0) {
      setFormError(t.emptyCartTitle);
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
            .map((b) =>
              `${lang === "en" ? b.labelEn : b.labelId} (-${formatRupiah(b.discount, lang)})`,
            )
            .join(", ")
        : "";
    const mergedNote = [note.trim(), bundleSummaryText]
      .filter(Boolean)
      .join(" | ");

    const newOrder: OrderRecord = {
      orderId: generateOrderId(),
      createdAt: new Date().toISOString(),
      items: orderItems,
      totalAmount: fixedPriceTotal,
      paymentMethodName: localizedPayName,
      buyerContact: buyerContact.trim(),
      note: mergedNote || undefined,
      status: "Menunggu Konfirmasi Admin",
    };

    onCreateOrder(newOrder);
    onClearAllDrafts();
    setNote("");
    setFormError("");
    setCheckoutStep("cart");

    const waUrl = buildWhatsAppOrderUrl(newOrder, lang);
    window.open(waUrl, "_blank", "noopener,noreferrer");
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
                <div className="mt-2 flex items-center justify-between border-t border-[var(--border)] pt-2 text-xs">
                  <span className="text-[var(--ink-muted)]">
                    {t.subtotalFixedLabel}
                  </span>
                  <span className="font-extrabold text-[var(--ink)]">
                    {formatRupiah(fixedPriceTotal, lang)}
                  </span>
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

              {paymentId === "qris" && (
                <div
                  data-protect-media="true"
                  className="mt-2 flex flex-col items-center rounded-2xl border border-[var(--border)] bg-[var(--bg-muted)] p-3.5"
                >
                  <span className="mono-font mb-2 rounded-full bg-[var(--bg-card)] px-2.5 py-0.5 text-[10px] font-bold text-[var(--ink)]">
                    QRIS · {STORE_CONFIG.qrisMerchantName}
                  </span>
                  <img
                    src={STORE_CONFIG.qrisImage}
                    alt={`QRIS ${STORE_CONFIG.qrisMerchantName}`}
                    decoding="async"
                    className="w-56 rounded-xl border border-[var(--border)] bg-white p-1.5 shadow-sm object-contain"
                  />
                  <p className="mt-2.5 text-center text-[11px] text-[var(--ink-muted)]">
                    {t.qrisGuide}
                  </p>
                </div>
              )}
            </div>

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
                    onClick={onClearOrders}
                    className="shrink-0 text-[11px] font-bold text-red-500 underline underline-offset-2"
                  >
                    {t.clearOrdersBtn}
                  </button>
                </div>

                {orders.map((order) => (
                <div
                  key={order.orderId}
                  className="ed-card space-y-2.5 rounded-2xl p-4"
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
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--lime)] px-2.5 py-1 text-[10.5px] font-bold text-[var(--lime-ink)]">
                      <CheckCircle2 className="h-3 w-3" />
                      {t.statusWaiting}
                    </span>
                  </div>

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
                        {t.recordedTotalLabel}
                      </p>
                      <p className="text-[13px] font-extrabold text-[var(--ink)]">
                        {order.totalAmount > 0
                          ? formatRupiah(order.totalAmount, lang)
                          : t.confirmAdminWa}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onDeleteOrder(order.orderId)}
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
                        className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[var(--cobalt)] px-3.5 text-xs font-bold text-[var(--cobalt-ink)] active:scale-95"
                      >
                        <span>{t.sendToWaBtn}</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  </div>
                </div>
                ))}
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
        <div className="mt-5">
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
                onClick={() => {
                  onScrollTop?.();
                  window.scrollTo({ top: 0, behavior: "smooth" });
                  setCheckoutStep("checkout");
                }}
                className="h-10 shrink-0 rounded-full bg-[var(--cobalt)] px-4 text-xs font-bold text-[var(--cobalt-ink)] active:scale-95"
              >
                {t.proceedCheckoutBtn(totalLineCount)}
              </button>
            </div>
          ) : (
            <button
              type="submit"
              form="pevita-checkout-form"
              className="h-12 w-full rounded-full bg-[var(--cobalt)] text-xs font-bold text-[var(--cobalt-ink)] shadow-lg active:scale-[0.98]"
            >
              {t.createInvoiceBtn}
            </button>
          )}
        </div>
      )}
    </motion.div>
  );
}
