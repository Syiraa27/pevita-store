import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
} from "lucide-react";
import { useEffect, useState } from "react";
import {
  computeSpecPrice,
  formatShortRate,
  getAssetPricing,
  getServiceOptionPricing,
} from "../data/pricing";
import { getServiceOptionThumb } from "../data/townshipServices";
import { formatRupiah } from "../utils/format";
import {
  UI_COPY,
  getAssetName,
  getAssetSubLabel,
  getServiceOptionLabel,
  getServiceTitle,
  type Lang,
} from "../i18n";
import type {
  AssetGroupId,
  AssetItem,
  TownshipServiceCategory,
} from "../types/store";
import {
  BlueprintBackdrop,
  KineticChars,
  KineticMediaReveal,
  KineticSequenceItem,
  KineticWordStream,
} from "./KineticText";

export interface ItemDetailTarget {
  kind: "asset" | "serviceOption";
  group?: AssetGroupId;
  item?: AssetItem;
  categoryTitle: string;
  service?: TownshipServiceCategory;
  optionLabel?: string;
}

interface ItemDetailViewProps {
  target: ItemDetailTarget;
  lang: Lang;
  initialQuantity: number;
  isAlreadyInCart: boolean;
  relatedAssets: AssetItem[];
  relatedOptions: string[];
  onBack: () => void;
  onSave: (quantity: number) => void;
  onRemove: () => void;
  onSelectRelatedAsset: (item: AssetItem) => void;
  onSelectRelatedOption: (label: string) => void;
  onOpenCart: () => void;
}

const QTY_PRESETS = [1, 5, 10, 100, 500, 1000] as const;

