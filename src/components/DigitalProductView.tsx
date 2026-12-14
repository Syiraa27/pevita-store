import { motion } from "framer-motion";
import { ArrowLeft, Minus, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import type { DigitalProduct, OrderDraftItem } from "../types/store";
import { formatRupiah } from "../utils/format";

interface DigitalProductViewProps {
  product: DigitalProduct;
  onBack: () => void;
  onAddDraft: (item: OrderDraftItem) => void;
}

export function DigitalProductView({
  product,
  onBack,
  onAddDraft,
}: DigitalProductViewProps) {
  const [variantId, setVariantId] = useState(product.variants[0]?.id ?? "");
  const [quantity, setQuantity] = useState(1);
  const [targetPrimary, setTargetPrimary] = useState("");
  const [targetSecondary, setTargetSecondary] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
    setVariantId(product.variants[0]?.id ?? "");
    setQuantity(1);
    setTargetPrimary("");
    setTargetSecondary("");
    setErrorMsg("");
  }, [product]);

  const variant =
    product.variants.find((v) => v.id === variantId) ?? product.variants[0];
  const subtotal = (variant?.price ?? product.price) * quantity;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetPrimary.trim()) {
      setErrorMsg(`Mohon isi "${product.targetLabel}" terlebih dahulu.`);
      return;
    }
    setErrorMsg("");

    onAddDraft({
      id: `dp-${product.id}-${variant.id}-${Date.now()}`,
      title: product.name,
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
          ( {product.category === "workspace" ? "Sewa App" : "Script GG"} ·{" "}
          {product.deliveryType} )
        </span>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-card)] px-3.5 text-xs font-bold text-[var(--ink)] active:scale-95"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Kembali</span>
        </button>
      </div>

      {/* Product Showcase Card */}
      <div className="ed-card mt-4 rounded-3xl p-4">
        <div className="flex items-center gap-3.5">
          <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--bg-muted)]">
            <img
              src={product.image}
              alt={product.name}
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
              {product.badge ?? product.deliveryType}
            </span>
            <h1 className="display-font mt-1 text-xl font-extrabold leading-tight text-[var(--ink)]">
              {product.name}
            </h1>
          </div>
        </div>
        <p className="mt-3 text-xs leading-relaxed text-[var(--ink-body)]">
          {product.shortDesc}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mt-4 space-y-4">
        <div className="ed-card rounded-3xl p-4">
          <label className="mono-font block text-[11px] font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
            1. Pilih Paket / Durasi
          </label>
          <div className="mt-2.5 space-y-2">
            {product.variants.map((v) => {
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
                  <span className="tabular-nums text-xs font-extrabold text-[var(--cobalt)]">
                    {formatRupiah(v.price)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="ed-card space-y-3 rounded-3xl p-4">
          <div>
            <label className="block text-xs font-bold text-[var(--ink)]">
              2. {product.targetLabel} <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={targetPrimary}
              onChange={(e) => setTargetPrimary(e.target.value)}
              placeholder={product.targetPlaceholder}
              className="mt-1.5 h-11 w-full rounded-xl border border-[var(--border-strong)] bg-[var(--bg)] px-3.5 text-xs text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--cobalt)] focus:outline-none"
            />
          </div>

          {product.secondaryLabel && (
            <div>
              <label className="block text-xs font-bold text-[var(--ink)]">
                {product.secondaryLabel}
              </label>
              <input
                type="text"
                value={targetSecondary}
                onChange={(e) => setTargetSecondary(e.target.value)}
                placeholder={product.secondaryPlaceholder ?? ""}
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
                Subtotal
              </span>
              <span className="display-font text-lg font-extrabold text-[var(--ink)]">
                {formatRupiah(subtotal)}
              </span>
            </div>
          </div>

          <button
            type="submit"
            className="mt-3.5 h-11 w-full rounded-full bg-[var(--cobalt)] text-xs font-bold text-[var(--cobalt-ink)] active:scale-[0.98]"
          >
            + Masuk Keranjang
          </button>
        </div>
      </form>
    </motion.div>
  );
}
