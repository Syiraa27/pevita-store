import type {
  AssetGroupId,
  AssetItem,
  DigitalProduct,
  TownshipServiceCategory,
} from "./types/store";

export type Lang = "id" | "en";

const SERVICE_TITLE_EN: Record<string, string> = {
  profil: "Profile",
  dompet: "Wallet",
  "golden-pass": "Golden Pass",
  kupon: "Coupons",
  laboratorium: "Laboratory",
  "perks-buff": "Perks & Buffs",
  statistik: "Profile Stats",
  perluasan: "Land Expansion",
  lumbung: "Barn",
  konstruksi: "Construction",
  pertambangan: "Mining",
  token: "Tokens",
  puzzle: "Puzzle",
  "dekorasi-skin-stiker": "Decorations, Skins & Stickers",
  speed: "Speed (Academy)",
  uplevel: "Upgrade Level",
  "coop-frame": "Unlock Co-op Frame",
  "achievement-hall": "Achievement Hall & Museum",
  "selesaikan-misi": "Event Missions",
  spesial: "Special",
  reset: "Reset",
  "duplikat-gedung": "Duplicate Buildings",
  "delete-building": "Delete Building",
  akun: "Account",
};

const SERVICE_OPTION_EN: Record<string, string> = {
  // Profil
  "All Namestyle": "All Namestyles",
  "All Frame": "All Frames",
  "All Avatar": "All Avatars",
  "All Badge": "All Badges",
  "All Title": "All Titles",
  "Up Level Akun": "Account Level Up",
  // Dompet
  Coin: "Coins",
  "Dollar (TCash)": "Township Cash (TCash)",
  // Golden Pass
  "Unlock Goldpass": "Unlock Golden Ticket",
  "Unlock Superpass": "Unlock Super Pass",
  // Kupon
  "Kupon Muat Barang": "Fill Crate Coupon",
  "Kupon Sewa Pasar": "Dealer Hire Coupon",
  "Kupon Buka Lahan": "Land Expansion Coupon",
  "Kupon Upgrade Lumbung": "Barn Upgrade Coupon",
  "Kupon Upgrade Pabrik": "Factory Upgrade Coupon",
  "Kupon Upgrade Kereta": "Train Upgrade Coupon",
  "Kupon Upgrade Pulau": "Island Upgrade Coupon",
  // Laboratorium
  "All Kupon Laboratorium": "All Laboratory Boosters",
  // Perks & Buff
  "Buff Profil": "Profile Perks",
  "X2 Tambang": "Double Mine (2X)",
  "X2 Kereta": "Double Train Material (2X)",
  "Speed Harvest": "Fast Crop Harvest",
  "Speed Plane": "Fast Airplane Schedule",
  "Speed Farms": "Fast Livestock Production",
  "Speed Building": "Fast Construction",
  // Statistik
  "Help Given": "Help Given",
  "Lives Sent": "Lives Sent",
  "Collection Completed": "Collections Completed",
  "First Try Win": "First Try Wins",
  "Regatta Task": "Regatta Tasks",
  "Tanggal Pembuatan Akun": "Account Created Date",
  "Match Level": "Match-3 Level",
  "Kedalaman Tambang": "Mine Depth",
  "Likes Received": "Likes Received",
  // Perluasan
  "Buka Lahan Kota": "Expand All Town Land",
  // Lumbung
  "Lumbung Permanen": "Permanent Barn Upgrade",
  "Lumbung Trial": "Trial Barn Bonus",
  "Isi Lumbung": "Barn Inventory Items",
  "Pakan Ternak": "Animal Feed",
  // Konstruksi
  "Alat Bangunan": "Building Materials",
  "Bursa Alat": "Tool Exchange",
  "Alat Lahan": "Expansion Tools",
  "Alat Lumbung": "Barn Tools",
  // Pertambangan
  "All Alat Tambang": "All Mining Tools",
  "Biji Tambang": "Mining Ores",
  "Emas Batangan": "Ingots",
  "Permata Tambang": "Mining Gems",
  // Token
  "Mekar Riuh": "Buzz Bloom Token",
  "Harta Beku": "Frozen Fortune Token",
  "4 Elemen (Dadu)": "4 Elements (Dice Token)",
  "Event Flip": "Flip The Tiles Token",
  "Token Kopi (Coffee Token)": "Coffee Cup Token",
  "Token Color Match": "Color Match Token",
  "Rumah Keberuntungan (Lucky Clover)": "House of Luck (Lucky Clover)",
  "Regatta (Berlian Ungu)": "Regatta Token",
  "Sunglass Token": "Sunglass Token",
  "Christmas Park Token": "Christmas Park Token",
  "Energi Biru": "Expedition Blue Energy",
  Berlian: "Gems",
  "Star Card Token (Bintang Kartu)": "Star Card Token",
  // Puzzle
  "Booster Luar": "Pre-Game Boosters",
  "Booster Dalam": "In-Game Boosters",
  "Booster Luar dengan Waktu": "Timed Boosters",
  "Unlimited Lives Day": "Unlimited Lives (Daily)",
  "Move Puzzle": "Extra Puzzle Moves",
  "X2 Kuning": "2X Yellow Multiplier",
  "X2 Ungu": "2X Purple Multiplier",
  // Dekorasi, Skin & Stiker
  "All Dekorasi": "All Decorations",
  "All Skin": "All Skins",
  "All Stiker": "All Stickers",
  // Speed
  "Speed Factory": "Factory Speed (Academy)",
  "Speed Island": "Island Speed (Academy)",
  "Speed Train": "Train Speed (Academy)",
  // Up Level
  "Level Maksimal Pabrik": "Max Factory Level",
  "Level Maksimal Kereta": "Max Train Level",
  "Level Maksimal Pulau": "Max Island Level",
  // Coop & Achievement
  "All Achievement Coop": "All Co-op Achievements",
  "Unlock Semua Prestasi": "Unlock All Achievements",
  "Complete Museum": "Complete Museum",
  // Event Misi
  "Co Pilot": "Co-Pilot",
  "Gift Drift (Event Kodok)": "Gift Drift (Frog Event)",
  "Farm Chores (Event Ladang)": "Farm Chores Event",
  "Hall Of Fame (Aula Ketenaran)": "Hall of Fame",
  "Expedition (Update)": "Expedition (Latest)",
  "Rare Treasures": "Rare Treasures",
  "Black Friday": "Black Friday",
  "Date Night": "Date Night",
  "Vacation Book 40/40": "Vacation Book 40/40",
  // Spesial
  "BFF Statue (Stage Base-Max)": "BFF Statue (Stage Base–Max)",
  "Unlock Goldpass Hilang": "Unlock Missing Golden Ticket",
  "Unlock Ekspedisi Hilang": "Unlock Missing Expedition",
  "Unlock Christmas Park": "Unlock Christmas Park",
  "Unlock All Island": "Unlock All Islands",
  "Unlock Legendary Card": "Unlock Legendary Card",
  "Duplicate Jumlah Kartu": "Duplicate Card Count",
  "Ubah Skor Pesawat": "Edit Airplane Score",
  "Box Pasar (Item)": "Market Box (Items)",
  "Box Pasar (Slot)": "Market Box (Slots)",
  // Reset
  "Reset Coin & Tcash": "Reset Coins & TCash",
  "Reset Barn Inventory": "Reset Barn Inventory",
  "Reset Barn Capacity": "Reset Barn Capacity",
  "Reset All Alat Konstruksi": "Reset All Building Tools",
  "Reset All Kupon": "Reset All Coupons",
  "Reset Dekorasi": "Reset Decorations",
  "Reset Puzzle": "Reset Puzzle",
  "Reset Buff Laboratorium": "Reset Lab Boosters",
  "Reset Skin": "Reset Skins",
  "Reset Gedung Komunitas": "Reset Community Buildings",
  "Reset Perumahan Warga": "Reset Houses",
  "Reset Ladang": "Reset Crop Fields",
  "Reset Kedalaman Tambang": "Reset Mine Depth",
  "Reset Semua Kartu": "Reset All Cards",
  "Reset Box Pasar": "Reset Market Boxes",
  "Reset Score Pesawat": "Reset Airplane Score",
  // Duplikat Gedung
  "Gedung Utama (Heli, Airport, Station dll)":
    "Main Buildings (Helipad, Airport, Station, etc.)",
  "Gedung Komunitas": "Community Buildings",
  Kandang: "Animal Coops / Barns",
  Pabrik: "Factories",
  // Delete Building
  Semua: "All Buildings",
  Komunitas: "Community",
  Perumahan: "Houses",
  Ladang: "Crop Fields",
  Dekorasi: "Decorations",
  // Akun
  "Unblock Akun": "Unblock Account",
  "Clone Akun": "Clone Account",
  "Copy Layout Kota": "Copy Town Layout",
  "Akun Baru": "Fresh Account",
  "Perbaikan Bug Panah Pulau": "Fix Island Arrow Bug",
};

