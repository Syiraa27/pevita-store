import type { DigitalProduct } from "../types/store";

export const WORKSPACE_AND_SCRIPT_PRODUCTS: DigitalProduct[] = [
  {
    id: "workspace-pro",
    name: "Sewa Pevita Workspace Pro",
    category: "workspace",
    badge: "Populer",
    image: "/images/workspace/pevita-pro.svg",
    price: 35000,
    originalPrice: 45000,
    shortDesc: "Akses penuh aplikasi Pevita Workspace, sinkronisasi cloud, dan multi-fitur.",
    targetLabel: "Email / Username Pevita",
    targetPlaceholder: "Contoh: user@pevitaworkspace.my.id",
    secondaryLabel: "Device / OS (Opsional)",
    secondaryPlaceholder: "Contoh: Android 14",
    deliveryType: "Aktivasi Akun 5-15 Menit",
    variants: [
      { id: "7d", label: "Sewa 7 Hari", price: 15000 },
      { id: "30d", label: "Sewa 30 Hari", price: 35000, originalPrice: 45000 },
      { id: "90d", label: "Sewa 90 Hari", price: 90000, originalPrice: 120000 },
    ],
  },
  {
    id: "script-gg-vip",
    name: "Script GG All-in-One VIP",
    category: "script",
    badge: "Lengkap",
    image: "/images/scripts/script-vip.svg",
    price: 50000,
    originalPrice: 65000,
    shortDesc: "Koleksi script GG untuk kebutuhan Township dan utility.",
    targetLabel: "WhatsApp / Telegram Pengiriman",
    targetPlaceholder: "Contoh: 0896xxxx atau @username",
    secondaryLabel: "Versi GG / Arsitektur",
    secondaryPlaceholder: "Contoh: ARM64 / GG v101.1",
    deliveryType: "Kirim File Script + Panduan",
    variants: [
      { id: "single", label: "Lisensi 1 Device", price: 50000, originalPrice: 65000 },
      { id: "multi", label: "Lisensi 2 Device + Update", price: 85000, originalPrice: 110000 },
    ],
  },
];
