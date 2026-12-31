import type {
  AssetGroupId,
  AssetItem,
  OrderDraftItem,
  SelectedAssetEntry,
} from "../types/store";

export type PricingMode = "qty" | "unit" | "tiered" | "quote";

/** Minimum fixed-price checkout total in IDR (non-quote orders) */
export const MIN_ORDER_IDR = 15000;

export interface ItemPricingSpec {
  mode: PricingMode;
  /** Base price in IDR: for mode="qty", price per `baseQty` units; for mode="unit", flat price */
  basePrice: number;
  baseQty: number;
  presets?: number[];
  tiers?: Array<{ qty: number; price: number; labelId: string; labelEn: string }>;
  bonusNoteId?: string;
  bonusNoteEn?: string;
}

const DEFAULT_QTY_PRESETS = [100, 500, 1000, 2500, 5000, 10000];
const CURRENCY_MILLION_PRESETS = [1000000, 2500000, 5000000, 10000000, 25000000, 50000000];
const BIG_TOKEN_PRESETS = [5000, 10000, 25000, 50000, 100000, 250000];
const MID_TOKEN_PRESETS = [1000, 5000, 10000, 25000, 50000, 100000];
const LAB_PRESETS = [100, 250, 500, 1000, 2500, 5000];
const BARN_ITEM_PRESETS = [250, 500, 1000, 2500, 5000, 10000];
const BARN_CAPACITY_TIERS: NonNullable<ItemPricingSpec["tiers"]> = [
  { qty: 5000, price: 25000, labelId: "Kapasitas +5.000", labelEn: "+5,000 Capacity" },
  { qty: 10000, price: 45000, labelId: "Kapasitas +10.000", labelEn: "+10,000 Capacity" },
  { qty: 20000, price: 65000, labelId: "Kapasitas +20.000", labelEn: "+20,000 Capacity" },
  { qty: 50000, price: 100000, labelId: "Kapasitas +50.000", labelEn: "+50,000 Capacity" },
  { qty: 100000, price: 150000, labelId: "Kapasitas +100.000", labelEn: "+100,000 Capacity" },
];

const BARN_CAPACITY_PACK_NOTE_ID =
  "Kapasitas 5K Rp 25rb · 10K Rp 45rb · 20K Rp 65rb · 50K Rp 100rb · 100K Rp 150rb";
const BARN_CAPACITY_PACK_NOTE_EN =
  "Tiers: 5K Rp 25k · 10K Rp 45k · 20K Rp 65k · 50K Rp 100k · 100K Rp 150k";

const EVENT_PACK_NOTE_ID = "Satuan Rp 15.000 / event · Paket All 9 Event Rp 55.000";
const EVENT_PACK_NOTE_EN = "Single Rp 15,000 / event · All 9 Events Bundle Rp 55,000";

const PERK_PACK_NOTE_ID =
  "Satuan Rp 5rb–15rb · Golden Rp 25rb · Paket All Rp 50.000";
const PERK_PACK_NOTE_EN =
  "Single Rp 5k–15k · Golden Rp 25k · All Bundle Rp 50,000";

const STAT_PACK_NOTE_ID =
  "Satuan Rp 10.000 / statistik · Paket All Rp 50.000";
const STAT_PACK_NOTE_EN =
  "Rp 10,000 / stat · All Stats Bundle Rp 50,000";

const DECOR_PACK_NOTE_ID =
  "Satuan Rp 500 / dekor · Paket Tandai Semua Rp 50.000";
const DECOR_PACK_NOTE_EN =
  "Rp 500 / decor · Select All Bundle Rp 50,000";

const BARN_PACK_NOTE_ID =
  "Satuan Rp 1.000 / 250 pcs · Paket All 315 (@250 pcs) Rp 30.000";
const BARN_PACK_NOTE_EN =
  "Rp 1,000 / 250 pcs · All 315 Bundle (@250 pcs) Rp 30,000";

const SKIN_PACK_NOTE_ID =
  "Satuan Rp 1.000 / skin · 1 Kategori Rp 25.000 · All 309 Skin Rp 50.000";
const SKIN_PACK_NOTE_EN =
  "Rp 1,000 / skin · 1 Category Rp 25,000 · All 309 Skins Rp 50,000";

const ACCOUNT_NEW_NOTE_ID = "Tersedia pilihan akun Rp 50rb / Rp 100rb / Rp 150rb";
const ACCOUNT_NEW_NOTE_EN = "Account tiers available: Rp 50k / Rp 100k / Rp 150k";