const GALLERY_LABEL_EN: Record<string, string> = {
  "Lihat Namestyle": "View Namestyles",
  "Lihat Frame": "View Frames",
  "Lihat Avatar": "View Avatars",
  "Lihat Badge": "View Badges",
  "Lihat Title": "View Titles",
  "Lihat Coin & Cash": "View Coins & TCash",
  "Lihat Buff Perks": "View Perks",
  "Lihat Kupon Upgrade": "View Coupons",
  "Lihat Kupon Lab (9)": "View Lab Boosters (9)",
  "Lihat Buff Profil (18)": "View Profile Perks (18)",
  "Lihat Statistik (9)": "View Stats (9)",
  "Lihat Alat Lahan": "View Land Tools",
  "Lihat Kupon Lahan": "View Expansion Coupons",
  "Lihat Isi Lumbung (315)": "View Barn Items (315)",
  "Lihat Alat Lumbung": "View Barn Tools",
  "Lihat Bahan Bangunan": "View Building Materials",
  "Lihat Bursa Alat": "View Tool Exchange",
  "Alat Tambang": "Mining Tools",
  "Biji Tambang": "Ores",
  Batangan: "Ingots",
  Permata: "Gems",
  "Lihat 12 Token Event": "View 12 Event Tokens",
  "Lihat Booster Puzzle (7)": "View Puzzle Boosters (7)",
  "Lihat Buff X2 & Move": "View 2X & Move Perks",
  "994 Dekorasi": "994 Decorations",
  "309 Skin": "309 Skins",
  "104 Stiker": "104 Stickers",
  "Lihat Pabrik": "View Factories",
  "Lihat Transport": "View Transport",
  "Lihat Achievement Hall (38)": "View Achievements (38)",
  "Lihat Box & Slot Pasar": "View Market Boxes & Slots",
  "Gedung Utama": "Main Buildings",
  Komunitas: "Community",
  Pabrik: "Factories",
};

