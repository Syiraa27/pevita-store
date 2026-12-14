import { ExternalLink, ReceiptText, ShoppingBag, Trash2, X } from "lucide-react";
import { useState } from "react";
import { PAYMENT_METHODS, STORE_CONFIG } from "../config/store";
import type { CartItem, OrderRecord } from "../types/store";
import { buildWhatsAppOrderUrl, formatRupiah, generateOrderId } from "../utils/format";

interface CartAndOrdersDrawerProps {
  mode: "cart" | "orders" | null;
  cart: CartItem[];
  orders: OrderRecord[];
  onClose: () => void;
  onUpdateQty: (key: string, delta: number) => void;
  onRemoveCartItem: (key: string) => void;
  onClearCart: () => void;
  onCreateOrder: (order: OrderRecord) => void;
  onSwitchMode: (mode: "cart" | "orders") => void;
}

export function CartAndOrdersDrawer({
  mode,
  cart,
  orders,
  onClose,
  onUpdateQty,
  onRemoveCartItem,
  onClearCart,
  onCreateOrder,
  onSwitchMode,
}: CartAndOrdersDrawerProps) {
  const [buyerContact, setBuyerContact] = useState("");
  const [paymentId, setPaymentId] = useState<string>(PAYMENT_METHODS[0].id);
  const [searchOrderId, setSearchOrderId] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  if (!mode) return null;

  const totalAmount = cart.reduce(
    (sum, item) => sum + item.variant.price * item.quantity,
    0,
  );
  const selectedPayment =
    PAYMENT_METHODS.find((m) => m.id === paymentId) ?? PAYMENT_METHODS[0];

  const handleCheckoutCart = (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;
    if (!buyerContact.trim()) {
      setErrorMsg("Masukkan WhatsApp atau Telegram kamu.");
      return;
    }
    setErrorMsg("");

    const order: OrderRecord = {
      orderId: generateOrderId(),
      createdAt: new Date().toISOString(),
      items: cart.map((item) => ({
        productName: item.product.name,
        variantLabel: item.variant.label,
        quantity: item.quantity,
        subtotal: item.variant.price * item.quantity,
        targetPrimary: item.targetPrimary,
        targetSecondary: item.targetSecondary || undefined,
      })),
      totalAmount,
      paymentMethodName: selectedPayment.name,
      buyerContact: buyerContact.trim(),
      status: "Menunggu Pembayaran",
    };

    onCreateOrder(order);
    onClearCart();
    setBuyerContact("");
    onSwitchMode("orders");
  };

  const filteredOrders = orders.filter((order) => {
    const q = searchOrderId.trim().toLowerCase();
    if (!q) return true;
    return (
      order.orderId.toLowerCase().includes(q) ||
      order.buyerContact.toLowerCase().includes(q)
    );
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50"
      role="dialog"
      aria-modal="true"
      aria-label={mode === "cart" ? "Keranjang Belanja" : "Riwayat Pesanan"}
    >
      <div className="flex max-h-[90dvh] w-full max-w-[460px] flex-col rounded-t-3xl bg-white">
        <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-[#D4D7CE]" />

        <div className="flex items-center justify-between border-b border-[#E5E6DF] px-4 py-3">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onSwitchMode("cart")}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${
                mode === "cart"
                  ? "bg-[#E4EDE0] text-[#243F1B]"
                  : "text-[#62685F]"
              }`}
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              Keranjang ({cart.reduce((s, i) => s + i.quantity, 0)})
            </button>
            <button
              type="button"
              onClick={() => onSwitchMode("orders")}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${
                mode === "orders"
                  ? "bg-[#E4EDE0] text-[#243F1B]"
                  : "text-[#62685F]"
              }`}
            >
              <ReceiptText className="h-3.5 w-3.5" />
              Order ({orders.length})
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panel"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F1F1EC] text-[#373D35]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {mode === "cart" ? (
            cart.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F1F1EC] text-[#62685F]">
                  <ShoppingBag className="h-5 w-5" />
                </div>
                <p className="mt-2.5 text-sm font-bold text-[#1B2019]">
                  Keranjang masih kosong
                </p>
                <p className="mt-1 max-w-xs text-xs text-[#62685F]">
                  Pilih paket sewa Workspace, Script GG, atau item top up dari katalog.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {cart.map((item) => (
                  <div
                    key={item.key}
                    className="flex gap-3 rounded-2xl border border-[#E5E6DF] bg-[#F6F6F2] p-3"
                  >
                    <img
                      src={item.product.image}
                      alt={item.product.name}
                      className="h-12 w-12 shrink-0 rounded-xl border border-[#E5E6DF] bg-white p-1.5 object-contain"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="truncate text-xs font-bold text-[#1B2019]">
                            {item.product.name}
                          </h3>
                          <p className="text-[11px] font-medium text-[#2F4F24]">
                            {item.variant.label}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveCartItem(item.key)}
                          aria-label="Hapus item"
                          className="text-[#888E84]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <p className="mt-0.5 truncate text-[11px] text-[#62685F]">
                        Tujuan: <span className="text-[#1B2019]">{item.targetPrimary}</span>
                      </p>

                      <div className="mt-2 flex items-center justify-between">
                        <div className="inline-flex items-center rounded-full border border-[#D4D7CE] bg-white">
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.key, -1)}
                            className="h-7 w-7 text-xs font-bold text-[#1B2019]"
                          >
                            −
                          </button>
                          <span className="tabular-nums px-2 text-xs font-bold">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQty(item.key, 1)}
                            className="h-7 w-7 text-xs font-bold text-[#1B2019]"
                          >
                            +
                          </button>
                        </div>
                        <span className="tabular-nums text-xs font-extrabold text-[#1B2019]">
                          {formatRupiah(item.variant.price * item.quantity)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : (
            <div className="space-y-3">
              <input
                type="text"
                value={searchOrderId}
                onChange={(e) => setSearchOrderId(e.target.value)}
                placeholder="Cari Order ID (PVT-...) atau kontak..."
                className="w-full rounded-xl border border-[#D4D7CE] bg-[#F6F6F2] px-3 py-2 text-xs text-[#1B2019] placeholder:text-[#888E84] focus:border-[#2F4F24] focus:bg-white focus:outline-none"
              />

              {filteredOrders.length === 0 ? (
                <div className="rounded-2xl border border-[#E5E6DF] bg-[#F6F6F2] p-5 text-center">
                  <p className="text-xs font-bold text-[#1B2019]">Belum ada pesanan</p>
                  <p className="mt-1 text-[11px] text-[#62685F]">
                    Order yang dibuat di HP ini otomatis tersimpan di sini.
                  </p>
                </div>
              ) : (
                filteredOrders.map((order) => (
                  <div
                    key={order.orderId}
                    className="space-y-2 rounded-2xl border border-[#E5E6DF] bg-[#F6F6F2] p-3.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="tabular-nums text-xs font-extrabold text-[#1B2019]">
                        {order.orderId}
                      </span>
                      <span className="rounded-full bg-[#E4EDE0] px-2.5 py-0.5 text-[10px] font-semibold text-[#243F1B]">
                        {order.status}
                      </span>
                    </div>

                    <div className="space-y-1 border-t border-[#E5E6DF] pt-2 text-[11px] text-[#4E544C]">
                      {order.items.map((item, idx) => (
                        <div key={idx} className="flex justify-between gap-2">
                          <span className="truncate">
                            {item.productName} ({item.variantLabel}) ×{item.quantity}
                          </span>
                          <span className="tabular-nums shrink-0 font-semibold text-[#1B2019]">
                            {formatRupiah(item.subtotal)}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="flex items-center justify-between border-t border-[#E5E6DF] pt-2">
                      <span className="tabular-nums text-xs font-extrabold text-[#2F4F24]">
                        {formatRupiah(order.totalAmount)}
                      </span>
                      <a
                        href={buildWhatsAppOrderUrl(order)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-full bg-[#2F4F24] px-3 py-1.5 text-[11px] font-semibold text-white"
                      >
                        Konfirmasi WA
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </div>
                ))
              )}

              <p className="text-[11px] text-[#62685F]">
                Bantuan admin: Telegram{" "}
                <span className="font-semibold text-[#1B2019]">
                  @{STORE_CONFIG.telegramUsername}
                </span>
              </p>
            </div>
          )}
        </div>

        {mode === "cart" && cart.length > 0 && (
          <form
            onSubmit={handleCheckoutCart}
            className="space-y-2.5 border-t border-[#E5E6DF] bg-[#F6F6F2] p-4"
          >
            <input
              type="text"
              value={buyerContact}
              onChange={(e) => setBuyerContact(e.target.value)}
              placeholder="Kontak WA / Telegram (misal 0812xxxx)"
              className="w-full rounded-xl border border-[#D4D7CE] bg-white px-3 py-2 text-xs text-[#1B2019] focus:border-[#2F4F24] focus:outline-none"
            />

            <select
              value={paymentId}
              onChange={(e) => setPaymentId(e.target.value)}
              className="w-full rounded-xl border border-[#D4D7CE] bg-white px-3 py-2 text-xs text-[#1B2019] focus:border-[#2F4F24] focus:outline-none"
            >
              {PAYMENT_METHODS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>

            {errorMsg && <p className="text-[11px] font-medium text-red-600">{errorMsg}</p>}

            <div className="flex items-center justify-between pt-1">
              <div className="tabular-nums">
                <span className="block text-[10px] text-[#62685F]">Total Keranjang</span>
                <span className="text-base font-extrabold text-[#1B2019]">
                  {formatRupiah(totalAmount)}
                </span>
              </div>
              <button
                type="submit"
                className="h-10 rounded-full bg-[#2F4F24] px-5 text-xs font-semibold text-white active:scale-[0.98]"
              >
                Checkout
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