/** Lookup pricing rule for any Township service option */
export function getServiceOptionPricing(
  serviceId: string,
  optionLabel: string,
): ItemPricingSpec {
  switch (serviceId) {
    case "profil":
      return {
        mode: "unit",
        basePrice: 25000,
        baseQty: 1,
        bonusNoteId: "1 Kategori Rp 25.000 · Semua Kategori Rp 50.000",
        bonusNoteEn: "Rp 25,000 / Category · All 5 Categories Rp 50,000",
      };

    case "dompet": {
      const isCash = optionLabel.toLowerCase().includes("cash") || optionLabel.toLowerCase().includes("dollar");
      return {
        mode: "qty",
        basePrice: isCash ? 45000 : 15000,
        baseQty: 5000000,
        presets: CURRENCY_MILLION_PRESETS,
        bonusNoteId: isCash
          ? "Rp 45.000 per 5 Juta TCash · Mulai 1 Juta atau custom"
          : "Rp 15.000 per 5 Juta Coin · Mulai 1 Juta atau custom",
        bonusNoteEn: isCash
          ? "Rp 45,000 per 5M TCash · Starts at 1M or custom"
          : "Rp 15,000 per 5M Coins · Starts at 1M or custom",
      };
    }

    case "golden-pass":
      return { mode: "unit", basePrice: 25000, baseQty: 1 };

    case "kupon":
      return {
        mode: "qty",
        basePrice: 20000,
        baseQty: 1000,
        presets: [100, 250, 500, 1000, 2500, 5000],
        bonusNoteId: "Rp 20.000 per 1.000 Qty · Paket All Kupon 500 Qty Rp 50.000",
        bonusNoteEn: "Rp 20,000 per 1,000 Qty · All Coupons 500 Qty Rp 50,000",
      };

    case "laboratorium":
      return {
        mode: "qty",
        basePrice: 50000,
        baseQty: 500,
        presets: LAB_PRESETS,
        bonusNoteId: "Satuan Rp 15.000 / 500 Qty · All Kupon Lab Rp 50.000",
        bonusNoteEn: "Single type Rp 15,000 / 500 Qty · All Lab Boosters Rp 50,000",
      };

    case "perks-buff": {
      const price =
        optionLabel === "Speed Building" ||
        optionLabel === "Speed Harvest" ||
        optionLabel === "Speed Farms"
          ? 15000
          : 5000;
      return {
        mode: "unit",
        basePrice: price,
        baseQty: 1,
        bonusNoteId: PERK_PACK_NOTE_ID,
        bonusNoteEn: PERK_PACK_NOTE_EN,
      };
    }

    case "statistik":
      return {
        mode: "unit",
        basePrice: 10000,
        baseQty: 1,
        bonusNoteId: STAT_PACK_NOTE_ID,
        bonusNoteEn: STAT_PACK_NOTE_EN,
      };

    case "perluasan":
      return { mode: "unit", basePrice: 35000, baseQty: 1 };

    case "lumbung": {
      if (optionLabel === "Lumbung Permanen") {
        return {
          mode: "tiered",
          basePrice: 25000,
          baseQty: 5000,
          tiers: BARN_CAPACITY_TIERS,
          bonusNoteId: BARN_CAPACITY_PACK_NOTE_ID,
          bonusNoteEn: BARN_CAPACITY_PACK_NOTE_EN,
        };
      }
      if (optionLabel === "Lumbung Trial") {
        return { mode: "unit", basePrice: 15000, baseQty: 1 };
      }
      if (optionLabel === "Pakan Ternak") {
        return {
          mode: "unit",
          basePrice: 0,
          baseQty: 1,
          bonusNoteId: "Gratis bonus dari pemesanan Isi Lumbung",
          bonusNoteEn: "Free bonus included with Barn Inventory order",
        };
      }
      return {
        mode: "qty",
        basePrice: 1000,
        baseQty: 250,
        presets: BARN_ITEM_PRESETS,
        bonusNoteId: BARN_PACK_NOTE_ID,
        bonusNoteEn: BARN_PACK_NOTE_EN,
      };
    }

    case "konstruksi":
      return {
        mode: "qty",
        basePrice: 15000,
        baseQty: 1000,
        presets: DEFAULT_QTY_PRESETS,
      };

    case "pertambangan":
      return {
        mode: "qty",
        basePrice: optionLabel === "Emas Batangan" ? 20000 : 15000,
        baseQty: 1000,
        presets: DEFAULT_QTY_PRESETS,
      };

    case "token": {
      if (
        optionLabel === "Christmas Park Token" ||
        optionLabel === "Energi Biru"
      ) {
        return {
          mode: "qty",
          basePrice: 20000,
          baseQty: 50000,
          presets: BIG_TOKEN_PRESETS,
        };
      }
      if (
        optionLabel === "Star Card Token" ||
        optionLabel === "Star Card Token (Bintang Kartu)"
      ) {
        return {
          mode: "qty",
          basePrice: 15000,
          baseQty: 10000,
          presets: MID_TOKEN_PRESETS,
        };
      }
      if (optionLabel === "Event Flip" || optionLabel === "Berlian") {
        return {
          mode: "qty",
          basePrice: 15000,
          baseQty: 1000,
          presets: DEFAULT_QTY_PRESETS,
        };
      }
      return {
        mode: "qty",
        basePrice: 15000,
        baseQty: 5000,
        presets: MID_TOKEN_PRESETS,
      };
    }

    case "puzzle": {
      if (optionLabel === "Booster Luar" || optionLabel === "Booster Dalam") {
        return {
          mode: "qty",
          basePrice: 15000,
          baseQty: 1000,
          presets: DEFAULT_QTY_PRESETS,
        };
      }
      return { mode: "unit", basePrice: 15000, baseQty: 1 };
    }

    case "dekorasi-skin-stiker": {
      if (optionLabel === "All Stiker") {
        return { mode: "unit", basePrice: 30000, baseQty: 1 };
      }
      return {
        mode: "unit",
        basePrice: 50000,
        baseQty: 1,
        bonusNoteId: optionLabel === "All Dekorasi" ? DECOR_PACK_NOTE_ID : undefined,
        bonusNoteEn: optionLabel === "All Dekorasi" ? DECOR_PACK_NOTE_EN : undefined,
      };
    }

    case "speed":
      return { mode: "unit", basePrice: 25000, baseQty: 1 };

    case "uplevel":
      return { mode: "unit", basePrice: 65000, baseQty: 1 };

    case "coop-frame":
      return { mode: "unit", basePrice: 75000, baseQty: 1 };

    case "achievement-hall":
      return { mode: "unit", basePrice: 50000, baseQty: 1 };

    case "selesaikan-misi":
      return {
        mode: "unit",
        basePrice: 15000,
        baseQty: 1,
        bonusNoteId: EVENT_PACK_NOTE_ID,
        bonusNoteEn: EVENT_PACK_NOTE_EN,
      };

    case "spesial":
      return {
        mode: "unit",
        basePrice:
          optionLabel === "BFF Statue" ||
          optionLabel === "BFF Statue (Stage Base-Max)"
            ? 15000
            : 20000,
        baseQty: 1,
      };

    case "reset":
      return { mode: "unit", basePrice: 15000, baseQty: 1 };

    case "duplikat-gedung":
    case "delete-building":
      return { mode: "unit", basePrice: 20000, baseQty: 1 };

    case "akun": {
      if (optionLabel === "Unblock Akun") {
        return { mode: "unit", basePrice: 100000, baseQty: 1 };
      }
      if (optionLabel === "Clone Akun" || optionLabel === "Copy Layout Kota") {
        return { mode: "unit", basePrice: 75000, baseQty: 1 };
      }
      if (optionLabel === "Akun Baru") {
        return {
          mode: "unit",
          basePrice: 50000,
          baseQty: 1,
          bonusNoteId: ACCOUNT_NEW_NOTE_ID,
          bonusNoteEn: ACCOUNT_NEW_NOTE_EN,
        };
      }
      return { mode: "unit", basePrice: 15000, baseQty: 1 };
    }

    default:
      return { mode: "quote", basePrice: 0, baseQty: 1 };
  }
}

