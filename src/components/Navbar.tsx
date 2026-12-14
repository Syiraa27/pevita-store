import { Heart, ReceiptText, Search, ShoppingCart, Menu, X } from "lucide-react";
import { useState } from "react";
import { STORE_CONFIG } from "../config/store";
import type { CategoryId } from "../types/store";

interface NavbarProps {
  activeNav: string;
  cartCount: number;
  wishlistCount: number;
  onlyWishlist: boolean;
  onSelectNav: (nav: string, category?: CategoryId) => void;
  onFocusSearch: () => void;
  onToggleWishlistFilter: () => void;
  onOpenCart: () => void;
  onOpenOrders: () => void;
}

const NAV_ITEMS: Array<{ id: string; label: string; category?: CategoryId }> = [
  { id: "home", label: "Beranda" },
  { id: "shop", label: "Katalog", category: "all" },
  { id: "workspace", label: "Sewa App", category: "workspace" },
  { id: "script", label: "Script GG", category: "script" },
  { id: "promo", label: "Promo" },
  { id: "orders", label: "Cek Order" },
];

export function Navbar({
  activeNav,
  cartCount,
  wishlistCount,
  onlyWishlist,
  onSelectNav,
  onFocusSearch,
  onToggleWishlistFilter,
  onOpenCart,
  onOpenOrders,
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-[#E5E6DF] bg-[#F6F6F2]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <button
          type="button"
          onClick={() => onSelectNav("home")}
          className="flex items-center gap-2.5 text-left transition-opacity hover:opacity-85"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#2F4F24] text-white font-bold text-base tracking-tight">
            P
          </span>
          <div className="leading-tight">
            <span className="block text-base font-bold tracking-tight text-[#1B2019]">
              {STORE_CONFIG.brandName}
            </span>
            <span className="block text-[11px] font-medium text-[#62685F]">
              {STORE_CONFIG.domain}
            </span>
          </div>
        </button>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Navigasi utama">
          {NAV_ITEMS.map((item) => {
            const isActive = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.id === "orders") {
                    onOpenOrders();
                    return;
                  }
                  onSelectNav(item.id, item.category);
                }}
                className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-[#E4EDE0] text-[#243F1B] font-semibold"
                    : "text-[#4E544C] hover:bg-[#EAECE4] hover:text-[#1B2019]"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onFocusSearch}
            aria-label="Cari produk"
            className="flex h-10 w-10 items-center justify-center rounded-full text-[#373D35] transition-colors hover:bg-[#EAECE4] active:scale-[0.97]"
          >
            <Search className="h-[18px] w-[18px]" />
          </button>

          <button
            type="button"
            onClick={onToggleWishlistFilter}
            aria-label="Produk tersimpan"
            title="Filter produk favorit"
            className={`relative flex h-10 w-10 items-center justify-center rounded-full transition-colors active:scale-[0.97] ${
              onlyWishlist
                ? "bg-[#E4EDE0] text-[#243F1B]"
                : "text-[#373D35] hover:bg-[#EAECE4]"
            }`}
          >
            <Heart className={`h-[18px] w-[18px] ${onlyWishlist ? "fill-[#2F4F24]" : ""}`} />
            {wishlistCount > 0 && (
              <span className="tabular-nums absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#2F4F24] px-1 text-[10px] font-bold text-white">
                {wishlistCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenCart}
            aria-label="Buka keranjang"
            className="relative flex h-10 w-10 items-center justify-center rounded-full text-[#373D35] transition-colors hover:bg-[#EAECE4] active:scale-[0.97]"
          >
            <ShoppingCart className="h-[18px] w-[18px]" />
            {cartCount > 0 && (
              <span className="tabular-nums absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#2F4F24] px-1 text-[10px] font-bold text-white">
                {cartCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenOrders}
            aria-label="Riwayat & cek pesanan"
            title="Cek status pesanan"
            className="flex h-10 w-10 items-center justify-center rounded-full text-[#373D35] transition-colors hover:bg-[#EAECE4] active:scale-[0.97]"
          >
            <ReceiptText className="h-[18px] w-[18px]" />
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Toggle menu"
            className="flex h-10 w-10 items-center justify-center rounded-full text-[#373D35] transition-colors hover:bg-[#EAECE4] md:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="border-t border-[#E5E6DF] bg-[#F6F6F2] px-4 py-3 md:hidden">
          <div className="flex flex-wrap gap-2">
            {NAV_ITEMS.map((item) => {
              const isActive = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    if (item.id === "orders") {
                      onOpenOrders();
                      return;
                    }
                    onSelectNav(item.id, item.category);
                  }}
                  className={`rounded-full px-3.5 py-2 text-xs font-medium ${
                    isActive
                      ? "bg-[#E4EDE0] text-[#243F1B] font-semibold"
                      : "bg-white text-[#4E544C] border border-[#E5E6DF]"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </header>
  );
}
