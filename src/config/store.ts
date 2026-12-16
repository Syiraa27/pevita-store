export const STORE_CONFIG = {
  brandName: "Pevita Store",
  parentBrand: "Pevita Workspace",
  domain: "store.pevitaworkspace.my.id",
  tagline: "Layanan Township, sewa Pevita Workspace, dan Script GG.",
  whatsappNumber: "6285959144553",
  whatsappDisplay: "0859-5914-4553",
  telegramUsername: "pevitaworkspace",
  supportHours: "Setiap hari, 08.00 - 23.00 WIB",
  qrisImage: "/images/qris/qris-ernot.webp",
  qrisMerchantName: "ERNOT STORE",
  payApiUrl: "https://pay.pevitaworkspace.my.id",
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
    note: "Kirim bukti transfer via WhatsApp",
  },
  {
    id: "bank",
    name: "Transfer Bank",
    note: "Konfirmasi cepat via WhatsApp admin",
  },
] as const;
