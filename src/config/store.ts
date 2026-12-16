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
    name: "QRIS Otomatis (Rekomendasi)",
    note: "DANA, OVO, GoPay, ShopeePay, BCA, BRI, Mandiri · Verifikasi instan",
  },
  {
    id: "intl_wa",
    name: "Pembayaran Luar Negeri (Chat WA)",
    note: "PayPal / Wise / Transfer Internasional via WhatsApp admin",
  },
] as const;