/** Lookup pricing rule for any Asset Gallery item */
export function getAssetPricing(
  group: AssetGroupId,
  item?: AssetItem,
): ItemPricingSpec {
  switch (group) {
    case "currency": {
      const isCash = (item?.c ?? "").toLowerCase().includes("cash") || (item?.n ?? "").toLowerCase().includes("cash");
      return {
        mode: "qty",
        basePrice: isCash ? 45000 : 15000,
        baseQty: 5000000,
        presets: CURRENCY_MILLION_PRESETS,
        bonusNoteId: isCash
          ? "Rp 45.000 per 5 Juta TCash · Mulai 1 Juta atau custom"
          : "Rp 15.000 per 5 Juta Coin · Mulai 1 Juta atau custom",
        bonusNoteEn: isCash
          ? "Rp 45,000 per 5M TCash · Starts at 1M or custom"
          : "Rp 15,000 per 5M Coins · Starts at 1M or custom",
      };
    }

    case "kupon_booster":
      if (item?.s === "Kupon") {
        return {
          mode: "qty",
          basePrice: 20000,
          baseQty: 1000,
          presets: [100, 250, 500, 1000, 2500, 5000],
        };
      }
      return {
        mode: "qty",
        basePrice: 15000,
        baseQty: 500,
        presets: LAB_PRESETS,
      };

    case "lab":
      return {
        mode: "qty",
        basePrice: 15000,
        baseQty: 500,
        presets: LAB_PRESETS,
        bonusNoteId: "Satuan Rp 15.000 / 500 Qty · Paket All 9 Lab Rp 50.000 / 500 Qty",
        bonusNoteEn: "Single Rp 15,000 / 500 Qty · All 9 Lab Bundle Rp 50,000 / 500 Qty",
      };

    case "barn":
      return {
        mode: "qty",
        basePrice: 1000,
        baseQty: 250,
        presets: BARN_ITEM_PRESETS,
        bonusNoteId: BARN_PACK_NOTE_ID,
        bonusNoteEn: BARN_PACK_NOTE_EN,
      };

    case "bahan_bangunan":
      return {
        mode: "qty",
        basePrice: 15000,
        baseQty: 1000,
        presets: DEFAULT_QTY_PRESETS,
      };

    case "tambang":
      return {
        mode: "qty",
        basePrice: item?.s === "Batangan" ? 20000 : 15000,
        baseQty: 1000,
        presets: DEFAULT_QTY_PRESETS,
      };

    case "puzzle_booster":
      return {
        mode: "qty",
        basePrice: 15000,
        baseQty: 1000,
        presets: DEFAULT_QTY_PRESETS,
      };

    case "token": {
      const code = item?.c ?? "";
      if (code.includes("christmas_park") || code.includes("expedition_energy")) {
        return {
          mode: "qty",
          basePrice: 20000,
          baseQty: 50000,
          presets: BIG_TOKEN_PRESETS,
        };
      }
      if (code.includes("star_card")) {
        return {
          mode: "qty",
          basePrice: 15000,
          baseQty: 10000,
          presets: MID_TOKEN_PRESETS,
        };
      }
      if (code.includes("flip_the_tiles")) {
        return {
          mode: "qty",
          basePrice: 15000,
          baseQty: 1000,
          presets: DEFAULT_QTY_PRESETS,
        };
      }
      return {
        mode: "qty",
        basePrice: 15000,
        baseQty: 5000,
        presets: MID_TOKEN_PRESETS,
      };
    }

    case "statistic":
      return {
        mode: "unit",
        basePrice: 10000,
        baseQty: 1,
        bonusNoteId: STAT_PACK_NOTE_ID,
        bonusNoteEn: STAT_PACK_NOTE_EN,
      };

    case "perks": {
      const code = (item?.c || item?.p || "").toLowerCase();
      if (
        code.includes("03_activated_golden_ticket") ||
        code.includes("golden_ticket")
      ) {
        return {
          mode: "unit",
          basePrice: 25000,
          baseQty: 1,
          bonusNoteId: PERK_PACK_NOTE_ID,
          bonusNoteEn: PERK_PACK_NOTE_EN,
        };
      }
      if (
        code.includes("01_fast_construction") ||
        code.includes("02_barn_space_bonus") ||
        code.includes("04_fast_crop_harvest") ||
        code.includes("05_fast_livestock_production") ||
        code.includes("fast_construction") ||
        code.includes("barn_space") ||
        code.includes("fast_crop") ||
        code.includes("fast_livestock")
      ) {
        return {
          mode: "unit",
          basePrice: 15000,
          baseQty: 1,
          bonusNoteId: PERK_PACK_NOTE_ID,
          bonusNoteEn: PERK_PACK_NOTE_EN,
        };
      }
      return {
        mode: "unit",
        basePrice: 5000,
        baseQty: 1,
        bonusNoteId: PERK_PACK_NOTE_ID,
        bonusNoteEn: PERK_PACK_NOTE_EN,
      };
    }

    case "profile": {
      const isAvatar = item?.s === "Avatar";
      if (isAvatar) {
        return {
          mode: "unit",
          basePrice: 3000,
          baseQty: 1,
          bonusNoteId: "Satuan Rp 3.000 · 1 Kategori Rp 25.000 · Semua Profil Rp 50.000",
          bonusNoteEn: "Rp 3,000 / avatar · 1 Category Rp 25,000 · All Profile Rp 50,000",
        };
      }
      return {
        mode: "unit",
        basePrice: 5000,
        baseQty: 1,
        bonusNoteId: "Satuan Rp 5.000 · 1 Kategori Rp 25.000 · Semua Profil Rp 50.000",
        bonusNoteEn: "Rp 5,000 / item · 1 Category Rp 25,000 · All Profile Rp 50,000",
      };
    }

    case "skin":
      return {
        mode: "unit",
        basePrice: 1000,
        baseQty: 1,
        bonusNoteId: SKIN_PACK_NOTE_ID,
        bonusNoteEn: SKIN_PACK_NOTE_EN,
      };

    case "stickers":
      return {
        mode: "unit",
        basePrice: 500,
        baseQty: 1,
        bonusNoteId: "Satuan Rp 500 / stiker · Paket All 104 Stiker Rp 30.000",
        bonusNoteEn: "Rp 500 / sticker · All 104 Stickers Bundle Rp 30,000",
      };

    case "decoration":
      return {
        mode: "unit",
        basePrice: 500,
        baseQty: 1,
        bonusNoteId: DECOR_PACK_NOTE_ID,
        bonusNoteEn: DECOR_PACK_NOTE_EN,
      };

    case "achievements":
      return {
        mode: "unit",
        basePrice: 5000,
        baseQty: 1,
        bonusNoteId: "Satuan Rp 5.000 / prestasi · Paket All 38 Rp 50.000",
        bonusNoteEn: "Rp 5,000 / achievement · All 38 Bundle Rp 50,000",
      };

    case "buildings":
      return { mode: "unit", basePrice: 20000, baseQty: 1 };

    case "market":
      return { mode: "unit", basePrice: 20000, baseQty: 1 };

    default:
      return { mode: "quote", basePrice: 0, baseQty: 1 };
  }
}

