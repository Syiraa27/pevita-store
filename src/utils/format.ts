import { STORE_CONFIG } from "../config/store";
import type { Lang } from "../i18n";
import type { OrderRecord } from "../types/store";

export function formatRupiah(amount: number, lang: Lang = "id"): string {
  if (amount <= 0) {
    return lang === "en" ? "Admin Quote" : "Konfirmasi Admin";
  }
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

export function buildWhatsAppOrderUrl(
  order: OrderRecord,
  lang: Lang = "id",
): string {
  const isEn = lang === "en";
  const isPaid =
    order.status === "PAID" ||
    order.status === "PROCESSED" ||
    order.status === "Selesai";
  const payTotal = order.payAmount ?? order.totalAmount;
  const baseTotal = order.baseAmount ?? order.totalAmount;

  const statusLine = isPaid
    ? isEn
      ? `*Status:* PAID (QRIS Auto-Verified)`
      : `*Status:* LUNAS (Terverifikasi Otomatis QRIS)`
    : order.status === "PENDING"
      ? isEn
        ? `*Status:* Awaiting QRIS Payment`
        : `*Status:* Menunggu Pembayaran QRIS`
      : "";

  const totalSection =
    payTotal > 0
      ? order.uniqueCode && order.uniqueCode > 0
        ? [
            isEn
              ? `*Item Subtotal:* ${formatRupiah(baseTotal, lang)}`
              : `*Subtotal Item:* ${formatRupiah(baseTotal, lang)}`,
            isEn
              ? `*Unique Code:* +Rp ${order.uniqueCode}`
              : `*Kode Unik QRIS:* +Rp ${order.uniqueCode}`,
            isEn
              ? `*Total Transfer:* ${formatRupiah(payTotal, lang)}`
              : `*Total Transfer:* ${formatRupiah(payTotal, lang)}`,
          ]
        : [
            isEn
              ? `*Estimated Total:* ${formatRupiah(payTotal, lang)}`
              : `*Estimasi Total:* ${formatRupiah(payTotal, lang)}`,
          ]
      : [
          isEn
            ? `*Total:* Please share the price quote, thanks!`
            : `*Total:* Mohon info total harga ya min`,
        ];

  const lines = [
    isPaid
      ? isEn
        ? `Hello *${STORE_CONFIG.brandName}* Admin, I have completed payment for:`
        : `Halo Admin *${STORE_CONFIG.brandName}*, pembayaran saya sudah LUNAS untuk:`
      : isEn
        ? `Hello *${STORE_CONFIG.brandName}* Admin, I would like to order:`
        : `Halo Admin *${STORE_CONFIG.brandName}*, saya mau order:`,
    ``,
    `*Order ID:* ${order.orderId}`,
    statusLine,
    isEn
      ? `*Payment Method:* ${order.paymentMethodName}`
      : `*Metode Bayar:* ${order.paymentMethodName}`,
    isEn
      ? `*Buyer Contact:* ${order.buyerContact}`
      : `*Kontak Pembeli:* ${order.buyerContact}`,
    order.payerSender && isPaid
      ? isEn
        ? `*Payer:* ${order.payerSender}`
        : `*Pengirim:* ${order.payerSender}`
      : "",
    ``,
    isEn ? `*Item List:*` : `*Daftar Item:*`,
    ...order.items.map((item, idx) => {
      const priceText =
        item.subtotal > 0 ? ` (${formatRupiah(item.subtotal, lang)})` : "";
      const secondary = item.targetSecondary
        ? ` (${item.targetSecondary})`
        : "";
      const detailLabel = isEn ? "Target/Detail" : "Tujuan/Detail";
      return `${idx + 1}. *${item.productName}* [${item.variantLabel}] ×${item.quantity}${priceText}\n   ${detailLabel}: ${item.targetPrimary}${secondary}`;
    }),
    ``,
    ...totalSection,
    order.note
      ? isEn
        ? `*Note:* ${order.note}`
        : `*Catatan:* ${order.note}`
      : "",
    ``,
    isEn ? `Thank you!` : `Terima kasih!`,
  ].filter((line) => line !== "");

  return `https://wa.me/${STORE_CONFIG.whatsappNumber}?text=${encodeURIComponent(lines.join("\n"))}`;
}