const ASSET_NAME_EN_BY_CODE: Record<string, string> = {
  Cash: "Township Cash (TCash)",
  Coin: "Coins",
  citymarket: "City Market",
  market_offer: "Market Box (Item)",
  market_slot: "Market Box (Slot)",
  couponhiredealer: "Dealer Hire Coupon",
  couponloadtrainairport: "Load Train & Plane Coupon",
  couponupgradefactory: "Factory Upgrade Coupon",
  couponupgradeisland: "Island Upgrade Coupon",
  couponupgradetrain: "Train Upgrade Coupon",
  freeambarinc: "Barn Upgrade Coupon",
  freeexpansion: "Land Expansion Coupon",
  boostairportcoins: "Airplane Coins Booster",
  boostclanhelprequest: "Co-op Help Request Booster",
  boostdoublefactory: "Double Factory Products Booster",
  boostlanternmine: "Mine Flashlight Booster",
  boostmaxdonate: "Max Donation Booster",
  boostmoneyorder: "Helicopter Order Coins Booster",
  boostprobabilityislands: "Lucky Island Booster",
  boostproductfarm: "Double Farm Animals Booster",
  boostproductharvest: "Double Crop Harvest Booster",
  boostspeedupdealer: "Faster Market Dealer Booster",
  boostspeedupharvest: "Faster Harvest Booster",
  boostspeeduporder: "Faster Order Booster",
  boostspeedupships: "Faster Ships Booster",
  boostspeeduptrains: "Faster Trains Booster",
  booststoragecapacity: "Barn Storage Capacity Booster",
  boosttimefactory: "Faster Factories Booster",
  boosttimemarket: "Faster Market Refresh Booster",
  boosttimesmeltery: "Faster Smelter Booster",
  brick: "Brick",
  glass: "Glass",
  plita: "Slab",
  clay: "Clay",
  drill: "Electric Drill (Tool Exchange)",
  jackhammer: "Jackhammer (Tool Exchange)",
  powersaw: "Power Saw (Tool Exchange)",
  axe: "Axe (Expansion Tool)",
  pick_land: "Shovel / Pick (Expansion)",
  tnt_land: "Saw / Land Tool",
  nailmat: "Nail (Barn Tool)",
  hammermat: "Hammer (Barn Tool)",
  paintredmat: "Red Paint (Barn Tool)",
  m1_pickaxe: "Pickaxe",
  m2_dynamite: "Dynamite",
  m3_tnt: "TNT Barrel",
  o1_bronze_ore: "Bronze Ore",
  o2_silver_ore: "Silver Ore",
  o3_gold_ore: "Gold Ore",
  o4_platinum_ore: "Platinum Ore",
  bronzebullion: "Bronze Ingot",
  silverbullion: "Silver Ingot",
  goldbullion: "Gold Ingot",
  platinumbullion: "Platinum Ingot",
  gem1_topaz: "Topaz Gem",
  gem2_emerald: "Emerald Gem",
  gem3_ruby: "Ruby Gem",
  m3fan: "Fan (Shuffle Puzzle)",
  "11_magic_cauldron_token": "Color Match Token",
};

const ASSET_NAME_ID_BY_CODE: Record<string, string> = {
  "01_town_level": "Level Kota",
  "02_match3_level": "Level Match-3",
  "03_first_try_wins": "Menang Sekali Coba",
  "04_lives_sent": "Nyawa Terkirim",
  "05_help_given": "Bantuan Diberikan",
  "06_collections_completed": "Koleksi Selesai",
  "08_regatta_tasks": "Tugas Regatta",
  "09_likes_received": "Like Diterima",
  "10_account_created_date": "Tanggal Buat Akun",
  "01_fast_construction": "Konstruksi Cepat",
  "02_barn_space_bonus": "Bonus Kapasitas Lumbung",
  "03_activated_golden_ticket": "Tiket Emas Aktif",
  "04_fast_crop_harvest": "Panen Ladang Cepat",
  "05_fast_livestock_production": "Produksi Ternak Cepat",
  "06_double_market_capacity": "Kapasitas Pasar 2X",
  "07_gold_mine_flashlight": "Senter Tambang Emas",
  "08_double_mine_x2": "Hasil Tambang X2",
  "09_double_train_material": "Material Kereta X2",
  "10_helicopter_coin_bonus": "Bonus Koin Helikopter",
  "11_double_clover": "Clover Ganda",
  "12_fast_airplane_schedule": "Jadwal Pesawat Cepat",
  "13_coop_help_premium_airplane": "Bantuan Co-op Pesawat",
  "14_match3_booster_multiplier": "Pengganda Booster Match-3",
  "15_x2_puzzle_multiplier_yellow": "Pengganda Puzzle X2 Kuning",
  "16_x2_puzzle_multiplier_purple": "Pengganda Puzzle X2 Ungu",
  "17_puzzle_extra_moves": "Tambahan Langkah Puzzle",
  "18_welcome_back_mayor": "Welcome Back Mayor",
  "01_2x_crops_double_farm": "2X Hasil Panen Ladang",
  "02_double_farm_animals": "2X Produk Ternak",
  "03_mine_flashlight": "Senter Tambang",
  "04_2x_helicopter_coins": "2X Koin Helikopter",
  "05_2x_faster_factories": "Pabrik 2X Lebih Cepat",
  "06_2x_faster_market": "Pasar 2X Lebih Cepat",
  "07_2x_faster_smelter": "Peleburan 2X Lebih Cepat",
  "08_lucky_voyage_ships": "Kapal Pembawa Keberuntungan",
  "09_coop_help_request_boost": "Boost Permintaan Co-op",
  "11_magic_cauldron_token": "Token Color Match",
};