export function ItemDetailView({
  target,
  lang,
  initialQuantity,
  isAlreadyInCart,
  relatedAssets,
  relatedOptions,
  onBack,
  onSave,
  onRemove,
  onSelectRelatedAsset,
  onSelectRelatedOption,
  onOpenCart,
}: ItemDetailViewProps) {
  const t = UI_COPY[lang];
  const [qtyInput, setQtyInput] = useState(
    initialQuantity > 0 ? initialQuantity : 1,
  );
  const [savedFeedback, setSavedFeedback] = useState(false);

  const itemTitle =
    target.kind === "asset"
      ? target.item
        ? getAssetName(target.item, lang)
        : "Township Item"
      : getServiceOptionLabel(target.optionLabel ?? "Layanan Township", lang);

  const itemImage =
    target.kind === "asset"
      ? (target.item?.p ?? "")
      : getServiceOptionThumb(target.service, target.optionLabel);

  const localizedCategoryTitle = target.service
    ? getServiceTitle(target.service, lang)
    : target.categoryTitle;

  const itemSubLabel =
    target.kind === "asset"
      ? target.item?.s && target.item.s !== "Semua"
        ? getAssetSubLabel(target.item.s, lang)
        : localizedCategoryTitle
      : localizedCategoryTitle;

  const pricingSpec =
    target.kind === "asset" && target.group
      ? getAssetPricing(target.group, target.item)
      : target.service && target.optionLabel
        ? getServiceOptionPricing(target.service.id, target.optionLabel)
        : { mode: "quote" as const, basePrice: 0, baseQty: 1 };

  const isUnitOnly = pricingSpec.mode === "unit";
  const isTiered = pricingSpec.mode === "tiered" && Boolean(pricingSpec.tiers?.length);
  const effectiveQty = isUnitOnly ? 1 : qtyInput;
  const computedPrice = computeSpecPrice(pricingSpec, effectiveQty);
  const rateText = formatShortRate(pricingSpec, lang);
  const bonusNote = lang === "en" ? pricingSpec.bonusNoteEn : pricingSpec.bonusNoteId;
  const activePresets = pricingSpec.presets ?? QTY_PRESETS;

  const itemKey =
    target.kind === "asset"
      ? (target.item?.p ?? itemTitle)
      : `${target.service?.id ?? "svc"}-${target.optionLabel ?? itemTitle}`;

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
    setQtyInput(initialQuantity > 0 ? initialQuantity : 1);
    setSavedFeedback(false);
  }, [itemKey, initialQuantity]);

  const handleSaveClick = () => {
    const cleanQty = isUnitOnly ? 1 : Math.max(1, qtyInput);
    onSave(cleanQty);
    setSavedFeedback(true);
  };

  return (
    <motion.div
      key={`detail-${itemKey}`}
      initial={{ opacity: 0, x: 26 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
      className="px-4 pb-10 pt-3"
    >
      {/* Breadcrumb + Back */}
      <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
        <span className="mono-font truncate text-[11px] font-medium text-[var(--ink-muted)]">
          {t.detailItemCrumb(itemSubLabel)}
        </span>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-card)] px-3.5 text-xs font-bold text-[var(--ink)] active:scale-95"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>{t.back}</span>
        </button>
      </div>

      {/* Showcase Image Stage with Subtle Blueprint Backdrop */}
      <KineticMediaReveal immediate delay={0.06} className="mt-4">
        <div className="ed-card relative h-56 w-full overflow-hidden rounded-3xl bg-[var(--bg-muted)]">
          <BlueprintBackdrop label={localizedCategoryTitle.toUpperCase()} />
          <div className="relative z-10 flex h-full w-full items-center justify-center p-6">
            {itemImage && (
              <img
                src={itemImage}
                alt={itemTitle}
                className="max-h-full max-w-full object-contain drop-shadow-md"
              />
            )}
          </div>
          <span className="absolute left-3 top-3 z-10 rounded-full bg-[var(--lime)] px-3 py-1 text-[10.5px] font-bold text-[var(--lime-ink)]">
            {itemSubLabel}
          </span>
          <span className="tabular-nums absolute right-3 top-3 z-10 rounded-full border border-[var(--border)] bg-[var(--bg-card)]/95 px-3 py-1 text-[10.5px] font-extrabold text-[var(--ink)] shadow-sm">
            {rateText}
          </span>
        </div>
      </KineticMediaReveal>

      {/* Gradual Fade Heading + Code */}
      <div className="mt-4">
        <KineticChars
          as="h1"
          immediate
          delay={0.12}
          stagger={0.07}
          text={itemTitle}
          className="display-font text-[24px] font-extrabold leading-[1.12] tracking-tight text-[var(--ink)]"
          triggerKey={`item-title-${itemKey}`}
        />

        <KineticWordStream
          as="p"
          immediate
          delay={0.22}
          stagger={0.038}
          className="mt-1.5 text-xs leading-relaxed text-[var(--ink-muted)]"
          text={
            isUnitOnly
              ? t.detailDescUnit(localizedCategoryTitle)
              : target.kind === "asset" && target.item?.c
                ? t.detailDescAsset(target.item.c)
                : t.detailDescOpt(localizedCategoryTitle)
          }
          triggerKey={`item-desc-${itemKey}`}
        />

        {bonusNote && (
          <p className="mt-2 rounded-2xl border border-[var(--border)] bg-[var(--bg-muted)] px-3 py-2 text-[11px] font-semibold text-[var(--ink-body)]">
            {bonusNote}
          </p>
        )}
      </div>

      {/* Pricing & Quantity/Package Picker Card */}
      <KineticSequenceItem
        immediate
        index={1}
        baseDelay={0.22}
        className="mt-4"
        triggerKey={`item-qty-${itemKey}`}
      >
        <div className="ed-card space-y-3.5 rounded-3xl p-4">
          {isUnitOnly ? (
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="mono-font block text-[10px] font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
                  {t.unitFixedBadge}
                </span>
                <span className="text-xs font-bold text-[var(--ink)]">
                  {t.unitPackageTitle}
                </span>
              </div>
              <span className="tabular-nums display-font text-lg font-extrabold text-[var(--ink)]">
                {pricingSpec.basePrice > 0
                  ? formatRupiah(pricingSpec.basePrice, lang)
                  : rateText}
              </span>
            </div>
          ) : isTiered && pricingSpec.tiers ? (
            <div>
              <span className="mono-font mb-2 block text-[10.5px] font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
                {t.selectTierTitle}
              </span>
              <div className="space-y-2">
                {pricingSpec.tiers.map((tier) => {
                  const active = qtyInput === tier.qty;
                  return (
                    <button
                      key={tier.qty}
                      type="button"
                      onClick={() => {
                        setSavedFeedback(false);
                        setQtyInput(tier.qty);
                      }}
                      className={`flex min-h-[44px] w-full items-center justify-between rounded-2xl border px-3.5 py-2 text-left transition-colors ${
                        active
                          ? "border-[var(--cobalt)] bg-[var(--bg-muted)] ring-1 ring-[var(--cobalt)]"
                          : "border-[var(--border)] bg-[var(--bg)]"
                      }`}
                    >
                      <span className="text-xs font-bold text-[var(--ink)]">
                        {lang === "en" ? tier.labelEn : tier.labelId}
                      </span>
                      <span className="tabular-nums text-xs font-extrabold text-[var(--ink)]">
                        {formatRupiah(tier.price, lang)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[var(--ink)]">
                  {t.qtyCustomTitle}
                </span>
                <div className="flex items-center rounded-full border border-[var(--border-strong)] bg-[var(--bg)] p-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setSavedFeedback(false);
                      setQtyInput((q) => Math.max(1, q - 1));
                    }}
                    aria-label="Kurangi jumlah"
                    className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--ink)] active:bg-[var(--bg-muted)]"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={1}
                    value={qtyInput}
                    onChange={(e) => {
                      setSavedFeedback(false);
                      const val = parseInt(e.target.value, 10);
                      setQtyInput(Number.isFinite(val) && val > 0 ? val : 1);
                    }}
                    aria-label="Jumlah custom"
                    className="tabular-nums w-20 bg-transparent text-center text-sm font-extrabold text-[var(--ink)] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setSavedFeedback(false);
                      setQtyInput((q) => q + 1);
                    }}
                    aria-label="Tambah jumlah"
                    className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--ink)] active:bg-[var(--bg-muted)]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div>
                <span className="mono-font mb-1.5 block text-[10.5px] font-medium text-[var(--ink-muted)]">
                  {t.quickSelectTitle}:
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {activePresets.map((presetQty) => {
                    const active = qtyInput === presetQty;
                    return (
                      <button
                        key={presetQty}
                        type="button"
                        onClick={() => {
                          setSavedFeedback(false);
                          setQtyInput(presetQty);
                        }}
                        className={`tabular-nums h-10 rounded-full border text-xs font-bold transition-colors active:scale-95 ${
                          active
                            ? "border-[var(--cobalt)] bg-[var(--lime)] text-[var(--lime-ink)]"
                            : "border-[var(--border)] bg-[var(--bg)] text-[var(--ink-body)]"
                        }`}
                      >
                        {presetQty.toLocaleString("id-ID")}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-[var(--border)] pt-2.5">
                <span className="text-[11px] font-medium text-[var(--ink-muted)]">
                  {t.subtotalLabel} ({rateText})
                </span>
                <span className="tabular-nums display-font text-base font-extrabold text-[var(--ink)]">
                  {computedPrice > 0
                    ? formatRupiah(computedPrice, lang)
                    : t.confirmAdminWa}
                </span>
              </div>
            </>
          )}

          <div className="flex items-center gap-2 pt-1">
            {isAlreadyInCart && (
              <button
                type="button"
                onClick={() => {
                  onRemove();
                  onBack();
                }}
                aria-label="Hapus dari keranjang"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-red-300 bg-red-50 text-red-600 active:scale-95"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}

            <button
              type="button"
              onClick={handleSaveClick}
              className="h-11 flex-1 rounded-full bg-[var(--cobalt)] px-4 text-xs font-bold text-[var(--cobalt-ink)] active:scale-[0.98]"
            >
              {isUnitOnly
                ? isAlreadyInCart
                  ? t.saveUpdateUnit
                  : t.addToCartUnitBtn
                : isAlreadyInCart
                  ? t.saveUpdateCart(qtyInput.toLocaleString("id-ID"))
                  : t.addToCartBtn(qtyInput.toLocaleString("id-ID"))}
            </button>
          </div>

          {savedFeedback && (
            <div className="flex items-center justify-between gap-2 rounded-2xl bg-[var(--lime)] px-3.5 py-2.5 text-[var(--lime-ink)]">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold">
                <CheckCircle2 className="h-4 w-4" />
                {isUnitOnly
                  ? t.savedBannerUnit
                  : t.savedBanner(qtyInput.toLocaleString("id-ID"))}
              </span>
              <button
                type="button"
                onClick={onOpenCart}
                className="inline-flex items-center gap-1 rounded-full bg-[var(--midnight)] px-3 py-1 text-[11px] font-bold text-[var(--midnight-ink)]"
              >
                <ShoppingBag className="h-3 w-3" />
                <span>{t.cartShort}</span>
                <ArrowRight className="h-3 w-3" />
              </button>
            </div>
          )}
        </div>
      </KineticSequenceItem>

      {/* Sibling Items Strip for Seamless Next-Item Browsing */}
      {target.kind === "asset" && relatedAssets.length > 0 && (
        <section className="mt-7" aria-label={t.relatedAssetsTitle}>
          <KineticChars
            as="h2"
            text={`${t.relatedAssetsTitle} ${t.relatedHighlight}`}
            className="display-font text-base font-extrabold text-[var(--ink)]"
            triggerKey={`rel-h-${itemKey}`}
          />
          <div className="mt-2.5 grid grid-cols-3 gap-2.5">
            {relatedAssets.map((rel, idx) => {
              const relName = getAssetName(rel, lang);
              return (
              <KineticSequenceItem
                key={rel.p}
                index={idx}
                triggerKey={`rel-a-${rel.p}`}
              >
                <button
                  type="button"
                  onClick={() => onSelectRelatedAsset(rel)}
                  className="ed-card flex h-full w-full flex-col rounded-2xl p-1.5 text-left active:scale-95"
                >
                  <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-[var(--bg-muted)]">
                    <img
                      src={rel.p}
                      alt={relName}
                      loading="lazy"
                      className="absolute inset-0 m-auto max-h-[80%] max-w-[80%] object-contain"
                    />
                  </div>
                  <span className="mt-1.5 line-clamp-2 text-[10px] font-semibold leading-tight text-[var(--ink)]">
                    {relName}
                  </span>
                </button>
              </KineticSequenceItem>
              );
            })}
          </div>
        </section>
      )}

      {target.kind === "serviceOption" && relatedOptions.length > 0 && (
        <section className="mt-7" aria-label={t.relatedOptionsTitle}>
          <KineticChars
            as="h2"
            text={`${t.relatedOptionsTitle} ${t.relatedHighlight}`}
            className="display-font text-base font-extrabold text-[var(--ink)]"
            triggerKey={`rel-opt-${itemKey}`}
          />
          <div className="mt-2.5 grid grid-cols-2 gap-2">
            {relatedOptions.map((opt, idx) => (
              <KineticSequenceItem
                key={opt}
                index={idx}
                triggerKey={`rel-o-${opt}`}
              >
                <button
                  type="button"
                  onClick={() => onSelectRelatedOption(opt)}
                  className="ed-card flex w-full items-center justify-between gap-2 rounded-2xl px-3 py-2.5 text-left active:scale-95"
                >
                  <span className="line-clamp-1 text-xs font-bold text-[var(--ink)]">
                    {getServiceOptionLabel(opt, lang)}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]" />
                </button>
              </KineticSequenceItem>
            ))}
          </div>
        </section>
      )}
    </motion.div>
  );
}
