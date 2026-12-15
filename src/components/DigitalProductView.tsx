import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Expand,
  Minus,
  Plus,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { UI_COPY, getLocalizedProduct, type Lang } from "../i18n";
import type { DigitalProduct, OrderDraftItem } from "../types/store";
import { formatRupiah } from "../utils/format";

interface DigitalProductViewProps {
  product: DigitalProduct;
  lang: Lang;
  onBack: () => void;
  onAddDraft: (item: OrderDraftItem) => void;
}

export function DigitalProductView({
  product,
  lang,
  onBack,
  onAddDraft,
}: DigitalProductViewProps) {
  const localized = getLocalizedProduct(product, lang);
  const t = UI_COPY[lang];
  const [variantId, setVariantId] = useState(
    localized.variants[0]?.id ?? "",
  );
  const [quantity, setQuantity] = useState(1);
  const [targetPrimary, setTargetPrimary] = useState("");
  const [targetSecondary, setTargetSecondary] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
    setVariantId(localized.variants[0]?.id ?? "");
    setQuantity(1);
    setTargetPrimary("");
    setTargetSecondary("");
    setErrorMsg("");
    setLightboxIdx(null);
  }, [product.id]);

  const variant =
    localized.variants.find((v) => v.id === variantId) ??
    localized.variants[0];
  const subtotal = (variant?.price ?? localized.price) * quantity;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetPrimary.trim()) {
      setErrorMsg(t.requiredFieldError(localized.targetLabel));
      return;
    }
    setErrorMsg("");

    onAddDraft({
      id: `dp-${product.id}-${variant.id}-${Date.now()}`,
      title: localized.name,
      subtitle: variant.label,
      image: product.image,
      price: variant.price,
      quantity,
      targetInfo: targetSecondary.trim()
        ? `${targetPrimary.trim()} (${targetSecondary.trim()})`
        : targetPrimary.trim(),
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.16 }}
      className="px-4 pb-10 pt-3"
    >
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--border)]">
        <span className="mono-font text-[11px] font-medium text-[var(--ink-muted)]">
          ( {product.category === "workspace" ? t.badgeSewaApp : t.badgeScriptGg}{" "}
          · {localized.deliveryType} )
        </span>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-card)] px-3.5 text-xs font-bold text-[var(--ink)] active:scale-95"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>{t.back}</span>
        </button>
      </div>

      {/* Product Showcase Card */}
      <div className="ed-card mt-4 rounded-3xl p-4">
        <div className="flex items-center gap-3.5">
          <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--bg-muted)]">
            <img
              src={product.image}
              alt={localized.name}
              className="absolute inset-0 m-auto max-h-[80%] max-w-[80%] object-contain"
            />
          </div>
          <div className="min-w-0">
            <span
              className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                product.category === "workspace"
                  ? "bg-[var(--lime)] text-[var(--lime-ink)]"
                  : "bg-[var(--coral)] text-[var(--coral-ink)]"
              }`}
            >
              {localized.badge ?? localized.deliveryType}
            </span>
            <h1 className="display-font mt-1 text-xl font-extrabold leading-tight text-[var(--ink)]">
              {localized.name}
            </h1>
          </div>
        </div>
        <p className="mt-3 text-xs leading-relaxed text-[var(--ink-body)]">
          {localized.shortDesc}
        </p>

        {localized.highlights && localized.highlights.length > 0 && (
          <div className="mt-3.5 border-t border-[var(--border)] pt-3">
            <span className="mono-font block text-[10px] font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
              {t.includedFeaturesTitle}
            </span>
            <ul className="mt-2 space-y-1.5">
              {localized.highlights.map((feat, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2 text-[11.5px] leading-snug text-[var(--ink-body)]"
                >
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--cobalt)]" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* App / Script Screenshot Gallery Showcase */}
      {localized.gallery && localized.gallery.length > 0 && (
        <div className="ed-card mt-4 rounded-3xl p-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <span className="mono-font block text-[10.5px] font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
                {t.previewGalleryTitle}
              </span>
              <p className="mt-0.5 text-[11px] text-[var(--ink-muted)]">
                {t.previewGalleryHint}
              </p>
            </div>
            <span className="tabular-nums shrink-0 rounded-full bg-[var(--bg-muted)] px-2.5 py-0.5 text-[10px] font-bold text-[var(--ink)]">
              {t.screensCountLabel(localized.gallery.length)}
            </span>
          </div>

          <div className="no-scrollbar mt-3 flex snap-x snap-mandatory gap-2.5 overflow-x-auto pb-1">
            {localized.gallery.map((shot, idx) => (
              <button
                key={shot.src}
                type="button"
                onClick={() => setLightboxIdx(idx)}
                className="group relative w-[112px] shrink-0 snap-start rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-1.5 text-left transition-transform active:scale-95"
              >
                <div className="relative aspect-[9/17] w-full overflow-hidden rounded-xl bg-[#101420]">
                  <img
                    src={shot.src}
                    alt={shot.label}
                    loading="lazy"
                    className="h-full w-full object-cover object-top"
                  />
                  <span className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm">
                    <Expand className="h-3 w-3" />
                  </span>
                </div>
                <span className="mt-1.5 block truncate text-[10.5px] font-bold text-[var(--ink)]">
                  {shot.label}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-4 space-y-4">
        <div className="ed-card rounded-3xl p-4">
          <label className="mono-font block text-[11px] font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
            {t.selectPackageLabel}
          </label>
          <div className="mt-2.5 space-y-2">
            {localized.variants.map((v) => {
              const active = v.id === variant.id;
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setVariantId(v.id)}
                  className={`flex min-h-[46px] w-full items-center justify-between rounded-2xl border px-3.5 py-2.5 text-left transition-all ${
                    active
                      ? "border-[var(--cobalt)] bg-[var(--bg-muted)] ring-1 ring-[var(--cobalt)]"
                      : "border-[var(--border)] bg-[var(--bg)]"
                  }`}
                >
                  <span className="text-xs font-bold text-[var(--ink)]">
                    {v.label}
                  </span>
                  <span className="tabular-nums text-xs font-extrabold text-[var(--ink)]">
                    {formatRupiah(v.price, lang)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="ed-card space-y-3 rounded-3xl p-4">
          <div>
            <label className="block text-xs font-bold text-[var(--ink)]">
              2. {localized.targetLabel} <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={targetPrimary}
              onChange={(e) => setTargetPrimary(e.target.value)}
              placeholder={localized.targetPlaceholder}
              className="mt-1.5 h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] px-3.5 text-xs text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--cobalt)] focus:outline-none"
            />
          </div>

          {localized.secondaryLabel && (
            <div>
              <label className="block text-xs font-bold text-[var(--ink)]">
                {localized.secondaryLabel}
              </label>
              <input
                type="text"
                value={targetSecondary}
                onChange={(e) => setTargetSecondary(e.target.value)}
                placeholder={localized.secondaryPlaceholder ?? ""}
                className="mt-1.5 h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] px-3.5 text-xs text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--cobalt)] focus:outline-none"
              />
            </div>
          )}
        </div>

        {errorMsg && (
          <p className="rounded-2xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700">
            {errorMsg}
          </p>
        )}

        <div className="ed-card rounded-3xl p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center rounded-full border border-[var(--border-strong)] bg-[var(--bg)] p-0.5">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Kurangi jumlah"
                className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--ink)]"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <input
                type="number"
                inputMode="numeric"
                min={1}
                value={quantity}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10);
                  setQuantity(Number.isFinite(val) && val > 0 ? val : 1);
                }}
                className="tabular-nums w-14 bg-transparent text-center text-xs font-extrabold text-[var(--ink)] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setQuantity((q) => q + 1)}
                aria-label="Tambah jumlah"
                className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--ink)]"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="text-right tabular-nums">
              <span className="block text-[10.5px] text-[var(--ink-muted)]">
                {t.subtotalLabel}
              </span>
              <span className="display-font text-lg font-extrabold text-[var(--ink)]">
                {formatRupiah(subtotal, lang)}
              </span>
            </div>
          </div>

          <button
            type="submit"
            className="mt-3.5 h-11 w-full rounded-full bg-[var(--cobalt)] text-xs font-bold text-[var(--cobalt-ink)] active:scale-[0.98]"
          >
            {t.addCartPlus}
          </button>
        </div>
      </form>

      {/* Blurred Fullscreen Screenshot Lightbox */}
      <AnimatePresence>
        {lightboxIdx !== null && localized.gallery && localized.gallery[lightboxIdx] && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => setLightboxIdx(null)}
            className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/75 p-4 backdrop-blur-md"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative flex w-full max-w-[380px] flex-col items-center"
            >
              <div className="mb-2.5 flex w-full items-center justify-between gap-2 text-white">
                <div className="min-w-0">
                  <span className="mono-font block text-[10px] text-white/70">
                    {lightboxIdx + 1} / {localized.gallery.length}
                  </span>
                  <h3 className="display-font truncate text-sm font-bold text-white">
                    {localized.gallery[lightboxIdx].label}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setLightboxIdx(null)}
                  aria-label="Tutup preview"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white active:scale-95"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="relative flex w-full items-center justify-center">
                <button
                  type="button"
                  onClick={() =>
                    setLightboxIdx((i) =>
                      i === null
                        ? 0
                        : (i - 1 + localized.gallery!.length) %
                          localized.gallery!.length,
                    )
                  }
                  aria-label="Sebelumnya"
                  className="absolute left-1 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-black/55 text-white backdrop-blur-sm active:scale-95"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>

                <img
                  src={localized.gallery[lightboxIdx].src}
                  alt={localized.gallery[lightboxIdx].label}
                  className="max-h-[70vh] w-auto rounded-2xl border border-white/15 bg-[#0f1320] object-contain shadow-2xl"
                />

                <button
                  type="button"
                  onClick={() =>
                    setLightboxIdx((i) =>
                      i === null ? 0 : (i + 1) % localized.gallery!.length,
                    )
                  }
                  aria-label="Berikutnya"
                  className="absolute right-1 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-white/20 bg-black/55 text-white backdrop-blur-sm active:scale-95"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              <p className="mt-2.5 text-center text-xs text-white/85">
                {localized.gallery[lightboxIdx].caption}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