const SUB_LABELS: Record<string, { id: string; en: string }> = {
  Semua: { id: "Semua", en: "All" },
  Kupon: { id: "Kupon", en: "Coupons" },
  Booster: { id: "Booster", en: "Boosters" },
  "Bahan Bangunan": { id: "Bahan Bangunan", en: "Building Materials" },
  "Bursa Alat": { id: "Bursa Alat", en: "Tool Exchange" },
  "Alat Lahan": { id: "Alat Lahan", en: "Expansion Tools" },
  "Alat Lumbung": { id: "Alat Lumbung", en: "Barn Tools" },
  "Alat Tambang": { id: "Alat Tambang", en: "Mining Tools" },
  "Biji Tambang": { id: "Biji Tambang", en: "Ores" },
  Batangan: { id: "Batangan", en: "Ingots" },
  Permata: { id: "Permata", en: "Gems" },
  "Booster Puzzle": { id: "Booster Puzzle", en: "Puzzle Boosters" },
  Tittle: { id: "Title", en: "Title" },
  community: { id: "Komunitas", en: "Community" },
  factory: { id: "Pabrik", en: "Factories" },
  house: { id: "Perumahan", en: "Houses" },
  main: { id: "Utama", en: "Main" },
  transport: { id: "Transportasi", en: "Transport" },
};

const PRODUCT_EN: Record<
  string,
  {
    name: string;
    badge?: string;
    shortDesc: string;
    targetLabel: string;
    targetPlaceholder: string;
    secondaryLabel?: string;
    secondaryPlaceholder?: string;
    deliveryType: string;
    variants: Record<string, string>;
  }
> = {
  "workspace-pro": {
    name: "Pevita Workspace Pro Rental",
    badge: "Popular",
    shortDesc:
      "Full access to Pevita Workspace app, cloud sync, and all Township tools.",
    targetLabel: "Pevita Email / Username",
    targetPlaceholder: "Example: user@pevitaworkspace.my.id",
    secondaryLabel: "Device / OS (Optional)",
    secondaryPlaceholder: "Example: Android 14",
    deliveryType: "5-15 Min Account Activation",
    variants: {
      "7d": "7-Day Rental",
      "30d": "30-Day Rental",
      "90d": "90-Day Rental",
    },
  },
  "script-gg-vip": {
    name: "Script GG All-in-One VIP",
    badge: "Complete",
    shortDesc:
      "Complete GameGuardian script collection for Township automation & utilities.",
    targetLabel: "WhatsApp / Telegram Delivery",
    targetPlaceholder: "Example: 0896xxxx or @username",
    secondaryLabel: "GG Version / Architecture",
    secondaryPlaceholder: "Example: ARM64 / GG v101.1",
    deliveryType: "Script File + Setup Guide",
    variants: {
      single: "1-Device License",
      multi: "2-Device License + Updates",
    },
  },
};

export const GROUP_LABELS_BY_LANG: Record<Lang, Record<AssetGroupId, string>> = {
  id: {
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
  },
  en: {
    currency: "Wallet & Currency",
    market: "Market & Dealer",
    statistic: "Profile Stats",
    perks: "Perks & Buffs",
    lab: "Laboratory",
    token: "Event Tokens",
    kupon_booster: "Coupons & Boosters",
    bahan_bangunan: "Building Materials",
    tambang: "Mining",
    puzzle_booster: "Puzzle Boosters",
    decoration: "Decorations",
    profile: "Profile & Frames",
    barn: "Barn Items",
    skin: "Skins",
    buildings: "Buildings",
    stickers: "Stickers",
    achievements: "Achievements",
  },
};

export function getServiceTitle(
  service: TownshipServiceCategory,
  lang: Lang,
): string {
  if (lang === "en") return SERVICE_TITLE_EN[service.id] ?? service.title;
  return service.title;
}

export function getServiceOptionLabel(optionLabel: string, lang: Lang): string {
  if (lang === "en") return SERVICE_OPTION_EN[optionLabel] ?? optionLabel;
  return optionLabel;
}

export function getGalleryTabLabel(label: string, lang: Lang): string {
  if (lang === "en") return GALLERY_LABEL_EN[label] ?? label;
  return label;
}

