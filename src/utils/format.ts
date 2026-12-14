import { STORE_CONFIG } from "../config/store";
import type { OrderRecord } from "../types/store";

export function formatRupiah(amount: number): string {
  if (amount <= 0) return "Konfirmasi Admin";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function generateOrderId(): string {
  const now = new Date();
  const yymmdd =
    String(now.getFullYear()).slice(-2) +
    String(now.getMonth() + 1).padStart(2, "0") +
    String(now.getDate()).padStart(2, "0");
  const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `PVT-${yymmdd}-${rand}`;
}

export function buildWhatsAppOrderUrl(order: OrderRecord): string {
  const lines = [
    `Halo Admin *${STORE_CONFIG.brandName}*, saya mau order:`,
    ``,
    `*Order ID:* ${order.orderId}`,
    `*Metode Bayar:* ${order.paymentMethodName}`,
    `*Kontak Pembeli:* ${order.buyerContact}`,
    ``,
    `*Daftar Item:*`,
    ...order.items.map((item, idx) => {
      const priceText = item.subtotal > 0 ? ` — ${formatRupiah(item.subtotal)}` : "";
      const secondary = item.targetSecondary ? ` (${item.targetSecondary})` : "";
      return `${idx + 1}. *${item.productName}* [${item.variantLabel}] ×${item.quantity}${priceText}\n   Tujuan/Detail: ${item.targetPrimary}${secondary}`;
    }),
    ``,
    order.totalAmount > 0 ? `*Estimasi Total:* ${formatRupiah(order.totalAmount)}` : `*Total:* Mohon info total harga ya min`,
    order.note ? `*Catatan:* ${order.note}` : "",
    ``,
    `Terima kasih!`,
  ].filter((line) => line !== "");

  return `https://wa.me/${STORE_CONFIG.whatsappNumber}?text=${encodeURIComponent(lines.join("\n"))}`;
}
