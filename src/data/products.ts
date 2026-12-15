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
    shortDesc:
      "Aplikasi Android Explicator Hub buatan Pevita untuk kelola save data Township, injeksi 994+ dekorasi, 309 skin, 475 profil, dan 58+ alat otomatis.",
    highlights: [
      "58+ Katalog Fitur (XP Train/Plane, Coin, Barn, Balloon)",
      "309 Skin (13 Kategori) & 475 Kustomisasi Profil",
      "Unlock 994+ Dekorasi dengan Batch Qty (10x-100x)",
      "Perks Buff & 11 Token Event (Anti-Reset Layout)",
      "Unblock Akun, Save Sanitizer & Reset Card Supreme",
      "Workspace Manager: Pull, Apply & Export Backup ZIP",
    ],
    gallery: [
      {
        src: "/images/workspace/showcase/01-dashboard.webp",
        label: "Dasbor Utama",
        caption: "Explicator Hub • Statistik kota & Quick Actions",
      },
      {
        src: "/images/workspace/showcase/02-catalog.webp",
        label: "58+ Katalog Fitur",
        caption: "XP Train, XP Plane, Currency, Barn & Tools",
      },
      {
        src: "/images/workspace/showcase/03-skins.webp",
        label: "309 Skin Kota",
        caption: "13 kategori skin transport, pabrik & hewan",
      },
      {
        src: "/images/workspace/showcase/04-profile.webp",
        label: "475 Item Profil",
        caption: "Frame, Badge, Name Style, Title & Avatar",
      },
      {
        src: "/images/workspace/showcase/05-decor.webp",
        label: "994+ Dekorasi",
        caption: "Batch Qty 10x, 25x, 50x, 100x & Custom",
      },
      {
        src: "/images/workspace/showcase/06-perks.webp",
        label: "Perks & Token",
        caption: "11 Token Event & 100% Anti-Reset Layout",
      },
      {
        src: "/images/workspace/showcase/07-recovery.webp",
        label: "Unblock & Fix Bug",
        caption: "Unblock akun, Save Sanitizer & Reset Card",
      },
      {
        src: "/images/workspace/showcase/08-manager.webp",
        label: "Manager & ZIP",
        caption: "Pull, Apply save data & Export ke ZIP",
      },
    ],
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
    shortDesc:
      "Script GameGuardian VIP Explicator Team untuk Township: 16 menu aset lengkap, Advance Gameplay Mods, Duplikat Kartu & dukungan Regatta.",
    highlights: [
      "16 Kategori Aset VIP (Golden Ticket, Freeze, Extra Barn)",
      "Advance Mods: Market Hack, Instant XP, Expand & Cooldown",
      "VIP Support: Duplicate Card, Send Card, XP Train & Regatta",
      "Bulk Claim: 35 Ekspedisi, 56 Sign, 50 Avatar, 50 Stiker",
      "13 Target Skin Kota + Kategori & Search Dekorasi",
      "Inventory: Material Bangunan, Booster Lab, Puzzle & Ingot",
    ],
    gallery: [
      {
        src: "/images/scripts/showcase/01-root-hub.webp",
        label: "Hub Script VIP",
        caption: "Explicator Team Script • Main & Advance Hub",
      },
      {
        src: "/images/scripts/showcase/02-assets-hub.webp",
        label: "16 Menu Aset",
        caption: "Golden Ticket, Freeze Coupons, Barn & Token",
      },
      {
        src: "/images/scripts/showcase/03-advance-mods.webp",
        label: "Advance Mods",
        caption: "Market Hack, Expand Lahan & Freeze Cooldown",
      },
      {
        src: "/images/scripts/showcase/04-vip-support.webp",
        label: "VIP Support",
        caption: "Duplicate Card, Send Card, XP Train & Regatta",
      },
      {
        src: "/images/scripts/showcase/05-decor-browser.webp",
        label: "Dekorasi & Cari",
        caption: "6 Koleksi tema dekorasi + Asset Search VIP",
      },
      {
        src: "/images/scripts/showcase/06-skins-13.webp",
        label: "13 Target Skin",
        caption: "Kastil, Heli, Kereta, Pesawat & Ternak",
      },
      {
        src: "/images/scripts/showcase/07-inventory-boost.webp",
        label: "Inventory & Ingot",
        caption: "Material, Booster Puzzle/Lab & Tambang",
      },
    ],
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