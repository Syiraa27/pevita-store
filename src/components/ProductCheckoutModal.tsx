import { Check, Copy, ExternalLink, QrCode, ShoppingCart, X } from "lucide-react";
import { useEffect, useState } from "react";
import { PAYMENT_METHODS, STORE_CONFIG } from "../config/store";
import type { OrderRecord, Product, ProductVariant } from "../types/store";
import { buildWhatsAppOrderUrl, formatRupiah, generateOrderId } from "../utils/format";

interface ProductCheckoutModalProps {
  product: Product | null;
  initialMode: "buy" | "cart";
  onClose: () => void;
  onAddToCart: (payload: {
    product: Product;
    variant: ProductVariant;
    quantity: number;
    targetPrimary: string;
    targetSecondary: string;
  }) => void;
  onCreateOrder: (order: OrderRecord) => void;
}

export function ProductCheckoutModal({
  product,
  initialMode,
  onClose,
  onAddToCart,
  onCreateOrder,
}: ProductCheckoutModalProps) {
  const [selectedVariantId, setSelectedVariantId] = useState<string>("");
  const [quantity, setQuantity] = useState<number>(1);
  const [targetPrimary, setTargetPrimary] = useState<string>("");
  const [targetSecondary, setTargetSecondary] = useState<string>("");
  const [buyerContact, setBuyerContact] = useState<string>("");
  const [note, setNote] = useState<string>("");
  const [paymentId, setPaymentId] = useState<string>(PAYMENT_METHODS[0].id);
  const [errorMsg, setErrorMsg] = useState<string>("");
  const [createdOrder, setCreatedOrder] = useState<OrderRecord | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (product) {
      setSelectedVariantId(product.variants[0]?.id ?? "");
      setQuantity(1);
      setTargetPrimary("");
      setTargetSecondary("");
      setBuyerContact("");
      setNote("");
      setPaymentId(PAYMENT_METHODS[0].id);
      setErrorMsg("");
      setCreatedOrder(null);
      setCopied(false);
    }
  }, [product]);

  if (!product) return null;

  const variant =
    product.variants.find((v) => v.id === selectedVariantId) ?? product.variants[0];
  const subtotal = (variant?.price ?? product.price) * quantity;
  const selectedPayment =
    PAYMENT_METHODS.find((m) => m.id === paymentId) ?? PAYMENT_METHODS[0];

  const handleAddCart = () => {
    if (!targetPrimary.trim()) {
      setErrorMsg(`Mohon isi "${product.targetLabel}" terlebih dahulu.`);
      return;
    }
    onAddToCart({
      product,
      variant,
      quantity,
      targetPrimary: targetPrimary.trim(),
      targetSecondary: targetSecondary.trim(),
    });
    onClose();
  };

  const handleDirectOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetPrimary.trim()) {
      setErrorMsg(`Mohon isi "${product.targetLabel}" terlebih dahulu.`);
      return;
    }
    if (!buyerContact.trim()) {
      setErrorMsg("Mohon isi nomor WhatsApp / Telegram kamu.");
      return;
    }
    setErrorMsg("");

    const order: OrderRecord = {
      orderId: generateOrderId(),
      createdAt: new Date().toISOString(),
      items: [
        {
          productName: product.name,
          variantLabel: variant.label,
          quantity,
          subtotal,
          targetPrimary: targetPrimary.trim(),
          targetSecondary: targetSecondary.trim() || undefined,
        },
      ],
      totalAmount: subtotal,
      paymentMethodName: selectedPayment.name,
      buyerContact: buyerContact.trim(),
      note: note.trim() || undefined,
      status: "Menunggu Pembayaran",
    };

    onCreateOrder(order);
    setCreatedOrder(order);
  };

  const handleCopyOrder = async () => {
    if (!createdOrder) return;
    const text = `Order ID: ${createdOrder.orderId}\nItem: ${createdOrder.items[0].productName} (${createdOrder.items[0].variantLabel}) x${createdOrder.items[0].quantity}\nTotal: ${formatRupiah(createdOrder.totalAmount)}\nTujuan: ${createdOrder.items[0].targetPrimary}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50"
      role="dialog"
      aria-modal="true"
      aria-label={product.name}
    >
      <div className="max-h-[90dvh] w-full max-w-[460px] overflow-y-auto rounded-t-3xl bg-white p-4 pb-6">
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#D4D7CE]" />

        <div className="flex items-start justify-between gap-3 border-b border-[#E5E6DF] pb-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#F1F1EC] p-2">
              <img
                src={product.image}
                alt={product.name}
                className="h-full w-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <span className="text-[10px] font-bold uppercase tracking-wide text-[#2F4F24]">
                {product.deliveryType}
              </span>
              <h2 className="truncate text-base font-extrabold text-[#1B2019]">
                {product.name}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F1F1EC] text-[#373D35]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {createdOrder ? (
          <div className="mt-4 space-y-3.5">
            <div className="rounded-2xl border border-[#CFE0C7] bg-[#E4EDE0]/60 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-medium text-[#243F1B]">
                    Invoice Berhasil Dibuat
                  </p>
                  <p className="tabular-nums text-base font-extrabold text-[#1B2019]">
                    {createdOrder.orderId}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCopyOrder}
                  className="inline-flex items-center gap-1 rounded-full border border-[#BBD0B1] bg-white px-3 py-1.5 text-xs font-semibold text-[#243F1B]"
                >
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? "Disalin" : "Salin"}
                </button>
              </div>
              <p className="mt-1 text-[11px] text-[#4E544C]">
                Status: <strong className="text-[#1B2019]">{createdOrder.status}</strong>
              </p>
            </div>

            <div className="rounded-2xl border border-[#E5E6DF] bg-[#F6F6F2] p-3.5">
              <div className="flex items-center gap-2 text-xs font-bold text-[#1B2019]">
                <QrCode className="h-4 w-4 text-[#2F4F24]" />
                {createdOrder.paymentMethodName}
              </div>

              {paymentId === "qris" && (
                <div className="mt-3 flex flex-col items-center rounded-xl border border-[#E5E6DF] bg-white p-3">
                  <img
                    src={STORE_CONFIG.qrisImage}
                    alt="QRIS Pevita Store"
                    className="h-36 w-36 object-contain"
                  />
                  <p className="mt-1.5 text-xs font-bold text-[#1B2019]">
                    {STORE_CONFIG.qrisMerchantName}
                  </p>
                </div>
              )}

              <div className="mt-3 space-y-1 text-xs text-[#4E544C]">
                <div className="flex justify-between gap-2">
                  <span>Item</span>
                  <span className="truncate font-semibold text-[#1B2019]">
                    {createdOrder.items[0].variantLabel} ×{createdOrder.items[0].quantity}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span>Tujuan</span>
                  <span className="truncate font-semibold text-[#1B2019]">
                    {createdOrder.items[0].targetPrimary}
                  </span>
                </div>
                <div className="flex justify-between border-t border-[#E5E6DF] pt-2 text-sm">
                  <span className="font-bold text-[#1B2019]">Total Bayar</span>
                  <span className="tabular-nums font-extrabold text-[#2F4F24]">
                    {formatRupiah(createdOrder.totalAmount)}
                  </span>
                </div>
              </div>
            </div>

            <a
              href={buildWhatsAppOrderUrl(createdOrder)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-[#2F4F24] px-4 py-2.5 text-xs font-semibold text-white"
            >
              Konfirmasi ke WhatsApp Admin
              <ExternalLink className="h-4 w-4" />
            </a>
          </div>
        ) : (
          <form onSubmit={handleDirectOrder} className="mt-3.5 space-y-3.5">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wide text-[#4E544C]">
                1. Pilih Paket / Nominal
              </label>
              <div className="mt-1.5 grid grid-cols-1 gap-2">
                {product.variants.map((v) => {
                  const active = v.id === variant.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => setSelectedVariantId(v.id)}
                      className={`flex items-center justify-between rounded-xl border px-3 py-2.5 text-left ${
                        active
                          ? "border-[#2F4F24] bg-[#E4EDE0]/60 text-[#1B2019]"
                          : "border-[#E5E6DF] bg-white text-[#4E544C]"
                      }`}
                    >
                      <span className="text-xs font-semibold">{v.label}</span>
                      <span className="tabular-nums text-xs font-bold text-[#2F4F24]">
                        {formatRupiah(v.price)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1B2019]">
                2. {product.targetLabel} <span className="text-red-600">*</span>
              </label>
              <input
                type="text"
                value={targetPrimary}
                onChange={(e) => setTargetPrimary(e.target.value)}
                placeholder={product.targetPlaceholder}
                className="mt-1 w-full rounded-xl border border-[#D4D7CE] bg-[#F6F6F2] px-3 py-2.5 text-xs text-[#1B2019] placeholder:text-[#888E84] focus:border-[#2F4F24] focus:bg-white focus:outline-none"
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
                  className="mt-1 w-full rounded-xl border border-[#D4D7CE] bg-[#F6F6F2] px-3 py-2.5 text-xs text-[#1B2019] placeholder:text-[#888E84] focus:border-[#2F4F24] focus:bg-white focus:outline-none"
                />
              </div>
            )}

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="block text-xs font-semibold text-[#1B2019]">Jumlah</label>
                <div className="mt-1 flex items-center rounded-xl border border-[#D4D7CE] bg-[#F6F6F2]">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="h-10 w-8 text-sm font-bold text-[#1B2019]"
                  >
                    −
                  </button>
                  <span className="tabular-nums flex-1 text-center text-xs font-bold">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => q + 1)}
                    className="h-10 w-8 text-sm font-bold text-[#1B2019]"
                  >
                    +
                  </button>
                </div>
              </div>

              <div className="col-span-2">
                <label className="block text-xs font-semibold text-[#1B2019]">
                  3. WA / Telegram {initialMode === "buy" && <span className="text-red-600">*</span>}
                </label>
                <input
                  type="text"
                  value={buyerContact}
                  onChange={(e) => setBuyerContact(e.target.value)}
                  placeholder="0812xxxx / @username"
                  className="mt-1 w-full rounded-xl border border-[#D4D7CE] bg-[#F6F6F2] px-3 py-2.5 text-xs text-[#1B2019] placeholder:text-[#888E84] focus:border-[#2F4F24] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wide text-[#4E544C]">
                4. Metode Pembayaran
              </label>
              <div className="mt-1.5 space-y-1.5">
                {PAYMENT_METHODS.map((method) => {
                  const active = paymentId === method.id;
                  return (
                    <button
                      key={method.id}
                      type="button"
                      onClick={() => setPaymentId(method.id)}
                      className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left ${
                        active
                          ? "border-[#2F4F24] bg-[#E4EDE0]/50"
                          : "border-[#E5E6DF] bg-white"
                      }`}
                    >
                      <div className="min-w-0 pr-2">
                        <p className="truncate text-xs font-bold text-[#1B2019]">
                          {method.name}
                        </p>
                        <p className="truncate text-[10px] text-[#62685F]">{method.note}</p>
                      </div>
                      <span
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                          active ? "border-[#2F4F24] bg-[#2F4F24]" : "border-[#C8CCC0]"
                        }`}
                      >
                        {active && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#1B2019]">
                Catatan (Opsional)
              </label>
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Catatan tambahan..."
                className="mt-1 w-full rounded-xl border border-[#D4D7CE] bg-[#F6F6F2] px-3 py-2 text-xs text-[#1B2019] placeholder:text-[#888E84] focus:border-[#2F4F24] focus:bg-white focus:outline-none"
              />
            </div>

            {errorMsg && (
              <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                {errorMsg}
              </p>
            )}

            <div className="flex items-center justify-between gap-2 border-t border-[#E5E6DF] pt-3">
              <div className="tabular-nums">
                <span className="block text-[10px] text-[#62685F]">Total</span>
                <span className="text-base font-extrabold text-[#1B2019]">
                  {formatRupiah(subtotal)}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleAddCart}
                  aria-label="Masukkan ke keranjang"
                  className="inline-flex h-10 items-center justify-center gap-1 rounded-full border border-[#D4D7CE] bg-white px-3.5 text-xs font-semibold text-[#1B2019]"
                >
                  <ShoppingCart className="h-3.5 w-3.5" />
                  +
                </button>
                <button
                  type="submit"
                  className="h-10 rounded-full bg-[#2F4F24] px-4 text-xs font-semibold text-white active:scale-[0.98]"
                >
                  Buat Invoice
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