export function getAssetName(item: AssetItem, lang: Lang): string {
  if (lang === "en") {
    return ASSET_NAME_EN_BY_CODE[item.c] ?? item.n;
  }
  return ASSET_NAME_ID_BY_CODE[item.c] ?? item.n;
}

export function getAssetSubLabel(sub: string, lang: Lang): string {
  return SUB_LABELS[sub]?.[lang] ?? sub;
}

export function getLocalizedProduct(
  product: DigitalProduct,
  lang: Lang,
): DigitalProduct {
  if (lang === "id") return product;
  const en = PRODUCT_EN[product.id];
  if (!en) return product;
  return {
    ...product,
    name: en.name,
    badge: en.badge ?? product.badge,
    shortDesc: en.shortDesc,
    targetLabel: en.targetLabel,
    targetPlaceholder: en.targetPlaceholder,
    secondaryLabel: en.secondaryLabel ?? product.secondaryLabel,
    secondaryPlaceholder:
      en.secondaryPlaceholder ?? product.secondaryPlaceholder,
    deliveryType: en.deliveryType,
    variants: product.variants.map((v) => ({
      ...v,
      label: en.variants[v.id] ?? v.label,
    })),
  };
}

export function getAssetSearchText(item: AssetItem): string {
  const en = ASSET_NAME_EN_BY_CODE[item.c] ?? "";
  const id = ASSET_NAME_ID_BY_CODE[item.c] ?? "";
  const subEn = SUB_LABELS[item.s]?.en ?? "";
  return `${item.n} ${en} ${id} ${item.c} ${item.s} ${subEn}`.toLowerCase();
}

export function getServiceSearchText(s: TownshipServiceCategory): string {
  const titleEn = SERVICE_TITLE_EN[s.id] ?? "";
  const itemsEn = s.items.map((it) => SERVICE_OPTION_EN[it] ?? "").join(" ");
  return `${s.title} ${titleEn} ${s.items.join(" ")} ${itemsEn} township`.toLowerCase();
}

export function getProductSearchText(p: DigitalProduct): string {
  const en = PRODUCT_EN[p.id];
  const enStr = en
    ? `${en.name} ${en.shortDesc} ${en.deliveryType}`
    : "";
  return `${p.name} ${p.shortDesc} ${p.category} ${p.deliveryType} ${enStr}`.toLowerCase();
}

