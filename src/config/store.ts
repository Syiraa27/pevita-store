export const STORE_CONFIG = {
  brandName: "Pevita Store",
  parentBrand: "Pevita Workspace",
  domain: "store.pevitaworkspace.my.id",
  tagline: "Layanan Township, Sewa Pevita Workspace & Script GG — mudah, cepat, terpercaya.",
  whatsappNumber: "6289688492472",
  whatsappDisplay: "0896-8849-2472",
  telegramUsername: "pevitaworkspace",
  supportHours: "Setiap hari, 08.00 – 23.00 WIB",
  qrisImage: "/images/qris/qris-sample.svg",
  qrisMerchantName: "PEVITA STORE",
} as const;

export const PAYMENT_METHODS = [
  {
    id: "qris",
    name: "QRIS (Semua E-Wallet & Bank)",
    note: "DANA, OVO, GoPay, ShopeePay, BCA, BRI, Mandiri",
  },
  {
    id: "ewallet",
    name: "DANA / GoPay / OVO / ShopeePay",
    note: "Kirim bukti transfer langsung via WhatsApp",
  },
  {
    id: "bank",
    name: "Transfer Bank",
    note: "Konfirmasi cepat via WhatsApp admin",
  },
] as const;
