import { motion } from "framer-motion";
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { PAYMENT_METHODS, STORE_CONFIG } from "../config/store";
import type {
  AssetGroupId,
  OrderDraftItem,
  OrderRecord,
  SelectedAssetEntry,
} from "../types/store";
import {
  buildWhatsAppOrderUrl,
  formatRupiah,
  generateOrderId,
} from "../utils/format";

interface OrderDrawerModalProps {
  mode: "cart" | "orders" | null;
  draftItems: OrderDraftItem[];
  selectedAssets: SelectedAssetEntry[];
  orders: OrderRecord[];
  onClose: () => void;
  onUpdateDraftQty: (id: string, nextQuantity: number) => void;
  onUpdateAssetQty: (path: string, nextQuantity: number) => void;
  onRemoveDraft: (id: string) => void;
  onRemoveAsset: (path: string) => void;
  onClearAllDrafts: () => void;
  onCreateOrder: (order: OrderRecord) => void;
  onSwitchMode: (mode: "cart" | "orders") => void;
}

const GROUP_LABELS: Record<AssetGroupId, string> = {
  currency: "Dompet & Currency",
  market: "Pasar & Dealer",
  statistic: "Statistik Profil",
  perks: "Buff & Perks",
  lab: "Laboratorium",
  token: "Token Event",
  kupon_booster: "Kupon & Booster",
  bahan_bangunan: "Bahan Bangunan",
  tambang: "Pertambangan",
  puzzle_booster: "Puzzle & Booster",
  decoration: "Dekorasi",
  profile: "Profil & Frame",
  barn: "Isi Lumbung",
  skin: "Skin",
  buildings: "Gedung Utama",
  stickers: "Stiker",
  achievements: "Prestasi",
};

function formatAssetQty(entry: SelectedAssetEntry): string {
  if (entry.modeLabel) return entry.modeLabel;
  return `×${entry.quantity.toLocaleString("id-ID")}`;
}

function formatDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat("id-ID", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function OrderDrawerModal({
  mode,
  draftItems,
  selectedAssets,
  orders,
  onClose,
  onUpdateDraftQty,
  onUpdateAssetQty,
  onRemoveDraft,
  onRemoveAsset,
  onClearAllDrafts,
  onCreateOrder,
  onSwitchMode,
}: OrderDrawerModalProps) {
  const [checkoutStep, setCheckoutStep] = useState<"cart" | "checkout">("cart");
  const [townshipTarget, setTownshipTarget] = useState("");
  const [buyerContact, setBuyerContact] = useState("");
  const [paymentId, setPaymentId] = useState<string>(PAYMENT_METHODS[0].id);
  const [note, setNote] = useState("");
  const [formError, setFormError] = useState("");

  useEffect(() => {
    if (mode !== null) {
      setCheckoutStep("cart");
      setFormError("");
    }
  }, [mode]);

  const totalLineCount = draftItems.length + selectedAssets.length;
  const fixedPriceTotal = useMemo(
    () =>
      draftItems.reduce(
        (sum, item) => sum + (item.price ? item.price * item.quantity : 0),
        0,
      ),
    [draftItems],
  );
  const hasCustomPriceItems = useMemo(
    () =>
      selectedAssets.length > 0 ||
      draftItems.some((item) => !item.price || item.price <= 0),
    [draftItems, selectedAssets],
  );
  const needsTownshipTarget = useMemo(
    () =>
      selectedAssets.length > 0 ||
      draftItems.some((item) => !item.targetInfo?.trim()),
    [draftItems, selectedAssets],
  );

  if (!mode) return null;

  const selectedPayment =
    PAYMENT_METHODS.find((m) => m.id === paymentId) ?? PAYMENT_METHODS[0];

  const handleCheckoutSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (totalLineCount === 0) {
      setFormError("Keranjang masih kosong.");
      return;
    }
    if (needsTownshipTarget && !townshipTarget.trim()) {
      setFormError("Isi Nama Kota atau Kode Invite Township terlebih dahulu.");
      return;
    }
    if (!buyerContact.trim()) {
      setFormError("Isi nomor WhatsApp kamu agar admin bisa menghubungi.");
      return;
    }

    const orderItems: OrderRecord["items"] = [
      ...draftItems.map((item) => ({
        productName: item.title,
        variantLabel: item.subtitle,
        quantity: item.quantity,
        subtotal: item.price ? item.price * item.quantity : 0,
        targetPrimary: item.targetInfo?.trim() || townshipTarget.trim() || "-",
      })),
      ...selectedAssets.map((entry) => ({
        productName: entry.item.n,
        variantLabel: `${GROUP_LABELS[entry.group]}${entry.modeLabel ? ` (${entry.modeLabel})` : ""}`,
        quantity: entry.modeLabel ? 1 : entry.quantity,
        subtotal: 0,
        targetPrimary: townshipTarget.trim() || "-",
      })),
    ];

    const newOrder: OrderRecord = {
      orderId: generateOrderId(),
      createdAt: new Date().toISOString(),
      items: orderItems,
      totalAmount: fixedPriceTotal,
      paymentMethodName: selectedPayment.name,
      buyerContact: buyerContact.trim(),
      note: note.trim() || undefined,
      status: "Menunggu Konfirmasi Admin",
    };

    onCreateOrder(newOrder);
    onClearAllDrafts();
    setNote("");
    setFormError("");
    setCheckoutStep("cart");

    const waUrl = buildWhatsAppOrderUrl(newOrder);
    window.open(waUrl, "_blank", "noopener,noreferrer");
    onSwitchMode("orders");
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/35 backdrop-blur-md overscroll-none"
      onClick={onClose}
    >
      <motion.div
        initial={{ y: 32, opacity: 0.92 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 360, damping: 32 }}
        className="w-full max-w-[460px] h-[85svh] bg-[#F6F6F2] rounded-t-3xl flex flex-col overflow-hidden shadow-xl border-t border-black/10"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="w-10 h-1 bg-black/15 rounded-full mx-auto mt-2.5 shrink-0" />

        {/* Header */}
        <div className="px-4 pt-3 pb-3 bg-white border-b border-black/6 shrink-0">
          <div className="flex items-center justify-between gap-2">
            {mode === "cart" && checkoutStep === "checkout" ? (
              <button
                type="button"
                onClick={() => {
                  setCheckoutStep("cart");
                  setFormError("");
                }}
                className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#2F4F24] bg-[#E4EDE0] px-3 py-2 rounded-full active:scale-95 transition-transform"
              >
                <ArrowLeft className="w-4 h-4" />
                Kembali ke Keranjang
              </button>
            ) : (
              <div className="flex items-center gap-1.5 bg-[#F1F1EC] p-1 rounded-full">
                <button
                  type="button"
                  onClick={() => {
                    setCheckoutStep("cart");
                    onSwitchMode("cart");
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-semibold transition-colors ${
                    mode === "cart"
                      ? "bg-[#2F4F24] text-white"
                      : "text-[#5A5D54]"
                  }`}
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  Keranjang ({totalLineCount})
                </button>
                <button
                  type="button"
                  onClick={() => onSwitchMode("orders")}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-semibold transition-colors ${
                    mode === "orders"
                      ? "bg-[#2F4F24] text-white"
                      : "text-[#5A5D54]"
                  }`}
                >
                  <ClipboardList className="w-3.5 h-3.5" />
                  Invoice ({orders.length})
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup panel"
              className="w-9 h-9 rounded-full bg-[#F1F1EC] flex items-center justify-center text-[#181A16] active:scale-95"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-4 space-y-3">
          {mode === "cart" && checkoutStep === "cart" && (
            <>
              {totalLineCount === 0 ? (
                <div className="bg-white rounded-3xl p-7 text-center border border-black/5">
                  <div className="w-12 h-12 rounded-2xl bg-[#E4EDE0] text-[#2F4F24] flex items-center justify-center mx-auto mb-3">
                    <ShoppingBag className="w-6 h-6" />
                  </div>
                  <p className="text-[15px] font-bold text-[#181A16]">
                    Keranjang masih kosong
                  </p>
                  <p className="text-[12px] text-[#6B6F65] mt-1 leading-relaxed">
                    Ketuk kategori Township, Sewa App, atau Script GG lalu
                    tentukan jumlah item yang ingin dipesan.
                  </p>
                  <button
                    type="button"
                    onClick={onClose}
                    className="mt-4 px-5 py-2.5 rounded-full bg-[#2F4F24] text-white text-[13px] font-semibold"
                  >
                    Pilih Produk
                  </button>
                </div>
              ) : (
                <>
                  <div className="bg-[#E4EDE0]/75 border border-[#2F4F24]/15 rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-2">
                    <p className="text-[11.5px] text-[#223A1A] leading-snug">
                      Invoice belum dibuat. Atur item dan jumlahnya dulu sebelum
                      lanjut checkout.
                    </p>
                    <button
                      type="button"
                      onClick={onClearAllDrafts}
                      className="text-[11px] font-semibold text-[#8A3B2E] shrink-0 underline underline-offset-2"
                    >
                      Kosongkan
                    </button>
                  </div>

                  {draftItems.map((item) => (
                    <div
                      key={item.id}
                      className="bg-white rounded-2xl p-3 border border-black/5 flex items-center gap-3"
                    >
                      <div className="w-12 h-12 rounded-xl bg-[#F6F6F2] shrink-0 flex items-center justify-center overflow-hidden border border-black/5">
                        {item.image ? (
                          <img
                            src={item.image}
                            alt={item.title}
                            className="w-10 h-10 object-contain"
                          />
                        ) : (
                          <ShoppingBag className="w-5 h-5 text-[#2F4F24]" />
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <p className="text-[13px] font-bold text-[#181A16] truncate">
                          {item.title}
                        </p>
                        <p className="text-[11px] text-[#6B6F65] truncate">
                          {item.subtitle}
                        </p>
                        {item.targetInfo && (
                          <p className="text-[10.5px] text-[#2F4F24] font-medium mt-0.5 truncate">
                            Akun: {item.targetInfo}
                          </p>
                        )}
                        <p className="text-[12px] font-semibold text-[#181A16] mt-1">
                          {item.price && item.price > 0
                            ? formatRupiah(item.price * item.quantity)
                            : "Harga konfirmasi admin"}
                        </p>
                      </div>

                      <div className="flex flex-col items-end gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => onRemoveDraft(item.id)}
                          aria-label={`Hapus ${item.title}`}
                          className="text-[#9A9D93] hover:text-[#B33A2B] p-1"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                        <div className="inline-flex items-center bg-[#F1F1EC] rounded-full p-0.5">
                          <button
                            type="button"
                            onClick={() => onUpdateDraftQty(item.id, item.quantity - 1)}
                            aria-label="Kurangi jumlah"
                            className="w-7 h-7 rounded-full flex items-center justify-center text-[#181A16] active:bg-white"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <input
                            type="number"
                            inputMode="numeric"
                            min={1}
                            value={item.quantity}
                            onChange={(e) => {
                              const val = parseInt(e.target.value, 10);
                              onUpdateDraftQty(
                                item.id,
                                Number.isFinite(val) && val > 0 ? val : 1,
                              );
                            }}
                            aria-label={`Jumlah ${item.title}`}
                            className="tabular-nums w-12 bg-transparent text-center text-[12px] font-bold text-[#181A16] focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => onUpdateDraftQty(item.id, item.quantity + 1)}
                            aria-label="Tambah jumlah"
                            className="w-7 h-7 rounded-full flex items-center justify-center text-[#181A16] active:bg-white"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}

                  {selectedAssets.map((entry) => {
                    const assetKey = entry.packId ?? entry.item.p;
                    return (
                      <div
                        key={assetKey}
                        className="bg-white rounded-2xl p-3 border border-black/5 flex items-center gap-3"
                      >
                        <div className="w-12 h-12 rounded-xl bg-[#F6F6F2] shrink-0 flex items-center justify-center p-1 border border-black/5">
                          <img
                            src={entry.item.p}
                            alt={entry.item.n}
                            className="w-full h-full object-contain"
                          />
                        </div>

                        <div className="flex-1 min-w-0">
                          <p className="text-[13px] font-bold text-[#181A16] truncate">
                            {entry.item.n}
                          </p>
                          <p className="text-[11px] text-[#6B6F65] truncate">
                            {GROUP_LABELS[entry.group]}
                            {entry.item.s ? ` · ${entry.item.s}` : ""}
                          </p>
                          <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-[#E4EDE0] text-[#2F4F24] text-[10.5px] font-bold">
                            {formatAssetQty(entry)}
                          </span>
                        </div>

                        <div className="flex flex-col items-end gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => onRemoveAsset(assetKey)}
                            aria-label={`Hapus ${entry.item.n}`}
                            className="text-[#9A9D93] hover:text-[#B33A2B] p-1"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                          {!entry.modeLabel && !entry.packId && (
                            <div className="inline-flex items-center bg-[#F1F1EC] rounded-full p-0.5">
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateAssetQty(entry.item.p, entry.quantity - 1)
                                }
                                aria-label="Kurangi jumlah item"
                                className="w-7 h-7 rounded-full flex items-center justify-center text-[#181A16] active:bg-white"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              <input
                                type="number"
                                inputMode="numeric"
                                min={1}
                                value={entry.quantity}
                                onChange={(e) => {
                                  const val = parseInt(e.target.value, 10);
                                  onUpdateAssetQty(
                                    entry.item.p,
                                    Number.isFinite(val) && val > 0 ? val : 1,
                                  );
                                }}
                                aria-label={`Jumlah ${entry.item.n}`}
                                className="tabular-nums w-12 bg-transparent text-center text-[11.5px] font-bold text-[#181A16] focus:outline-none"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateAssetQty(entry.item.p, entry.quantity + 1)
                                }
                                aria-label="Tambah jumlah item"
                                className="w-7 h-7 rounded-full flex items-center justify-center text-[#181A16] active:bg-white"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </>
              )}
            </>
          )}

          {mode === "cart" && checkoutStep === "checkout" && (
            <form
              id="pevita-checkout-form"
              onSubmit={handleCheckoutSubmit}
              className="space-y-3"
            >
              <div className="bg-white rounded-2xl p-3.5 border border-black/5">
                <div className="flex items-center justify-between text-[12px]">
                  <span className="text-[#6B6F65]">Total Item Dipilih</span>
                  <span className="font-bold text-[#181A16]">
                    {totalLineCount} item
                  </span>
                </div>
                {fixedPriceTotal > 0 && (
                  <div className="flex items-center justify-between text-[12.5px] mt-1.5 pt-1.5 border-t border-black/5">
                    <span className="text-[#6B6F65]">Subtotal Produk</span>
                    <span className="font-bold text-[#2F4F24]">
                      {formatRupiah(fixedPriceTotal)}
                    </span>
                  </div>
                )}
              </div>

              {needsTownshipTarget && (
                <div className="bg-white rounded-2xl p-3.5 border border-black/5">
                  <label className="block text-[12px] font-bold text-[#181A16] mb-1.5">
                    Nama Kota / Kode Invite Township *
                  </label>
                  <input
                    type="text"
                    value={townshipTarget}
                    onChange={(e) => setTownshipTarget(e.target.value)}
                    placeholder="Contoh: Kota Pevita / #ABC123"
                    className="w-full h-11 px-3.5 rounded-xl bg-[#F6F6F2] border border-black/8 text-[13px] text-[#181A16] placeholder:text-[#8E9286] focus:outline-none focus:border-[#2F4F24]"
                  />
                </div>
              )}

              <div className="bg-white rounded-2xl p-3.5 border border-black/5">
                <label className="block text-[12px] font-bold text-[#181A16] mb-1.5">
                  Nomor WhatsApp *
                </label>
                <input
                  type="tel"
                  value={buyerContact}
                  onChange={(e) => setBuyerContact(e.target.value)}
                  placeholder="Contoh: 08968849xxxx"
                  className="w-full h-11 px-3.5 rounded-xl bg-[#F6F6F2] border border-black/8 text-[13px] text-[#181A16] placeholder:text-[#8E9286] focus:outline-none focus:border-[#2F4F24]"
                />
              </div>

              <div className="bg-white rounded-2xl p-3.5 border border-black/5 space-y-2">
                <label className="block text-[12px] font-bold text-[#181A16]">
                  Metode Pembayaran
                </label>
                <div className="space-y-2">
                  {PAYMENT_METHODS.map((method) => {
                    const active = paymentId === method.id;
                    return (
                      <button
                        key={method.id}
                        type="button"
                        onClick={() => setPaymentId(method.id)}
                        className={`w-full text-left px-3.5 py-2.5 rounded-xl border transition-colors ${
                          active
                            ? "bg-[#E4EDE0]/60 border-[#2F4F24]"
                            : "bg-[#F6F6F2] border-transparent"
                        }`}
                      >
                        <p className="text-[12.5px] font-bold text-[#181A16]">
                          {method.name}
                        </p>
                        <p className="text-[11px] text-[#6B6F65]">
                          {method.note}
                        </p>
                      </button>
                    );
                  })}
                </div>

                {paymentId === "qris" && (
                  <div className="pt-2 flex flex-col items-center bg-[#F6F6F2] rounded-xl p-3">
                    <img
                      src={STORE_CONFIG.qrisImage}
                      alt="QRIS Pevita Store"
                      className="w-40 h-40 object-contain rounded-lg bg-white p-1.5 border border-black/5"
                    />
                    <p className="text-[11px] text-[#5A5D54] mt-2 text-center">
                      Scan QRIS lalu kirim bukti bayar ke WA admin.
                    </p>
                  </div>
                )}
              </div>

              <div className="bg-white rounded-2xl p-3.5 border border-black/5">
                <label className="block text-[12px] font-bold text-[#181A16] mb-1.5">
                  Catatan Tambahan (Opsional)
                </label>
                <textarea
                  rows={2}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Contoh: minta diproses sore atau tambahan detail item..."
                  className="w-full p-3 rounded-xl bg-[#F6F6F2] border border-black/8 text-[13px] text-[#181A16] placeholder:text-[#8E9286] focus:outline-none focus:border-[#2F4F24] resize-none"
                />
              </div>

              {formError && (
                <p className="text-[12px] font-semibold text-[#B33A2B] bg-[#FCECE9] px-3.5 py-2.5 rounded-xl">
                  {formError}
                </p>
              )}
            </form>
          )}

          {mode === "orders" && (
            <>
              {orders.length === 0 ? (
                <div className="bg-white rounded-3xl p-7 text-center border border-black/5">
                  <div className="w-12 h-12 rounded-2xl bg-[#F1F1EC] text-[#5A5D54] flex items-center justify-center mx-auto mb-3">
                    <ClipboardList className="w-6 h-6" />
                  </div>
                  <p className="text-[15px] font-bold text-[#181A16]">
                    Belum ada invoice tersimpan
                  </p>
                  <p className="text-[12px] text-[#6B6F65] mt-1">
                    Invoice baru otomatis muncul di sini setelah kamu tekan
                    Buat Invoice saat checkout.
                  </p>
                </div>
              ) : (
                orders.map((order) => (
                  <div
                    key={order.orderId}
                    className="bg-white rounded-2xl p-4 border border-black/6 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-[13px] font-bold text-[#181A16]">
                          {order.orderId}
                        </p>
                        <p className="text-[11px] text-[#6B6F65]">
                          {formatDateTime(order.createdAt)} ·{" "}
                          {order.paymentMethodName}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#E4EDE0] text-[#2F4F24] text-[10.5px] font-semibold shrink-0">
                        <CheckCircle2 className="w-3 h-3" />
                        {order.status}
                      </span>
                    </div>

                    <div className="bg-[#F6F6F2] rounded-xl p-2.5 space-y-1.5">
                      {order.items.map((item, idx) => (
                        <div
                          key={`${order.orderId}-${idx}`}
                          className="flex items-start justify-between gap-2 text-[11.5px]"
                        >
                          <div className="min-w-0">
                            <p className="font-semibold text-[#181A16] truncate">
                              {item.productName}{" "}
                              <span className="text-[#2F4F24]">
                                ({item.quantity.toLocaleString("id-ID")}×)
                              </span>
                            </p>
                            <p className="text-[10.5px] text-[#6B6F65] truncate">
                              {item.variantLabel} · {item.targetPrimary}
                            </p>
                          </div>
                          <span className="font-semibold text-[#181A16] shrink-0">
                            {item.subtotal > 0
                              ? formatRupiah(item.subtotal)
                              : "Konfirmasi"}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <div>
                        <p className="text-[10.5px] text-[#6B6F65]">
                          Total Tercatat
                        </p>
                        <p className="text-[13px] font-bold text-[#181A16]">
                          {order.totalAmount > 0
                            ? formatRupiah(order.totalAmount)
                            : "Konfirmasi Admin WA"}
                        </p>
                      </div>
                      <a
                        href={buildWhatsAppOrderUrl(order)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#2F4F24] text-white text-[12px] font-semibold active:scale-95"
                      >
                        Kirim ke WA
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    </div>
                  </div>
                ))
              )}
            </>
          )}
        </div>

        {/* Sticky Footer */}
        {mode === "cart" && totalLineCount > 0 && (
          <div className="px-4 pt-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] bg-white border-t border-black/8 shrink-0">
            {checkoutStep === "cart" ? (
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[11px] text-[#6B6F65]">
                    {fixedPriceTotal > 0
                      ? "Estimasi produk tetap"
                      : `${totalLineCount} item siap checkout`}
                  </p>
                  <p className="text-[14px] font-bold text-[#181A16] truncate">
                    {fixedPriceTotal > 0
                      ? formatRupiah(fixedPriceTotal)
                      : "Konfirmasi harga di WA"}
                    {fixedPriceTotal > 0 && hasCustomPriceItems
                      ? " + Custom"
                      : ""}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setCheckoutStep("checkout")}
                  className="px-4 py-3 rounded-full bg-[#2F4F24] text-white text-[13px] font-bold shrink-0 active:scale-95 transition-transform"
                >
                  Lanjut Checkout ({totalLineCount})
                </button>
              </div>
            ) : (
              <button
                type="submit"
                form="pevita-checkout-form"
                className="w-full py-3.5 rounded-full bg-[#2F4F24] text-white text-[13.5px] font-bold active:scale-[0.98] transition-transform"
              >
                Buat Invoice &amp; Kirim WA
              </button>
            )}
          </div>
        )}
      </motion.div>
    </div>
  );
}