export const UI_COPY = {
  id: {
    brandSubtitle: "store",
    refreshTitle: "Refresh halaman",
    themeToDark: "Ganti ke tema gelap",
    themeToLight: "Ganti ke tema terang",
    langToggleLabel: "Ganti bahasa ke Inggris",
    historyPill: "Riwayat",
    heroPhrases: [
      "Township · 2.567 Aset Visual",
      "Sewa Aplikasi Pevita Workspace",
      "Koleksi Script GG All-in-One",
      "Bayar QRIS · Proses via WhatsApp",
    ],
    heroTitle: "Sewa App &",
    heroHighlight: "Item Township.",
    heroDesc: "Pilih item custom qty atau sewa aplikasi dalam satu keranjang.",
    howToOrderLabel: "Cara Order · QRIS, E-Wallet & WA",
    howToOrderOpen: "Tutup",
    howToOrderClosed: "3 Langkah",
    steps: [
      { no: "01", title: "Pilih Item", desc: "Atur qty 1-1.000 atau paket" },
      { no: "02", title: "Cek Keranjang", desc: "Rapikan daftar sebelum bayar" },
      { no: "03", title: "Bayar & WA", desc: "QRIS/Transfer · proses 5-15m" },
    ],
    searchPlaceholder: "Cari item Township, sewa app, atau script...",
    clearSearch: "Hapus pencarian",
    modeAll: "Semua",
    modeTownship: "Township",
    modeSewa: "Sewa",
    directSearchResults: "Hasil Pencarian Aset",
    directSearchUnit: "item",
    sewaEyebrow: "( Harga Tetap · Aktivasi Cepat )",
    sewaTitle: "Sewa App &",
    sewaHighlight: "Script GG",
    sewaCountSuffix: "Paket",
    sewaEmpty: "Tidak ada paket Sewa App atau Script GG yang cocok.",
    badgeSewaApp: "Sewa App",
    badgeScriptGg: "Script GG",
    townshipEyebrow: "( Custom Qty · Harga via Admin WA )",
    townshipTitle: "Layanan &",
    townshipHighlight: "Aset Township",
    townshipCountSuffix: "Kategori",
    filterAll: "Semua",
    filterItem: "Item & Kupon",
    filterKota: "Kota & Dekorasi",
    filterProfil: "Profil & Stiker",
    filterJasa: "Jasa & Paket",
    townshipEmpty: "Kategori tidak ditemukan",
    resetFilter: "Reset Filter",
    openGallery: "Buka Galeri",
    chooseItem: "Pilih Item",
    fotoSuffix: "Foto",
    itemSuffix: "Item",
    showAllCategories: (total: number, hidden: number) =>
      `Tampilkan Semua ${total} Kategori (${hidden} lainnya)`,
    collapseCategories: (n: number) => `Ringkas jadi ${n} kategori teratas`,
    helpTitle: "Butuh bantuan pilih item?",
    helpHours: "Admin aktif Setiap hari, 08.00 - 23.00 WIB",
    footerPortal: "Portal Utama",
    bottomCartItems: (count: number) => `${count} item di keranjang`,
    bottomCartCta: "Lihat Keranjang",
    pullToRefresh: "Tarik untuk refresh",
    releaseToRefresh: "Lepas untuk refresh",
    refreshing: "Memuat ulang...",
    backAllCatalog: "Semua Katalog",
    back: "Kembali",
    catCrumbGal: (count: string) => `( Katalog · ${count} Aset )`,
    catCrumbOpt: (count: number) => `( Katalog · ${count} Layanan )`,
    catSubWithGallery:
      "Pilih tab gambar untuk item spesifik, atau Paket All untuk layanan sekaligus. Harga dihitung admin di WA.",
    catSubOptionsOnly:
      "Ketuk item untuk atur jumlah (1-1.000 / custom) atau pakai Tandai Semua. Harga dihitung admin di WA.",
    packageAllTab: (n: number) => `Paket All / Layanan (${n})`,
    searchAssetPlaceholder: "Cari nama atau kode gambar...",
    searchServicePlaceholder: "Cari item layanan...",
    allSubLabel: "Semua",
    allMarkedGallery: (n: string) => `Semua ${n} item ditandai`,
    availableGallery: (n: string) => `${n} item tersedia`,
    markAllDone: "Semua Ditandai · Batal",
    markAllBtn: (n: string) => `Tandai Semua (${n})`,
    markedFraction: (marked: number, total: number) =>
      `${marked} / ${total} ditandai`,
    assetNotFound: "Item tidak ditemukan",
    assetNotFoundHint: 'Coba kata kunci lain atau pilih tab "Semua".',
    loadMore: (rem: string) => `Muat ${rem} item lagi`,
    qtySetTap: "Ketuk pilih qty",
    qtySavedDetail: (qty: string) => `Qty: ${qty} · Buka detail`,
    detailItemCrumb: (sub: string) => `( Detail Item · ${sub} )`,
    detailDescAsset: (code: string) =>
      `Kode aset ${code}. Atur jumlah lalu masuk keranjang. Harga dikonfirmasi admin via WA.`,
    detailDescOpt: (cat: string) =>
      `Layanan ${cat}. Tentukan jumlah pesanan lalu masuk keranjang. Harga dikonfirmasi admin via WA.`,
    qtyCustomTitle: "Jumlah Custom (Qty)",
    quickSelectTitle: "Pilih Cepat",
    saveUpdateCart: (qty: string) => `Perbarui di Keranjang (×${qty})`,
    addToCartBtn: (qty: string) => `+ Masuk Keranjang (×${qty})`,
    savedBanner: (qty: string) => `Tersimpan (×${qty})`,
    cartShort: "Keranjang",
    relatedAssetsTitle: "Item Lain di",
    relatedHighlight: "Kategori Ini",
    relatedOptionsTitle: "Opsi Lain di",
    selectPackageLabel: "1. Pilih Paket / Durasi",
    subtotalLabel: "Subtotal",
    addCartPlus: "+ Masuk Keranjang",
    requiredFieldError: (label: string) => `Mohon isi "${label}" terlebih dahulu.`,
    cartCrumb: "( Keranjang & Checkout )",
    ordersCrumb: "( Riwayat Invoice )",
    backToCart: "Kembali ke Keranjang",
    continueShopping: "Lanjut Belanja",
    cartTab: (n: number) => `Keranjang (${n})`,
    invoiceTab: (n: number) => `Invoice (${n})`,
    emptyCartTitle: "Keranjang masih kosong",
    emptyCartDesc:
      "Ketuk kategori Township, Sewa Workspace, atau Script GG lalu tentukan jumlah item yang kamu inginkan.",
    viewCatalogBtn: "Lihat Katalog",
    cartHint:
      "Invoice belum dibuat. Atur item dan jumlahnya dulu sebelum lanjut checkout.",
    clearCartBtn: "Kosongkan",
    accountPrefix: "Akun:",
    priceAdminConfirm: "Harga konfirmasi admin",
    priceViaAdminWa: "Harga via Admin WA",
    totalItemsLabel: "Total Item Dipilih",
    itemUnit: "item",
    subtotalFixedLabel: "Subtotal Produk",
    townNameLabel: "Nama Kota / Kode Invite Township *",
    townNamePlaceholder: "Contoh: Kota Pevita / #ABC123",
    waNumberLabel: "Nomor WhatsApp *",
    waNumberPlaceholder: "Contoh: 08968849xxxx",
    paymentMethodLabel: "Metode Pembayaran",
    qrisGuide: "Scan QRIS lalu kirim bukti bayar ke WA admin.",
    noteLabel: "Catatan Tambahan (Opsional)",
    notePlaceholder: "Contoh: minta diproses sore atau tambahan detail item...",
    errTownshipRequired:
      "Mohon isi Nama Kota atau Kode Invite Township kamu terlebih dahulu.",
    errWaRequired:
      "Mohon isi nomor WhatsApp yang aktif agar admin bisa memproses pesanan.",
    ordersEmptyTitle: "Belum ada invoice tersimpan",
    ordersEmptyDesc:
      "Invoice baru otomatis muncul di sini setelah kamu tekan Buat Invoice saat checkout.",
    ordersArchiveHint:
      "Arsip pesanan tersimpan di perangkat ini. Kamu bisa hapus kapan saja.",
    clearOrdersBtn: "Bersihkan",
    deleteInvoiceLabel: "Hapus invoice",
    sendToWaBtn: "Kirim ke WA",
    recordedTotalLabel: "Total Tercatat",
    confirmAdminWa: "Konfirmasi Admin WA",
    confirmShort: "Konfirmasi",
    estFixedLabel: "Estimasi produk tetap",
    readyCheckoutLabel: (n: number) => `${n} item siap checkout`,
    confirmWaPriceShort: "Konfirmasi harga di WA",
    proceedCheckoutBtn: (n: number) => `Lanjut Checkout (${n})`,
    createInvoiceBtn: "Buat Invoice & Kirim WA",
    statusWaiting: "Menunggu Konfirmasi Admin",
    veilHome: "Beranda Pevita",
    veilTownship: "Katalog Township",
    veilSewa: "Sewa & Script",
    veilCart: "Keranjang Belanja",
    veilOrders: "Riwayat Invoice",
    paymentMethods: {
      qris: {
        name: "QRIS (Semua E-Wallet & Bank)",
        note: "DANA, OVO, GoPay, ShopeePay, BCA, BRI, Mandiri",
      },
      ewallet: {
        name: "DANA / GoPay / OVO / ShopeePay",
        note: "Kirim bukti transfer via WhatsApp",
      },
      bank: {
        name: "Transfer Bank",
        note: "Konfirmasi cepat via WhatsApp admin",
      },
    },
  },
  en: {
    brandSubtitle: "store",
    refreshTitle: "Refresh page",
    themeToDark: "Switch to dark theme",
    themeToLight: "Switch to light theme",
    langToggleLabel: "Switch language to Indonesian",
    historyPill: "Orders",
    heroPhrases: [
      "Township · 2,567 Visual Assets",
      "Pevita Workspace App Rental",
      "Script GG All-in-One Suite",
      "Pay via QRIS · Fast WA Process",
    ],
    heroTitle: "App Rental &",
    heroHighlight: "Township Items.",
    heroDesc:
      "Pick custom item quantities or rent tools together in one clean cart.",
    howToOrderLabel: "How to Order · QRIS, E-Wallet & WA",
    howToOrderOpen: "Close",
    howToOrderClosed: "3 Steps",
    steps: [
      { no: "01", title: "Pick Items", desc: "Set qty 1-1,000 or choose pack" },
      { no: "02", title: "Review Cart", desc: "Check your list before checkout" },
      { no: "03", title: "Pay & WA", desc: "QRIS/Transfer · 5-15m delivery" },
    ],
    searchPlaceholder: "Search Township items, app rental, or script...",
    clearSearch: "Clear search",
    modeAll: "All",
    modeTownship: "Township",
    modeSewa: "Rental",
    directSearchResults: "Matching Assets",
    directSearchUnit: "items",
    sewaEyebrow: "( Fixed Price · Fast Activation )",
    sewaTitle: "App Rental &",
    sewaHighlight: "Script GG",
    sewaCountSuffix: "Plans",
    sewaEmpty: "No matching App Rental or Script GG plan found.",
    badgeSewaApp: "App Rental",
    badgeScriptGg: "Script GG",
    townshipEyebrow: "( Custom Qty · Price via Admin WA )",
    townshipTitle: "Township",
    townshipHighlight: "Services & Assets",
    townshipCountSuffix: "Categories",
    filterAll: "All",
    filterItem: "Items & Coupons",
    filterKota: "Town & Decor",
    filterProfil: "Profile & Stickers",
    filterJasa: "Services & Packs",
    townshipEmpty: "No matching category found",
    resetFilter: "Reset Filter",
    openGallery: "Open Gallery",
    chooseItem: "Pick Items",
    fotoSuffix: "Photos",
    itemSuffix: "Items",
    showAllCategories: (total: number, hidden: number) =>
      `Show All ${total} Categories (${hidden} more)`,
    collapseCategories: (n: number) => `Show top ${n} categories`,
    helpTitle: "Need help choosing items?",
    helpHours: "Admin online Daily, 08:00 - 23:00 WIB",
    footerPortal: "Main Portal",
    bottomCartItems: (count: number) => `${count} items in cart`,
    bottomCartCta: "View Cart",
    pullToRefresh: "Pull to refresh",
    releaseToRefresh: "Release to refresh",
    refreshing: "Refreshing...",
    backAllCatalog: "All Catalog",
    back: "Back",
    catCrumbGal: (count: string) => `( Catalog · ${count} Assets )`,
    catCrumbOpt: (count: number) => `( Catalog · ${count} Services )`,
    catSubWithGallery:
      "Browse image tabs for specific items, or Service Packs for full bundles. Price confirmed via WA.",
    catSubOptionsOnly:
      "Tap an item to set custom qty (1-1,000+) or use Select All. Price confirmed by admin via WA.",
    packageAllTab: (n: number) => `Service Packs / All (${n})`,
    searchAssetPlaceholder: "Search item name or code...",
    searchServicePlaceholder: "Search service options...",
    allSubLabel: "All",
    allMarkedGallery: (n: string) => `All ${n} items selected`,
    availableGallery: (n: string) => `${n} items available`,
    markAllDone: "Selected All · Clear",
    markAllBtn: (n: string) => `Select All (${n})`,
    markedFraction: (marked: number, total: number) =>
      `${marked} / ${total} selected`,
    assetNotFound: "No items found",
    assetNotFoundHint: 'Try another keyword or switch to the "All" tab.',
    loadMore: (rem: string) => `Load ${rem} more items`,
    qtySetTap: "Tap to set qty",
    qtySavedDetail: (qty: string) => `Qty: ${qty} · Open detail`,
    detailItemCrumb: (sub: string) => `( Item Detail · ${sub} )`,
    detailDescAsset: (code: string) =>
      `Asset code ${code}. Choose quantity and add to cart. Total price confirmed by admin on WA.`,
    detailDescOpt: (cat: string) =>
      `Service category: ${cat}. Choose quantity and add to cart. Price confirmed by admin on WA.`,
    qtyCustomTitle: "Custom Quantity (Qty)",
    quickSelectTitle: "Quick Select",
    saveUpdateCart: (qty: string) => `Update Cart (×${qty})`,
    addToCartBtn: (qty: string) => `+ Add to Cart (×${qty})`,
    savedBanner: (qty: string) => `Saved (×${qty})`,
    cartShort: "Cart",
    relatedAssetsTitle: "More Items in",
    relatedHighlight: "This Category",
    relatedOptionsTitle: "Other Options in",
    selectPackageLabel: "1. Choose Plan / Duration",
    subtotalLabel: "Subtotal",
    addCartPlus: "+ Add to Cart",
    requiredFieldError: (label: string) => `Please fill in "${label}" first.`,
    cartCrumb: "( Cart & Checkout )",
    ordersCrumb: "( Invoice History )",
    backToCart: "Back to Cart",
    continueShopping: "Keep Browsing",
    cartTab: (n: number) => `Cart (${n})`,
    invoiceTab: (n: number) => `Invoices (${n})`,
    emptyCartTitle: "Your cart is empty",
    emptyCartDesc:
      "Tap any Township category, Workspace Rental, or Script GG plan and pick the quantity you need.",
    viewCatalogBtn: "Browse Catalog",
    cartHint:
      "No invoice generated yet. Adjust items and quantities before proceeding to checkout.",
    clearCartBtn: "Clear Cart",
    accountPrefix: "Target:",
    priceAdminConfirm: "Price via admin WA",
    priceViaAdminWa: "Price via Admin WA",
    totalItemsLabel: "Selected Items",
    itemUnit: "items",
    subtotalFixedLabel: "Fixed Plan Subtotal",
    townNameLabel: "Town Name / Township Invite Code *",
    townNamePlaceholder: "Example: Pevita Town / #ABC123",
    waNumberLabel: "WhatsApp Number *",
    waNumberPlaceholder: "Example: 08968849xxxx",
    paymentMethodLabel: "Payment Method",
    qrisGuide: "Scan QRIS then send payment receipt via WhatsApp.",
    noteLabel: "Additional Note (Optional)",
    notePlaceholder: "Example: process this afternoon or custom instructions...",
    errTownshipRequired:
      "Please enter your Town Name or Township Invite Code first.",
    errWaRequired:
      "Please enter an active WhatsApp number so the admin can process your order.",
    ordersEmptyTitle: "No saved invoices yet",
    ordersEmptyDesc:
      "Invoices appear here automatically right after you submit checkout.",
    ordersArchiveHint:
      "Saved locally on this device. You can delete any invoice anytime.",
    clearOrdersBtn: "Clear All",
    deleteInvoiceLabel: "Delete invoice",
    sendToWaBtn: "Send to WA",
    recordedTotalLabel: "Recorded Total",
    confirmAdminWa: "Admin WA Quote",
    confirmShort: "Quote",
    estFixedLabel: "Fixed plan subtotal",
    readyCheckoutLabel: (n: number) => `${n} items ready to checkout`,
    confirmWaPriceShort: "Confirm price on WA",
    proceedCheckoutBtn: (n: number) => `Checkout (${n})`,
    createInvoiceBtn: "Create Invoice & Send WA",
    statusWaiting: "Awaiting Admin Confirmation",
    veilHome: "Pevita Home",
    veilTownship: "Township Catalog",
    veilSewa: "Rental & Scripts",
    veilCart: "Shopping Cart",
    veilOrders: "Invoice History",
    paymentMethods: {
      qris: {
        name: "QRIS (All E-Wallets & Banks)",
        note: "DANA, OVO, GoPay, ShopeePay, BCA, BRI, Mandiri",
      },
      ewallet: {
        name: "DANA / GoPay / OVO / ShopeePay",
        note: "Send transfer proof via WhatsApp",
      },
      bank: {
        name: "Bank Transfer",
        note: "Fast confirmation via WhatsApp admin",
      },
    },
  },
} as const;
