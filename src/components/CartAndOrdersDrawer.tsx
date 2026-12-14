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
      setErrorMsg("Masukkan nomor WhatsApp atau username Telegram untuk konfirmasi.");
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
      className="fixed inset-0 z-50 flex justify-end bg-black/45"
      role="dialog"
      aria-modal="true"
      aria-label={mode === "cart" ? "Keranjang Belanja" : "Riwayat Pesanan"}
    >
      <div className="flex h-dvh w-full max-w-md flex-col bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-[#E5E6DF] px-5 py-4">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onSwitchMode("cart")}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                mode === "cart"
                  ? "bg-[#E4EDE0] text-[#243F1B]"
                  : "text-[#62685F] hover:bg-[#F1F1EC]"
              }`}
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              Keranjang ({cart.reduce((s, i) => s + i.quantity, 0)})
            </button>
            <button
              type="button"
              onClick={() => onSwitchMode("orders")}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                mode === "orders"
                  ? "bg-[#E4EDE0] text-[#243F1B]"
                  : "text-[#62685F] hover:bg-[#F1F1EC]"
              }`}
            >
              <ReceiptText className="h-3.5 w-3.5" />
              Cek Order ({orders.length})
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup panel"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F1F1EC] text-[#373D35] hover:bg-[#E5E6DF]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {mode === "cart" ? (
            cart.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center text-center py-12">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F1F1EC] text-[#62685F]">
                  <ShoppingBag className="h-6 w-6" />
                </div>
                <p className="mt-3 text-sm font-bold text-[#1B2019]">Keranjang masih kosong</p>
                <p className="mt-1 max-w-xs text-xs text-[#62685F]">
                  Tambahkan paket sewa Pevita Workspace, Script GG, atau item top up dari
                  katalog.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {cart.map((item) => (
                  <div
                    key={item.key}
                    className="flex gap-3 rounded-2xl border border-[#E5E6DF] bg-[#F6F6F2] p-3"
                  >
                    <img
                      src={item.product.image}
                      alt={item.product.name}
                      className="h-14 w-14 shrink-0 rounded-xl bg-white p-1.5 object-contain border border-[#E5E6DF]"
                    />
                    <div className="flex-1 min-w-0">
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
                          className="text-[#888E84] hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <p className="mt-1 truncate text-[11px] text-[#62685F]">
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
            <div className="space-y-4">
              <input
                type="text"
                value={searchOrderId}
                onChange={(e) => setSearchOrderId(e.target.value)}
                placeholder="Cari Order ID (misal PVT-...) atau kontak..."
                className="w-full rounded-xl border border-[#D4D7CE] bg-[#F6F6F2] px-3.5 py-2.5 text-xs text-[#1B2019] placeholder:text-[#888E84] focus:border-[#2F4F24] focus:bg-white focus:outline-none"
              />

              {filteredOrders.length === 0 ? (
                <div className="rounded-2xl border border-[#E5E6DF] bg-[#F6F6F2] p-6 text-center">
                  <p className="text-sm font-bold text-[#1B2019]">Belum ada riwayat pesanan</p>
                  <p className="mt-1 text-xs text-[#62685F]">
                    Pesanan yang kamu buat di browser ini akan otomatis tersimpan di sini beserta
                    tombol konfirmasinya.
                  </p>
                </div>
              ) : (
                filteredOrders.map((order) => (
                  <div
                    key={order.orderId}
                    className="rounded-2xl border border-[#E5E6DF] bg-[#F6F6F2] p-4 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="tabular-nums text-xs font-extrabold text-[#1B2019]">
                        {order.orderId}
                      </span>
                      <span className="rounded-full bg-[#E4EDE0] px-2.5 py-0.5 text-[10px] font-semibold text-[#243F1B]">
                        {order.status}
                      </span>
                    </div>

                    <div className="space-y-1 border-t border-[#E5E6DF] pt-2 text-xs text-[#4E544C]">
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
                        Total: {formatRupiah(order.totalAmount)}
                      </span>
                      <a
                        href={buildWhatsAppOrderUrl(order)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-full bg-[#2F4F24] px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-[#243F1B]"
                      >
                        Konfirmasi WA
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </div>
                ))
              )}

              <p className="text-[11px] leading-relaxed text-[#62685F]">
                Butuh bantuan manual? Hubungi admin di Telegram{" "}
                <span className="font-semibold text-[#1B2019]">
                  @{STORE_CONFIG.telegramUsername}
                </span>{" "}
                ({STORE_CONFIG.supportHours}).
              </p>
            </div>
          )}
        </div>

        {mode === "cart" && cart.length > 0 && (
          <form
            onSubmit={handleCheckoutCart}
            className="border-t border-[#E5E6DF] bg-[#F6F6F2] p-5 space-y-3"
          >
            <div>
              <label className="block text-[11px] font-semibold text-[#1B2019]">
                Kontak Pembeli (WhatsApp / Telegram)
              </label>
              <input
                type="text"
                value={buyerContact}
                onChange={(e) => setBuyerContact(e.target.value)}
                placeholder="Contoh: 0812xxxx / @username"
                className="mt-1 w-full rounded-xl border border-[#D4D7CE] bg-white px-3 py-2 text-xs text-[#1B2019] focus:border-[#2F4F24] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#1B2019]">
                Metode Pembayaran
              </label>
              <select
                value={paymentId}
                onChange={(e) => setPaymentId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[#D4D7CE] bg-white px-3 py-2 text-xs text-[#1B2019] focus:border-[#2F4F24] focus:outline-none"
              >
                {PAYMENT_METHODS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>

            {errorMsg && <p className="text-[11px] font-medium text-red-600">{errorMsg}</p>}

            <div className="flex items-center justify-between pt-1">
              <div className="tabular-nums">
                <span className="block text-[11px] text-[#62685F]">Total Keranjang</span>
                <span className="text-base font-extrabold text-[#1B2019]">
                  {formatRupiah(totalAmount)}
                </span>
              </div>
              <button
                type="submit"
                className="min-h-11 rounded-full bg-[#2F4F24] px-5 py-2 text-xs font-semibold text-white hover:bg-[#243F1B] active:scale-[0.98]"
              >
                Checkout Sekarang
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
