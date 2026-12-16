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
import { useCallback, useEffect, useRef, useState } from "react";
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
  const stripRef = useRef<HTMLDivElement | null>(null);
  const lightboxTrackRef = useRef<HTMLDivElement | null>(null);
  const miniPillRef = useRef<HTMLDivElement | null>(null);
  const initialLightboxIdxRef = useRef<number>(0);

  const openLightbox = useCallback((idx: number) => {
    initialLightboxIdxRef.current = idx;
    setLightboxIdx(idx);
  }, []);

  const isLightboxOpen = lightboxIdx !== null;
  useEffect(() => {
    if (!isLightboxOpen) return;
    const alignTrack = () => {
      const track = lightboxTrackRef.current;
      if (track && track.clientWidth > 0) {
        track.scrollLeft = initialLightboxIdxRef.current * track.clientWidth;
      }
    };
    alignTrack();
    const raf = requestAnimationFrame(alignTrack);
    return () => cancelAnimationFrame(raf);
  }, [isLightboxOpen]);

  const scrollLightboxTo = useCallback(
    (nextIdx: number) => {
      const total = localized.gallery?.length ?? 0;
      if (!total) return;
      const clamped = ((nextIdx % total) + total) % total;
      setLightboxIdx(clamped);
      const track = lightboxTrackRef.current;
      if (track && track.clientWidth > 0) {
        track.scrollTo({
          left: clamped * track.clientWidth,
          behavior: "smooth",
        });
      }
    },
    [localized.gallery],
  );

  useEffect(() => {
    if (lightboxIdx === null) return;
    const pillEl = miniPillRef.current?.children[lightboxIdx] as
      | HTMLElement
      | undefined;
    pillEl?.scrollIntoView({
      behavior: "smooth",
      block: "nearest",
      inline: "center",
    });
  }, [lightboxIdx]);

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
          {product.category === "workspace" ? t.badgeSewaApp : t.badgeScriptGg}{" "}
          · {localized.deliveryType}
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
          <div className="min-w-0 flex-1">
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
            <div className="mt-1.5 flex items-baseline gap-2 tabular-nums">
              <span className="display-font text-base font-extrabold text-[var(--ink)]">
                {formatRupiah(variant?.price ?? localized.price, lang)}
              </span>
              {(variant?.originalPrice ?? localized.originalPrice) && (
                <span className="text-xs font-medium text-[var(--ink-muted)] line-through">
                  {formatRupiah(
                    (variant?.originalPrice ?? localized.originalPrice)!,
                    lang,
                  )}
                </span>
              )}
            </div>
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
            <div className="min-w-0">
              <span className="mono-font block text-[10.5px] font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
                {t.previewGalleryTitle}
              </span>
              <p className="mt-0.5 truncate text-[11px] text-[var(--ink-muted)]">
                {t.previewGalleryHint}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                aria-label="Geser galeri ke kiri"
                onClick={() =>
                  stripRef.current?.scrollBy({ left: -240, behavior: "smooth" })
                }
                className="flex h-7 w-7 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--bg)] text-[var(--ink)] active:scale-90"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
              </button>
              <span className="tabular-nums rounded-full bg-[var(--bg-muted)] px-2.5 py-0.5 text-[10px] font-bold text-[var(--ink)]">
                {t.screensCountLabel(localized.gallery.length)}
              </span>
              <button
                type="button"
                aria-label="Geser galeri ke kanan"
                onClick={() =>
                  stripRef.current?.scrollBy({ left: 240, behavior: "smooth" })
                }
                className="flex h-7 w-7 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--bg)] text-[var(--ink)] active:scale-90"
              >
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div
            ref={stripRef}
            className="no-scrollbar mt-3 flex snap-x snap-mandatory gap-2.5 overflow-x-auto pb-1 scroll-smooth"
          >
            {localized.gallery.map((shot, idx) => (
              <button
                key={shot.src}
                type="button"
                onClick={() => openLightbox(idx)}
                className="group relative w-[114px] shrink-0 snap-start rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-1.5 text-left transition-transform active:scale-95"
              >
                <div className="relative aspect-[9/17] w-full overflow-hidden rounded-xl bg-[#101420]" data-protect-media="true">
                  <img
                    src={shot.src}
                    alt={shot.label}
                    loading="lazy"
                    decoding="async"
                    draggable={false}
                    className="h-full w-full object-cover object-top"
                  />
                  <span className="mono-font absolute left-1.5 top-1.5 rounded-full bg-black/65 px-1.5 py-0.5 text-[9px] font-bold text-white backdrop-blur-sm">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <span className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-sm">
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
                  <span className="flex items-baseline gap-1.5 tabular-nums">
                    {v.originalPrice && (
                      <span className="text-[11px] font-medium text-[var(--ink-muted)] line-through">
                        {formatRupiah(v.originalPrice, lang)}
                      </span>
                    )}
                    <span className="text-xs font-extrabold text-[var(--ink)]">
                      {formatRupiah(v.price, lang)}
                    </span>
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

      {/* Precision Swipe & Snap Fullscreen Screenshot Lightbox */}
      <AnimatePresence>
        {lightboxIdx !== null && localized.gallery && localized.gallery[lightboxIdx] && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => setLightboxIdx(null)}
            className="fixed inset-0 z-50 flex flex-col items-center justify-between bg-black/82 px-3 py-4 backdrop-blur-md"
          >
            {/* Top Bar */}
            <div
              onClick={(e) => e.stopPropagation()}
              className="flex w-full max-w-[420px] shrink-0 items-center justify-between gap-2 rounded-2xl border border-white/12 bg-white/10 px-3.5 py-2 text-white backdrop-blur-md"
            >
              <div className="min-w-0">
                <span className="mono-font block text-[10px] text-white/75">
                  {String(lightboxIdx + 1).padStart(2, "0")} /{" "}
                  {String(localized.gallery.length).padStart(2, "0")}
                </span>
                <h3 className="display-font truncate text-xs font-bold text-white">
                  {localized.gallery[lightboxIdx].label}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setLightboxIdx(null)}
                aria-label="Tutup preview"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white active:scale-95"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* 1:1 Native Finger-Tracking Snap Track (Zero buttons overlapping screenshots) */}
            <div
              ref={lightboxTrackRef}
              onClick={(e) => e.stopPropagation()}
              onContextMenu={(e) => e.preventDefault()}
              data-protect-media="true"
              onScroll={(e) => {
                const el = e.currentTarget;
                if (!el.clientWidth) return;
                const nearest = Math.round(el.scrollLeft / el.clientWidth);
                if (
                  nearest !== lightboxIdx &&
                  nearest >= 0 &&
                  nearest < localized.gallery!.length
                ) {
                  setLightboxIdx(nearest);
                }
              }}
              className="no-scrollbar my-2 flex w-full max-w-[420px] flex-1 snap-x snap-mandatory items-center overflow-x-auto touch-pan-x"
            >
              {localized.gallery.map((shot) => (
                <div
                  key={shot.src}
                  className="relative flex h-full w-full shrink-0 snap-center snap-always items-center justify-center px-3"
                >
                  <img
                    src={shot.src}
                    alt={shot.label}
                    decoding="async"
                    draggable={false}
                    className="max-h-[65vh] w-auto select-none rounded-2xl border border-white/15 bg-[#0f1320] object-contain shadow-2xl"
                  />
                  <div
                    aria-hidden="true"
                    onContextMenu={(e) => e.preventDefault()}
                    className="absolute inset-0 z-10"
                  />
                </div>
              ))}
            </div>

            {/* Bottom Precision Dock: Caption + Numbered Rail + Prev/Next */}
            <div
              onClick={(e) => e.stopPropagation()}
              className="flex w-full max-w-[420px] shrink-0 flex-col gap-2 rounded-2xl border border-white/12 bg-white/10 p-2.5 text-white backdrop-blur-md"
            >
              <p className="truncate text-center text-[11px] font-medium text-white/90">
                {localized.gallery[lightboxIdx].caption}
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => scrollLightboxTo(lightboxIdx - 1)}
                  aria-label="Sebelumnya"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/15 text-white active:scale-90"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>

                <div
                  ref={miniPillRef}
                  className="no-scrollbar flex flex-1 items-center gap-1.5 overflow-x-auto px-1"
                >
                  {localized.gallery.map((shot, idx) => {
                    const isCurrent = idx === lightboxIdx;
                    return (
                      <button
                        key={shot.src}
                        type="button"
                        onClick={() => scrollLightboxTo(idx)}
                        className={`mono-font h-7 min-w-[28px] shrink-0 rounded-full px-2 text-[10px] font-bold transition-colors ${
                          isCurrent
                            ? "bg-[var(--lime)] text-[var(--lime-ink)]"
                            : "bg-white/10 text-white/75"
                        }`}
                      >
                        {idx + 1}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => scrollLightboxTo(lightboxIdx + 1)}
                  aria-label="Berikutnya"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/15 text-white active:scale-90"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
