import { Heart, ReceiptText, Search, ShoppingCart } from "lucide-react";
import { STORE_CONFIG } from "../config/store";

interface NavbarProps {
  cartCount: number;
  wishlistCount: number;
  onlyWishlist: boolean;
  onGoHome: () => void;
  onFocusSearch: () => void;
  onToggleWishlistFilter: () => void;
  onOpenCart: () => void;
  onOpenOrders: () => void;
}

export function Navbar({
  cartCount,
  wishlistCount,
  onlyWishlist,
  onGoHome,
  onFocusSearch,
  onToggleWishlistFilter,
  onOpenCart,
  onOpenOrders,
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-[#E5E6DF] bg-[#F6F6F2]/95 backdrop-blur-sm">
      <div className="flex items-center justify-between gap-2 px-4 py-2.5">
        <button
          type="button"
          onClick={onGoHome}
          className="flex min-w-0 items-center gap-2.5 text-left active:opacity-80"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#2F4F24] text-sm font-bold text-white">
            P
          </span>
          <div className="min-w-0 leading-tight">
            <span className="block truncate text-sm font-extrabold tracking-tight text-[#1B2019]">
              {STORE_CONFIG.brandName}
            </span>
            <span className="block truncate text-[11px] font-medium text-[#62685F]">
              {STORE_CONFIG.domain}
            </span>
          </div>
        </button>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={onFocusSearch}
            aria-label="Cari produk"
            className="flex h-9 w-9 items-center justify-center rounded-full text-[#373D35] active:bg-[#EAECE4]"
          >
            <Search className="h-[18px] w-[18px]" />
          </button>

          <button
            type="button"
            onClick={onToggleWishlistFilter}
            aria-label="Favorit"
            className={`relative flex h-9 w-9 items-center justify-center rounded-full ${
              onlyWishlist ? "bg-[#E4EDE0] text-[#243F1B]" : "text-[#373D35] active:bg-[#EAECE4]"
            }`}
          >
            <Heart className={`h-[18px] w-[18px] ${onlyWishlist ? "fill-[#2F4F24]" : ""}`} />
            {wishlistCount > 0 && (
              <span className="tabular-nums absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#2F4F24] px-1 text-[9px] font-bold text-white">
                {wishlistCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenCart}
            aria-label="Keranjang"
            className="relative flex h-9 w-9 items-center justify-center rounded-full text-[#373D35] active:bg-[#EAECE4]"
          >
            <ShoppingCart className="h-[18px] w-[18px]" />
            {cartCount > 0 && (
              <span className="tabular-nums absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#2F4F24] px-1 text-[9px] font-bold text-white">
                {cartCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenOrders}
            aria-label="Riwayat pesanan"
            className="flex h-9 w-9 items-center justify-center rounded-full text-[#373D35] active:bg-[#EAECE4]"
          >
            <ReceiptText className="h-[18px] w-[18px]" />
          </button>
        </div>
      </div>
    </header>
  );
}