/** Calculate total IDR from spec & quantity (0 = Admin Quote or Free Bonus) */
export function computeSpecPrice(spec: ItemPricingSpec, qty: number): number {
  if (spec.mode === "quote") return 0;
  if (spec.mode === "unit") return spec.basePrice;
  if (spec.mode === "tiered" && spec.tiers?.length) {
    const exact = spec.tiers.find((t) => t.qty === qty);
    if (exact) return exact.price;
    const sorted = [...spec.tiers].sort((a, b) => a.qty - b.qty);
    for (const t of sorted) {
      if (qty <= t.qty) return Math.round((qty / t.qty) * t.price);
    }
    const last = sorted[sorted.length - 1];
    return Math.round((qty / last.qty) * last.price);
  }
  const safeQty = Math.max(1, qty);
  return Math.round((safeQty / Math.max(1, spec.baseQty)) * spec.basePrice);
}

/** Pack-all bundle prices when customer selects all items in a gallery */
export function getGalleryPackAllPrice(
  group: AssetGroupId,
  sub = "Semua",
): number {
  switch (group) {
    case "decoration":
      return 50000;
    case "barn":
      return 30000;
    case "skin":
      return sub && sub !== "Semua" ? 25000 : 50000;
    case "stickers":
      return 30000;
    case "profile":
      return sub && sub !== "Semua" ? 25000 : 50000;
    case "perks":
      return 50000;
    case "statistic":
      return 50000;
    case "achievements":
      return 50000;
    case "lab":
      return 50000;
    case "kupon_booster":
      return 50000;
    default:
      return 0;
  }
}

