import { STORE_CONFIG } from "../config/store";
import type { OrderRecord } from "../types/store";

export function formatRupiah(amount: number): string {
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
    `Halo Admin *${STORE_CONFIG.brandName}*, saya mau konfirmasi pesanan:`,
    ``,
    `*Order ID:* ${order.orderId}`,
    `*Metode Bayar:* ${order.paymentMethodName}`,
    `*Kontak Pembeli:* ${order.buyerContact}`,
    ``,
    `*Detail Item:*`,
    ...order.items.map((item, idx) => {
      const secondary = item.targetSecondary ? ` (${item.targetSecondary})` : "";
      return `${idx + 1}. ${item.productName} - ${item.variantLabel} x${item.quantity} = ${formatRupiah(item.subtotal)}\n   Tujuan: ${item.targetPrimary}${secondary}`;
    }),
    ``,
    `*Total Bayar:* ${formatRupiah(order.totalAmount)}`,
    order.note ? `*Catatan:* ${order.note}` : "",
    ``,
    `Mohon info/proses lebih lanjut ya, terima kasih!`,
  ].filter((line) => line !== "");

  const encoded = encodeURIComponent(lines.join("\n"));
  return `https://wa.me/${STORE_CONFIG.whatsappNumber}?text=${encoded}`;
}
