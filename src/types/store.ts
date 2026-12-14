export type CategoryId =
  | "all"
  | "workspace"
  | "script"
  | "token-coin"
  | "skin"
  | "voucher";

export type QuickFilterId = "none" | "new" | "bestseller" | "sale";

export interface ProductVariant {
  id: string;
  label: string;
  price: number;
  originalPrice?: number;
}

export interface Product {
  id: string;
  name: string;
  category: Exclude<CategoryId, "all">;
  badge?: string;
  image: string;
  rating: number;
  soldCount: number;
  price: number;
  originalPrice?: number;
  shortDesc: string;
  targetLabel: string;
  targetPlaceholder: string;
  secondaryLabel?: string;
  secondaryPlaceholder?: string;
  variants: ProductVariant[];
  isNew?: boolean;
  isBestSeller?: boolean;
  onSale?: boolean;
  deliveryType: string;
}

export interface CartItem {
  key: string;
  product: Product;
  variant: ProductVariant;
  quantity: number;
  targetPrimary: string;
  targetSecondary: string;
}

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
  paymentMethodName: string;
  buyerContact: string;
  note?: string;
  status: "Menunggu Pembayaran" | "Diproses" | "Selesai";
}
