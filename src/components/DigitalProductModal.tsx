import { motion } from "framer-motion";
import { X } from "lucide-react";
import { useEffect, useState } from "react";
import type { DigitalProduct, OrderDraftItem } from "../types/store";
import { formatRupiah } from "../utils/format";

interface DigitalProductModalProps {
  product: DigitalProduct | null;
  onClose: () => void;
  onAddDraft: (item: OrderDraftItem) => void;
}

export function DigitalProductModal({
  product,
  onClose,
  onAddDraft,
}: DigitalProductModalProps) {
  const [variantId, setVariantId] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [targetPrimary, setTargetPrimary] = useState("");
  const [targetSecondary, setTargetSecondary] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (product) {
      setVariantId(product.variants[0]?.id ?? "");
      setQuantity(1);
      setTargetPrimary("");
      setTargetSecondary("");
      setErrorMsg("");
    }
  }, [product]);

  if (!product) return null;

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
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/35 backdrop-blur-md overscroll-none"
      role="dialog"
      aria-modal="true"
      aria-label={product.name}
      onClick={onClose}
    >
      <motion.div
        initial={{ y: 32, opacity: 0.92 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 360, damping: 32 }}
        onClick={(e) => e.stopPropagation()}
        className="flex h-[85svh] w-full max-w-[460px] flex-col overflow-hidden rounded-t-3xl bg-white shadow-xl"
      >
        <div className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-[#D8DBD1]" />

        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-[#E5E6DF] px-4 py-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-2xl border border-[#E5E6DF] bg-[#F1F1EC]">
              <img
                src={product.image}
                alt={product.name}
                className="absolute inset-0 m-auto max-h-[80%] max-w-[80%] object-contain"
              />
            </div>
            <div className="min-w-0">
              <span className="inline-block rounded-full bg-[#E4EDE0] px-2 py-0.5 text-[10px] font-bold text-[#243F1B]">
                {product.deliveryType}
              </span>
              <h2 className="mt-0.5 truncate text-base font-extrabold text-[#1B2019]">
                {product.name}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F1F1EC] text-[#373D35] active:scale-95"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form
          id="digital-product-form"
          onSubmit={handleSubmit}
          className="flex-1 space-y-3.5 overflow-y-auto overscroll-contain bg-[#F6F6F2] p-4"
        >
          <div className="rounded-2xl border border-[#E5E6DF] bg-white p-3.5">
            <label className="block text-[11px] font-bold uppercase tracking-wide text-[#62685F]">
              1. Pilih Paket
            </label>
            <div className="mt-2 space-y-2">
              {product.variants.map((v) => {
                const active = v.id === variant.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setVariantId(v.id)}
                    className={`flex min-h-[44px] w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition-colors active:scale-[0.99] ${
                      active
                        ? "border-[#2F4F24] bg-[#E4EDE0]/65"
                        : "border-[#E5E6DF] bg-[#F6F6F2]"
                    }`}
                  >
                    <span className="text-xs font-semibold text-[#1B2019]">{v.label}</span>
                    <span className="tabular-nums text-xs font-extrabold text-[#2F4F24]">
                      {formatRupiah(v.price)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-3 rounded-2xl border border-[#E5E6DF] bg-white p-3.5">
            <div>
              <label className="block text-xs font-semibold text-[#1B2019]">
                2. {product.targetLabel} <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                value={targetPrimary}
                onChange={(e) => setTargetPrimary(e.target.value)}
                placeholder={product.targetPlaceholder}
                className="mt-1.5 h-11 w-full rounded-xl border border-[#D4D7CE] bg-[#F6F6F2] px-3.5 text-xs text-[#1B2019] placeholder:text-[#888E84] focus:border-[#2F4F24] focus:bg-white focus:outline-none"
              />
            </div>

            {product.secondaryLabel && (
              <div>
                <label className="block text-xs font-semibold text-[#1B2019]">
                  {product.secondaryLabel}
                </label>
                <input
                  type="text"
                  value={targetSecondary}
                  onChange={(e) => setTargetSecondary(e.target.value)}
                  placeholder={product.secondaryPlaceholder ?? ""}
                  className="mt-1.5 h-11 w-full rounded-xl border border-[#D4D7CE] bg-[#F6F6F2] px-3.5 text-xs text-[#1B2019] placeholder:text-[#888E84] focus:border-[#2F4F24] focus:bg-white focus:outline-none"
                />
              </div>
            )}
          </div>

          {errorMsg && (
            <p className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {errorMsg}
            </p>
          )}
        </form>

        <div className="shrink-0 border-t border-[#E5E6DF] bg-white px-4 pt-3 pb-[max(0.875rem,env(safe-area-inset-bottom))]">
          <div className="mb-2.5 flex items-center justify-between">
            <div className="flex items-center rounded-full border border-[#D4D7CE] bg-[#F6F6F2]">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Kurangi jumlah"
                className="flex h-10 w-10 items-center justify-center text-sm font-bold text-[#1B2019]"
              >
                −
              </button>
              <span className="tabular-nums min-w-[28px] text-center text-xs font-bold">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => q + 1)}
                aria-label="Tambah jumlah"
                className="flex h-10 w-10 items-center justify-center text-sm font-bold text-[#1B2019]"
              >
                +
              </button>
            </div>

            <div className="text-right tabular-nums">
              <span className="block text-[10px] text-[#62685F]">Subtotal</span>
              <span className="text-base font-extrabold text-[#1B2019]">
                {formatRupiah(subtotal)}
              </span>
            </div>
          </div>

          <button
            type="submit"
            form="digital-product-form"
            className="h-11 w-full rounded-full bg-[#2F4F24] text-xs font-semibold text-white active:scale-[0.98] transition-transform"
          >
            + Masuk Keranjang
          </button>
        </div>
      </motion.div>
    </div>
  );
}
