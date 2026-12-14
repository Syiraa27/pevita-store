import { ExternalLink, ReceiptText, ShoppingBag, Trash2, X } from "lucide-react";
import { useState } from "react";
import { PAYMENT_METHODS, STORE_CONFIG } from "../config/store";
import type {
  AssetGroupId,
  OrderDraftItem,
  OrderRecord,
  SelectedAssetEntry,
} from "../types/store";
import { buildWhatsAppOrderUrl, formatRupiah, generateOrderId } from "../utils/format";

interface OrderDrawerModalProps {
  mode: "cart" | "orders" | null;
  draftItems: OrderDraftItem[];
  selectedAssets: SelectedAssetEntry[];
  orders: OrderRecord[];
  onClose: () => void;
  onRemoveDraft: (id: string) => void;
  onRemoveAsset: (path: string) => void;
  onClearAllDrafts: () => void;
  onCreateOrder: (order: OrderRecord) => void;
  onSwitchMode: (mode: "cart" | "orders") => void;
}

export function OrderDrawerModal({
  mode,
  draftItems,
  selectedAssets,
  orders,
  onClose,
  onRemoveDraft,
  onRemoveAsset,
  onClearAllDrafts,
  onCreateOrder,
  onSwitchMode,
}: OrderDrawerModalProps) {
  const [buyerContact, setBuyerContact] = useState("");
  const [townAccount, setTownAccount] = useState("");
  const [note, setNote] = useState("");
  const [paymentId, setPaymentId] = useState<string>(PAYMENT_METHODS[0].id);
  const [searchOrderId, setSearchOrderId] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  if (!mode) return null;

  const totalCount = draftItems.length + selectedAssets.length;
  const totalAmount = draftItems.reduce(
    (sum, item) => sum + (item.price ?? 0) * item.quantity,
    0,
  );
  const selectedPayment =
    PAYMENT_METHODS.find((m) => m.id === paymentId) ?? PAYMENT_METHODS[0];

  const handleCheckout = (e: React.FormEvent) => {
    e.preventDefault();
    if (totalCount === 0) return;
    if (!buyerContact.trim()) {
      setErrorMsg("Masukkan nomor WhatsApp atau username Telegram kamu.");
      return;
    }
    if (selectedAssets.length > 0 && !townAccount.trim()) {
      setErrorMsg("Masukkan Nama Kota / Kode Invite Township untuk item pilihanmu.");
      return;
    }
    setErrorMsg("");

    const groupedByCategory: Record<string, string[]> = {};
    for (const entry of selectedAssets) {
      const g: AssetGroupId = entry.group;
      if (!groupedByCategory[g]) groupedByCategory[g] = [];
      groupedByCategory[g].push(`${entry.item.n} (${entry.item.c})`);
    }

    const assetOrderItems = Object.entries(groupedByCategory).map(([grp, list]) => ({
      productName: `Township Asset (${grp})`,
      variantLabel: list.join(", "),
      quantity: list.length,
      subtotal: 0,
      targetPrimary: townAccount.trim(),
    }));

    const draftOrderItems = draftItems.map((item) => ({
      productName: item.title,
      variantLabel: item.subtitle,
      quantity: item.quantity,
      subtotal: (item.price ?? 0) * item.quantity,
      targetPrimary: item.targetInfo || townAccount.trim() || "-",
    }));

    const order: OrderRecord = {
      orderId: generateOrderId(),
      createdAt: new Date().toISOString(),
      items: [...draftOrderItems, ...assetOrderItems],
      totalAmount,
      paymentMethodName: selectedPayment.name,
      buyerContact: buyerContact.trim(),
      note: note.trim() || undefined,
      status: "Menunggu Konfirmasi Admin",
    };

    onCreateOrder(order);
    onClearAllDrafts();
    setNote("");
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
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 overscroll-none"
      role="dialog"
      aria-modal="true"
      aria-label="Daftar Order & Riwayat"
    >
      <div className="flex max-h-[88dvh] w-full max-w-[460px] flex-col overflow-hidden rounded-t-3xl bg-white">
        <div className="mx-auto mt-2.5 h-1 w-10 rounded-full bg-[#D8DBD1]" />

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
              Keranjang ({totalCount})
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
              Riwayat ({orders.length})
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F1F1EC] text-[#373D35]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain p-4">
          {mode === "cart" ? (
            totalCount === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E4EDE0] text-[#243F1B]">
                  <ShoppingBag className="h-5 w-5" />
                </div>
                <p className="mt-2.5 text-sm font-bold text-[#1B2019]">
                  Keranjang masih kosong
                </p>
                <p className="mt-1 max-w-xs text-xs text-[#62685F]">
                  Pilih produk dari katalog atau tandai item gambar dari galeri Township.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {draftItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-start gap-3 rounded-2xl border border-[#E5E6DF] bg-[#F6F6F2] p-3"
                  >
                    {item.image && (
                      <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-[#E5E6DF] bg-white">
                        <img
                          src={item.image}
                          alt={item.title}
                          className="absolute inset-0 m-auto max-h-[80%] max-w-[80%] object-contain"
                        />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="truncate text-xs font-bold text-[#1B2019]">
                            {item.title}
                          </h3>
                          <p className="text-[11px] text-[#62685F]">{item.subtitle}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onRemoveDraft(item.id)}
                          aria-label="Hapus item"
                          className="text-[#888E84]"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      {item.targetInfo && (
                        <p className="mt-1 truncate text-[10px] text-[#62685F]">
                          Tujuan: <span className="text-[#1B2019]">{item.targetInfo}</span>
                        </p>
                      )}
                      <p className="mt-1 tabular-nums text-xs font-bold text-[#2F4F24]">
                        {item.price
                          ? `${formatRupiah(item.price * item.quantity)} (×${item.quantity})`
                          : "Harga dikonfirmasi via WA"}
                      </p>
                    </div>
                  </div>
                ))}

                {selectedAssets.length > 0 && (
                  <div className="rounded-2xl border border-[#D3DEC9] bg-[#E4EDE0]/40 p-3">
                    <p className="text-[11px] font-bold text-[#243F1B]">
                      Item Gambar Dipilih ({selectedAssets.length})
                    </p>
                    <div className="mt-2 grid grid-cols-2 gap-2">
                      {selectedAssets.map((entry) => (
                        <div
                          key={entry.item.p}
                          className="flex items-center gap-2 rounded-xl border border-[#E5E6DF] bg-white p-1.5"
                        >
                          <img
                            src={entry.item.p}
                            alt={entry.item.n}
                            className="h-9 w-9 shrink-0 rounded-lg bg-[#F1F1EC] p-1 object-contain"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[10px] font-bold text-[#1B2019]">
                              {entry.item.n}
                            </p>
                            <p className="truncate text-[9px] text-[#62685F]">
                              {entry.item.c}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => onRemoveAsset(entry.item.p)}
                            aria-label="Hapus pilihan"
                            className="text-[#888E84]"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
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
                  <p className="text-xs font-bold text-[#1B2019]">Belum ada riwayat order</p>
                  <p className="mt-1 text-[11px] text-[#62685F]">
                    Pesanan yang kamu buat tersimpan di browser HP ini.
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
                        <div key={idx}>
                          <div className="flex justify-between gap-2 font-semibold text-[#1B2019]">
                            <span className="truncate">{item.productName}</span>
                            {item.subtotal > 0 && (
                              <span className="tabular-nums shrink-0">
                                {formatRupiah(item.subtotal)}
                              </span>
                            )}
                          </div>
                          <p className="line-clamp-2 text-[10px] text-[#62685F]">
                            {item.variantLabel}
                          </p>
                        </div>
                      ))}
                    </div>

                    <div className="flex items-center justify-between border-t border-[#E5E6DF] pt-2">
                      <span className="tabular-nums text-xs font-extrabold text-[#2F4F24]">
                        {order.totalAmount > 0
                          ? formatRupiah(order.totalAmount)
                          : "Konfirmasi Harga"}
                      </span>
                      <a
                        href={buildWhatsAppOrderUrl(order)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-full bg-[#2F4F24] px-3 py-1.5 text-[11px] font-semibold text-white"
                      >
                        Kirim ke WhatsApp
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </div>
                ))
              )}

              <p className="text-[11px] text-[#62685F]">
                WhatsApp Admin:{" "}
                <a
                  href={`https://wa.me/${STORE_CONFIG.whatsappNumber}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[#2F4F24] underline"
                >
                  {STORE_CONFIG.whatsappDisplay}
                </a>
              </p>
            </div>
          )}
        </div>

        {mode === "cart" && totalCount > 0 && (
          <form
            onSubmit={handleCheckout}
            className="space-y-2 border-t border-[#E5E6DF] bg-[#F6F6F2] p-4"
          >
            {selectedAssets.length > 0 && (
              <input
                type="text"
                value={townAccount}
                onChange={(e) => setTownAccount(e.target.value)}
                placeholder="Nama Kota / Kode Invite Township *"
                className="w-full rounded-xl border border-[#D4D7CE] bg-white px-3 py-2 text-xs text-[#1B2019] focus:border-[#2F4F24] focus:outline-none"
              />
            )}

            <input
              type="text"
              value={buyerContact}
              onChange={(e) => setBuyerContact(e.target.value)}
              placeholder="Nomor WhatsApp kamu (misal 0896xxxx) *"
              className="w-full rounded-xl border border-[#D4D7CE] bg-white px-3 py-2 text-xs text-[#1B2019] focus:border-[#2F4F24] focus:outline-none"
            />

            <div className="grid grid-cols-2 gap-2">
              <select
                value={paymentId}
                onChange={(e) => setPaymentId(e.target.value)}
                className="rounded-xl border border-[#D4D7CE] bg-white px-2.5 py-2 text-xs text-[#1B2019] focus:border-[#2F4F24] focus:outline-none"
              >
                {PAYMENT_METHODS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                  </option>
                ))}
              </select>

              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Catatan (opsional)"
                className="rounded-xl border border-[#D4D7CE] bg-white px-2.5 py-2 text-xs text-[#1B2019] focus:border-[#2F4F24] focus:outline-none"
              />
            </div>

            {errorMsg && <p className="text-[11px] font-medium text-red-600">{errorMsg}</p>}

            <div className="flex items-center justify-between pt-1">
              <div className="tabular-nums">
                <span className="block text-[10px] text-[#62685F]">Estimasi Total</span>
                <span className="text-sm font-extrabold text-[#1B2019]">
                  {totalAmount > 0 ? formatRupiah(totalAmount) : "Konfirmasi Admin"}
                </span>
              </div>
              <button
                type="submit"
                className="h-10 rounded-full bg-[#2F4F24] px-5 text-xs font-semibold text-white active:scale-[0.98]"
              >
                Buat Invoice &amp; WA
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
