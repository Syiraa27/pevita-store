export const STORE_CONFIG = {
  brandName: "Pevita Store",
  parentBrand: "Pevita Workspace",
  domain: "store.pevitaworkspace.my.id",
  tagline: "Sewa aplikasi Pevita Workspace, Script GG, serta top up token, coin, dan skin dalam satu tempat.",
  // Ganti dengan nomor WhatsApp admin kamu (format internasional tanpa +, contoh: 6281234567890)
  whatsappNumber: "6281234567890",
  telegramUsername: "pevitaworkspace",
  supportHours: "Setiap hari, 08.00 – 23.00 WIB",
  qrisImage: "/images/qris/qris-sample.svg",
  qrisMerchantName: "PEVITA WORKSPACE STORE",
} as const;

export const PAYMENT_METHODS = [
  {
    id: "qris",
    name: "QRIS (Semua E-Wallet & Bank)",
    note: "DANA, OVO, GoPay, ShopeePay, BCA, BRI, Mandiri",
    accountInfo: "Scan QRIS saat konfirmasi order",
  },
  {
    id: "ewallet",
    name: "DANA / GoPay / OVO",
    note: "Transfer langsung ke nomor e-wallet admin",
    accountInfo: "0812-3456-7890 a.n. Pevita Admin (contoh)",
  },
  {
    id: "bank",
    name: "Transfer Bank (BCA / SeaBank)",
    note: "Verifikasi manual cepat via WhatsApp",
    accountInfo: "BCA 1234567890 a.n. Pevita Admin (contoh)",
  },
] as const;
