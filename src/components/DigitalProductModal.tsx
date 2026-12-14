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
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 overscroll-none"
      role="dialog"
      aria-modal="true"
      aria-label={product.name}
    >
      <div className="max-h-[88dvh] w-full max-w-[460px] overflow-y-auto overscroll-contain rounded-t-3xl bg-white p-4 pb-6">
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#E1DCE5]" />

        <div className="flex items-start justify-between gap-3 border-b border-[#EFECEF] pb-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#F8F6FA] p-2">
              <img
                src={product.image}
                alt={product.name}
                className="h-full w-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <span className="inline-block rounded-full bg-[#E4F4EC] px-2 py-0.5 text-[10px] font-bold text-[#1D6347]">
                {product.deliveryType}
              </span>
              <h2 className="mt-0.5 truncate text-base font-extrabold text-[#1E1D24]">
                {product.name}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F5F3F7] text-[#3E3B47]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-3.5 space-y-3.5">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wide text-[#6B6973]">
              1. Pilih Paket
            </label>
            <div className="mt-1.5 space-y-1.5">
              {product.variants.map((v) => {
                const active = v.id === variant.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setVariantId(v.id)}
                    className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left ${
                      active
                        ? "border-[#D8647D] bg-[#FFF5F7]"
                        : "border-[#ECEAEF] bg-white"
                    }`}
                  >
                    <span className="text-xs font-semibold text-[#1E1D24]">{v.label}</span>
                    <span className="tabular-nums text-xs font-extrabold text-[#9A2F4E]">
                      {formatRupiah(v.price)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1E1D24]">
              2. {product.targetLabel} <span className="text-rose-600">*</span>
            </label>
            <input
              type="text"
              value={targetPrimary}
              onChange={(e) => setTargetPrimary(e.target.value)}
              placeholder={product.targetPlaceholder}
              className="mt-1 w-full rounded-xl border border-[#E4DFE8] bg-[#FAF9FB] px-3 py-2.5 text-xs text-[#1E1D24] placeholder:text-[#8F8B99] focus:border-[#D8647D] focus:bg-white focus:outline-none"
            />
          </div>

          {product.secondaryLabel && (
            <div>
              <label className="block text-xs font-semibold text-[#1E1D24]">
                {product.secondaryLabel}
              </label>
              <input
                type="text"
                value={targetSecondary}
                onChange={(e) => setTargetSecondary(e.target.value)}
                placeholder={product.secondaryPlaceholder ?? ""}
                className="mt-1 w-full rounded-xl border border-[#E4DFE8] bg-[#FAF9FB] px-3 py-2.5 text-xs text-[#1E1D24] placeholder:text-[#8F8B99] focus:border-[#D8647D] focus:bg-white focus:outline-none"
              />
            </div>
          )}

          <div className="flex items-center justify-between border-t border-[#EFECEF] pt-3">
            <div className="flex items-center rounded-full border border-[#E4DFE8] bg-[#FAF9FB]">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="h-9 w-9 text-sm font-bold text-[#1E1D24]"
              >
                −
              </button>
              <span className="tabular-nums px-2.5 text-xs font-bold">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => q + 1)}
                className="h-9 w-9 text-sm font-bold text-[#1E1D24]"
              >
                +
              </button>
            </div>

            <div className="text-right tabular-nums">
              <span className="block text-[10px] text-[#6B6973]">Subtotal</span>
              <span className="text-base font-extrabold text-[#1E1D24]">
                {formatRupiah(subtotal)}
              </span>
            </div>
          </div>

          {errorMsg && (
            <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {errorMsg}
            </p>
          )}

          <button
            type="submit"
            className="h-11 w-full rounded-full bg-[#D8647D] text-xs font-semibold text-white active:scale-[0.98]"
          >
            Tambahkan ke Daftar Order
          </button>
        </form>
      </div>
    </div>
  );
}