/** Helper to parse ts-<serviceId>-<optionLabel> IDs back into serviceId + optionLabel */
export function parseServiceDraftId(id: string): {
  serviceId: string;
  optionLabel: string;
} | null {
  if (!id.startsWith("ts-")) return null;
  const knownIds = [
    "golden-pass",
    "perks-buff",
    "dekorasi-skin-stiker",
    "coop-frame",
    "achievement-hall",
    "selesaikan-misi",
    "duplikat-gedung",
    "delete-building",
    "profil",
    "dompet",
    "kupon",
    "laboratorium",
    "statistik",
    "perluasan",
    "lumbung",
    "konstruksi",
    "pertambangan",
    "token",
    "puzzle",
    "speed",
    "uplevel",
    "spesial",
    "reset",
    "akun",
  ];
  for (const sid of knownIds) {
    const prefix = `ts-${sid}-`;
    if (id.startsWith(prefix)) {
      return { serviceId: sid, optionLabel: id.slice(prefix.length) };
    }
  }
  return null;
}

export function formatShortRate(
  spec: ItemPricingSpec,
  lang: "id" | "en",
): string {
  if (spec.mode === "quote") {
    return lang === "en" ? "Admin Quote" : "Tanya Admin";
  }
  if (spec.basePrice <= 0) {
    return lang === "en" ? "Free Bonus" : "Bonus Gratis";
  }
  const rp = new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(spec.basePrice);
  if (spec.mode === "unit") {
    return rp;
  }
  if (spec.mode === "tiered") {
    return `${lang === "en" ? "From" : "Mulai"} ${rp}`;
  }
  if (spec.baseQty === 250 && spec.basePrice === 1000) {
    return "Rp 1.000 / 250 pcs";
  }
  // Barn / bulk 50k/500 = Rp 100 / pcs cleanly displayed per unit
  if (spec.baseQty === 500 && spec.basePrice === 50000) {
    return lang === "en" ? "Rp 100 / pcs" : "Rp 100 / biji";
  }
  if (spec.baseQty >= 1000000) {
    const m = spec.baseQty / 1000000;
    return `${rp} / ${m}${lang === "en" ? "M" : " Jt"}`;
  }
  return `${rp} / ${spec.baseQty.toLocaleString("id-ID")}`;
}

export interface BundleAdjustment {
  id: string;
  labelId: string;
  labelEn: string;
  cappedPrice: number;
  discount: number;
}

const SERVICE_ALL_BUNDLE_CAPS: Array<{
  serviceId: string;
  capPrice: number;
  labelId: string;
  labelEn: string;
}> = [
  {
    serviceId: "selesaikan-misi",
    capPrice: 55000,
    labelId: "Paket Semua Event Misi · Rp 55rb",
    labelEn: "All Events Bundle · Rp 55k",
  },
];

