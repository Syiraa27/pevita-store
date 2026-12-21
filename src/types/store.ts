export type MainTab = "township" | "workspace" | "script";

export type PastelTone = "rose" | "mint" | "butter" | "lavender";

export type AssetGroupId =
  | "currency"
  | "market"
  | "statistic"
  | "perks"
  | "lab"
  | "token"
  | "kupon_booster"
  | "bahan_bangunan"
  | "tambang"
  | "puzzle_booster"
  | "decoration"
  | "profile"
  | "barn"
  | "skin"
  | "buildings"
  | "stickers"
  | "achievements";

export interface AssetItem {
  /** Public URL path */
  p: string;
  /** Human-friendly name */
  n: string;
  /** File code / stem */
  c: string;
  /** Sub-folder */
  s: string;
}

export interface AssetGroupData {
  subs: string[];
  items: AssetItem[];
}

export type TownshipAssetMap = Record<AssetGroupId, AssetGroupData>;

export interface GalleryLink {
  label: string;
  group: AssetGroupId;
  sub?: string;
}

export interface TownshipServiceCategory {
  id: string;
  title: string;
  tone: PastelTone;
  thumb: string;
  items: string[];
  itemThumbs?: Record<string, string>;
  galleries?: GalleryLink[];
}

export interface ProductVariant {
  id: string;
  label: string;
  price: number;
  originalPrice?: number;
}

export interface ProductScreenshot {
  src: string;
  label: string;
  caption: string;
}

export interface DigitalProduct {
  id: string;
  name: string;
  category: "workspace" | "script";
  badge?: string;
  image: string;
  price: number;
  originalPrice?: number;
  shortDesc: string;
  highlights?: string[];
  gallery?: ProductScreenshot[];
  targetLabel: string;
  targetPlaceholder: string;
  secondaryLabel?: string;
  secondaryPlaceholder?: string;
  variants: ProductVariant[];
  deliveryType: string;
}

export interface SelectedAssetEntry {
  group: AssetGroupId;
  item: AssetItem;
  quantity: number;
  modeLabel?: string;
  packId?: string;
}

export interface OrderDraftItem {
  id: string;
  title: string;
  subtitle: string;
  image?: string;
  price?: number;
  quantity: number;
  targetInfo?: string;
}

export type OrderStatus =
  | "PENDING"
  | "PAID"
  | "PROCESSED"
  | "EXPIRED"
  | "QUOTE"
  | "Menunggu Konfirmasi Admin"
  | "Diproses"
  | "Selesai";

export interface OrderRecord {
  orderId: string;
  createdAt: string;
  items: Array<{
    productName: string;
    variantLabel: string;
    quantity: number;
    subtotal: number;
    targetPrimary: string;
    targetSecondary?: string;
  }>;
  totalAmount: number;
  baseAmount?: number;
  uniqueCode?: number;
  payAmount?: number;
  qrisPayload?: string | null;
  paymentMethod?: string;
  paymentMethodName: string;
  buyerContact: string;
  townshipTarget?: string;
  note?: string;
  voucherCode?: string;
  voucherDiscount?: number;
  reviewed?: boolean;
  payerSender?: string | null;
  paidAt?: string | null;
  expiresAt?: string;
  status: OrderStatus;
}

export interface ReviewItem {
  id: number;
  order_id: string;
  display_name: string;
  item_summary: string;
  stars: number;
  comment: string;
  created_at: string;
}