const PROFILE_OPTION_TO_SUB: Record<string, string> = {
  "All Namestyle": "Namestyle",
  "All Frame": "Frame",
  "All Avatar": "Avatar",
  "All Badge": "Badge",
  "All Title": "Tittle",
};

/** Returns bundle hint text for Service Packs / All header in CategoryDetailView */
export function getServicePackHint(
  serviceId: string,
  lang: "id" | "en",
): string | null {
  if (serviceId === "profil") {
    return lang === "en"
      ? "Rp 25,000 / Category · All = Rp 50,000"
      : "1 Kategori Rp 25.000 · Semua Rp 50.000";
  }
  if (serviceId === "dekorasi-skin-stiker") {
    return lang === "en"
      ? "All Decor/Skin Rp 50k · All Stickers Rp 30k"
      : "All Dekor/Skin Rp 50rb · All Stiker Rp 30rb";
  }
  if (serviceId === "perks-buff") {
    return lang === "en"
      ? "Single Rp 5k / Rp 15k · All 7 = Rp 50,000"
      : "Satuan Rp 5rb / Rp 15rb · Semua Rp 50.000";
  }
  if (serviceId === "statistik") {
    return lang === "en"
      ? "Rp 10,000 each · All 9 = Rp 50,000"
      : "Satuan Rp 10.000 · Semua Rp 50.000";
  }
  if (serviceId === "lumbung") {
    return lang === "en"
      ? "Barn All 315 (@250 pcs) = Rp 30,000"
      : "Paket All 315 (@250 pcs) = Rp 30.000";
  }
  if (serviceId === "selesaikan-misi") {
    return lang === "en"
      ? "Rp 15,000 each · All 9 = Rp 55,000"
      : "Satuan Rp 15.000 · Semua Rp 55.000";
  }
  return null;
}

/** Auto-caps multi-category & individual item bundles (Profile, Skin, Decor, Stickers) cleanly */
export function computeCartBundleAdjustments(
  draftItems: OrderDraftItem[],
  selectedAssets: SelectedAssetEntry[],
): BundleAdjustment[] {
  const adjustments: BundleAdjustment[] = [];

  for (const rule of SERVICE_ALL_BUNDLE_CAPS) {
    let rawSum = 0;
    for (const item of draftItems) {
      const parsed = parseServiceDraftId(item.id);
      if (parsed?.serviceId === rule.serviceId) {
        const spec = getServiceOptionPricing(parsed.serviceId, parsed.optionLabel);
        rawSum += computeSpecPrice(spec, item.quantity);
      }
    }
    if (rawSum > rule.capPrice) {
      adjustments.push({
        id: `bundle-${rule.serviceId}`,
        labelId: rule.labelId,
        labelEn: rule.labelEn,
        cappedPrice: rule.capPrice,
        discount: rawSum - rule.capPrice,
      });
    }
  }

  // 1. Profile bundle cap: Rp 25k max per sub-category, Rp 50k max across all Profile categories
  const profileBySub: Record<string, number> = {};
  let profileRaw = 0;
  for (const item of draftItems) {
    const parsed = parseServiceDraftId(item.id);
    if (parsed?.serviceId === "profil") {
      const spec = getServiceOptionPricing("profil", parsed.optionLabel);
      const price = computeSpecPrice(spec, item.quantity);
      const sub = PROFILE_OPTION_TO_SUB[parsed.optionLabel] ?? parsed.optionLabel;
      profileBySub[sub] = (profileBySub[sub] ?? 0) + price;
      profileRaw += price;
    }
  }
  for (const entry of selectedAssets) {
    if (entry.group !== "profile") continue;
    const sub = entry.packId
      ? (entry.packId.split(":")[2] ?? entry.item.s ?? "Semua")
      : (entry.item.s || "Semua");
    const price = entry.packId
      ? getGalleryPackAllPrice("profile", sub)
      : computeSpecPrice(getAssetPricing("profile", entry.item), entry.quantity);
    profileBySub[sub] = (profileBySub[sub] ?? 0) + price;
    profileRaw += price;
  }
  if (profileRaw > 0) {
    const cappedSubsSum = Object.entries(profileBySub).reduce(
      (sum, [sub, val]) => sum + Math.min(sub === "Semua" ? 50000 : 25000, val),
      0,
    );
    const profileFinal = Math.min(50000, cappedSubsSum);
    if (profileRaw > profileFinal) {
      adjustments.push({
        id: "bundle-profil",
        labelId:
          profileFinal <= 25000
            ? "Paket 1 Kategori Profil · Rp 25rb"
            : "Paket Semua Profil · Rp 50rb",
        labelEn:
          profileFinal <= 25000
            ? "1 Profile Category Cap · Rp 25k"
            : "All Profile Bundle · Rp 50k",
        cappedPrice: profileFinal,
        discount: profileRaw - profileFinal,
      });
    }
  }

  // 2. Skin bundle cap: Rp 25k max per sub-category, Rp 50k max all Skins
  const skinBySub: Record<string, number> = {};
  let skinRaw = 0;
  let hasFullSkin = false;
  for (const item of draftItems) {
    const parsed = parseServiceDraftId(item.id);
    if (
      parsed?.serviceId === "dekorasi-skin-stiker" &&
      parsed.optionLabel === "All Skin"
    ) {
      const price = computeSpecPrice(
        getServiceOptionPricing("dekorasi-skin-stiker", "All Skin"),
        item.quantity,
      );
      skinRaw += price;
      hasFullSkin = true;
    }
  }
  for (const entry of selectedAssets) {
    if (entry.group !== "skin") continue;
    const sub = entry.packId
      ? (entry.packId.split(":")[2] ?? entry.item.s ?? "Semua")
      : (entry.item.s || "Semua");
    const price = entry.packId
      ? getGalleryPackAllPrice("skin", sub)
      : computeSpecPrice(getAssetPricing("skin", entry.item), entry.quantity);
    if (sub === "Semua") hasFullSkin = true;
    skinBySub[sub] = (skinBySub[sub] ?? 0) + price;
    skinRaw += price;
  }
  if (skinRaw > 0) {
    const skinSubsSum = Object.entries(skinBySub).reduce(
      (sum, [sub, val]) => sum + Math.min(sub === "Semua" ? 50000 : 25000, val),
      0,
    );
    const skinFinal = hasFullSkin ? 50000 : Math.min(50000, skinSubsSum);
    if (skinRaw > skinFinal) {
      adjustments.push({
        id: "bundle-skin",
        labelId:
          skinFinal <= 25000
            ? "Paket 1 Kategori Skin · Rp 25rb"
            : "Paket Semua Skin · Rp 50rb",
        labelEn:
          skinFinal <= 25000
            ? "1 Skin Category Cap · Rp 25k"
            : "All Skins Bundle · Rp 50k",
        cappedPrice: skinFinal,
        discount: skinRaw - skinFinal,
      });
    }
  }

  // 3. Decoration bundle cap: Rp 50k max across individual & All Dekorasi
  let decorRaw = 0;
  for (const item of draftItems) {
    const parsed = parseServiceDraftId(item.id);
    if (
      parsed?.serviceId === "dekorasi-skin-stiker" &&
      parsed.optionLabel === "All Dekorasi"
    ) {
      decorRaw += computeSpecPrice(
        getServiceOptionPricing("dekorasi-skin-stiker", "All Dekorasi"),
        item.quantity,
      );
    }
  }
  for (const entry of selectedAssets) {
    if (entry.group !== "decoration") continue;
    const sub = entry.packId
      ? (entry.packId.split(":")[2] ?? entry.item.s ?? "Semua")
      : "Semua";
    decorRaw += entry.packId
      ? getGalleryPackAllPrice("decoration", sub)
      : computeSpecPrice(getAssetPricing("decoration", entry.item), entry.quantity);
  }
  const decorFinal = Math.min(50000, decorRaw);
  if (decorRaw > decorFinal) {
    adjustments.push({
      id: "bundle-decoration",
      labelId: "Paket Semua Dekorasi · Rp 50rb",
      labelEn: "All Decor Bundle · Rp 50k",
      cappedPrice: decorFinal,
      discount: decorRaw - decorFinal,
    });
  }

  // 4. Stickers bundle cap: Rp 30k max across individual & All Stiker
  let stickerRaw = 0;
  for (const item of draftItems) {
    const parsed = parseServiceDraftId(item.id);
    if (
      parsed?.serviceId === "dekorasi-skin-stiker" &&
      parsed.optionLabel === "All Stiker"
    ) {
      stickerRaw += computeSpecPrice(
        getServiceOptionPricing("dekorasi-skin-stiker", "All Stiker"),
        item.quantity,
      );
    }
  }
  for (const entry of selectedAssets) {
    if (entry.group !== "stickers") continue;
    const sub = entry.packId
      ? (entry.packId.split(":")[2] ?? entry.item.s ?? "Semua")
      : "Semua";
    stickerRaw += entry.packId
      ? getGalleryPackAllPrice("stickers", sub)
      : computeSpecPrice(getAssetPricing("stickers", entry.item), entry.quantity);
  }
  const stickerFinal = Math.min(30000, stickerRaw);
  if (stickerRaw > stickerFinal) {
    adjustments.push({
      id: "bundle-stickers",
      labelId: "Paket Semua Stiker · Rp 30rb",
      labelEn: "All Stickers Bundle · Rp 30k",
      cappedPrice: stickerFinal,
      discount: stickerRaw - stickerFinal,
    });
  }

  // 5. Perks & Buff bundle cap: Rp 50k max across individual & service options
  let perksRaw = 0;
  for (const item of draftItems) {
    const parsed = parseServiceDraftId(item.id);
    if (parsed?.serviceId === "perks-buff") {
      const spec = getServiceOptionPricing("perks-buff", parsed.optionLabel);
      perksRaw += computeSpecPrice(spec, item.quantity);
    }
  }
  for (const entry of selectedAssets) {
    if (entry.group !== "perks") continue;
    const sub = entry.packId
      ? (entry.packId.split(":")[2] ?? entry.item.s ?? "Semua")
      : "Semua";
    perksRaw += entry.packId
      ? getGalleryPackAllPrice("perks", sub)
      : computeSpecPrice(getAssetPricing("perks", entry.item), entry.quantity);
  }
  const perksFinal = Math.min(50000, perksRaw);
  if (perksRaw > perksFinal) {
    adjustments.push({
      id: "bundle-perks",
      labelId: "Paket Semua Perks & Buff · Rp 50rb",
      labelEn: "All Perks & Buff Bundle · Rp 50k",
      cappedPrice: perksFinal,
      discount: perksRaw - perksFinal,
    });
  }

  // 6. Statistics bundle cap: Rp 50k max across all 9 stat edits
  let statRaw = 0;
  for (const item of draftItems) {
    const parsed = parseServiceDraftId(item.id);
    if (parsed?.serviceId === "statistik") {
      const spec = getServiceOptionPricing("statistik", parsed.optionLabel);
      statRaw += computeSpecPrice(spec, item.quantity);
    }
  }
  for (const entry of selectedAssets) {
    if (entry.group !== "statistic") continue;
    const sub = entry.packId
      ? (entry.packId.split(":")[2] ?? entry.item.s ?? "Semua")
      : "Semua";
    statRaw += entry.packId
      ? getGalleryPackAllPrice("statistic", sub)
      : computeSpecPrice(getAssetPricing("statistic", entry.item), entry.quantity);
  }
  const statFinal = Math.min(50000, statRaw);
  if (statRaw > statFinal) {
    adjustments.push({
      id: "bundle-statistic",
      labelId: "Paket Semua Statistik · Rp 50rb",
      labelEn: "All Profile Stats Bundle · Rp 50k",
      cappedPrice: statFinal,
      discount: statRaw - statFinal,
    });
  }

  // 7. Barn inventory bundle cap: Rp 30k max across multi-item Barn selections (@ <=250 pcs)
  let barnRaw = 0;
  let barnCount = 0;
  let hasExplicitBarnPack = false;
  for (const entry of selectedAssets) {
    if (entry.group !== "barn") continue;
    barnCount += 1;
    if (entry.packId) hasExplicitBarnPack = true;
    const sub = entry.packId
      ? (entry.packId.split(":")[2] ?? entry.item.s ?? "Semua")
      : "Semua";
    barnRaw += entry.packId
      ? getGalleryPackAllPrice("barn", sub)
      : computeSpecPrice(getAssetPricing("barn", entry.item), entry.quantity);
  }
  const barnFinal = Math.min(30000, barnRaw);
  if (barnRaw > barnFinal && (barnCount >= 2 || hasExplicitBarnPack)) {
    adjustments.push({
      id: "bundle-barn",
      labelId: "Paket All 315 Isi Lumbung (@250 pcs) · Rp 30rb",
      labelEn: "All 315 Barn Bundle (@250 pcs) · Rp 30k",
      cappedPrice: barnFinal,
      discount: barnRaw - barnFinal,
    });
  }

  // 8. City achievements bundle cap: Rp 50k max across individual & Unlock Semua Prestasi
  let achRaw = 0;
  for (const item of draftItems) {
    const parsed = parseServiceDraftId(item.id);
    if (
      parsed?.serviceId === "achievement-hall" &&
      parsed.optionLabel === "Unlock Semua Prestasi"
    ) {
      achRaw += computeSpecPrice(
        getServiceOptionPricing("achievement-hall", "Unlock Semua Prestasi"),
        item.quantity,
      );
    }
  }
  for (const entry of selectedAssets) {
    if (entry.group !== "achievements") continue;
    const sub = entry.packId
      ? (entry.packId.split(":")[2] ?? entry.item.s ?? "Semua")
      : "Semua";
    achRaw += entry.packId
      ? getGalleryPackAllPrice("achievements", sub)
      : computeSpecPrice(getAssetPricing("achievements", entry.item), entry.quantity);
  }
  const achFinal = Math.min(50000, achRaw);
  if (achRaw > achFinal) {
    adjustments.push({
      id: "bundle-achievements",
      labelId: "Paket Semua Prestasi Kota · Rp 50rb",
      labelEn: "All City Achievements Bundle · Rp 50k",
      cappedPrice: achFinal,
      discount: achRaw - achFinal,
    });
  }

  return adjustments;
}
