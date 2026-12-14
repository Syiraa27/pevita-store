import {
  ChevronLeft,
  ChevronRight,
  Code2,
  Coins,
  Flame,
  Home,
  LayoutGrid,
  MonitorSmartphone,
  Percent,
  ReceiptText,
  Search,
  Send,
  ShoppingBag,
  Sparkles,
  Tag,
  Ticket,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { CartAndOrdersDrawer } from "./components/CartAndOrdersDrawer";
import { Footer } from "./components/Footer";
import { HeroBanner } from "./components/HeroBanner";
import { Navbar } from "./components/Navbar";
import { ProductCard } from "./components/ProductCard";
import { ProductCheckoutModal } from "./components/ProductCheckoutModal";
import { STORE_CONFIG } from "./config/store";
import { CATEGORIES, PRODUCTS } from "./data/products";
import type {
  CartItem,
  CategoryId,
  OrderRecord,
  Product,
  ProductVariant,
  QuickFilterId,
} from "./types/store";

const CART_STORAGE_KEY = "pevita_store_cart_v1";
const WISHLIST_STORAGE_KEY = "pevita_store_wishlist_v1";
const ORDERS_STORAGE_KEY = "pevita_store_orders_v1";
const PAGE_SIZE = 6;

function getCategoryIcon(id: CategoryId) {
  switch (id) {
    case "all":
      return LayoutGrid;
    case "workspace":
      return MonitorSmartphone;
    case "script":
      return Code2;
    case "token-coin":
      return Coins;
    case "skin":
      return Sparkles;
    case "voucher":
      return Ticket;
  }
}

export function App() {
  const [selectedCategory, setSelectedCategory] = useState<CategoryId>("all");
  const [quickFilter, setQuickFilter] = useState<QuickFilterId>("none");
  const [onlyWishlist, setOnlyWishlist] = useState<boolean>(false);
  const [searchInput, setSearchInput] = useState<string>("");
  const [appliedSearch, setAppliedSearch] = useState<string>("");
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [activeBottomTab, setActiveBottomTab] = useState<"home" | "catalog">("home");

  const [modalProduct, setModalProduct] = useState<Product | null>(null);
  const [modalMode, setModalMode] = useState<"buy" | "cart">("buy");
  const [drawerMode, setDrawerMode] = useState<"cart" | "orders" | null>(null);

  const [subscriberContact, setSubscriberContact] = useState<string>("");
  const [subscribeNotice, setSubscribeNotice] = useState<string>("");

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as CartItem[]) : [];
    } catch {
      return [];
    }
  });

  const [wishlist, setWishlist] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(WISHLIST_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [orders, setOrders] = useState<OrderRecord[]>(() => {
    try {
      const raw = localStorage.getItem(ORDERS_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as OrderRecord[]) : [];
    } catch {
      return [];
    }
  });

  const catalogRef = useRef<HTMLElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlist));
    } catch {
      // ignore storage errors
    }
  }, [wishlist]);

  useEffect(() => {
    try {
      localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
    } catch {
      // ignore storage errors
    }
  }, [orders]);

  const categoryCounts = useMemo(() => {
    const counts: Record<CategoryId, number> = {
      all: PRODUCTS.length,
      workspace: 0,
      script: 0,
      "token-coin": 0,
      skin: 0,
      voucher: 0,
    };
    for (const p of PRODUCTS) {
      counts[p.category] += 1;
    }
    return counts;
  }, []);

  const filteredProducts = useMemo(() => {
    const q = appliedSearch.trim().toLowerCase();
    return PRODUCTS.filter((product) => {
      if (selectedCategory !== "all" && product.category !== selectedCategory) return false;
      if (quickFilter === "new" && !product.isNew) return false;
      if (quickFilter === "bestseller" && !product.isBestSeller) return false;
      if (quickFilter === "sale" && !product.onSale) return false;
      if (onlyWishlist && !wishlist.includes(product.id)) return false;
      if (q) {
        const hay = `${product.name} ${product.shortDesc} ${product.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [selectedCategory, quickFilter, onlyWishlist, wishlist, appliedSearch]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedProducts = filteredProducts.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );

  const popularProducts = useMemo(
    () => PRODUCTS.filter((p) => p.isBestSeller).slice(0, 4),
    [],
  );

  const scrollToCatalog = () => {
    setActiveBottomTab("catalog");
    catalogRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleGoHome = () => {
    setActiveBottomTab("home");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleFocusSearch = () => {
    scrollToCatalog();
    setTimeout(() => {
      searchInputRef.current?.focus();
    }, 250);
  };

  const handleToggleWishlist = (productId: string) => {
    setWishlist((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId],
    );
  };

  const handleAddToCart = ({
    product,
    variant,
    quantity,
    targetPrimary,
    targetSecondary,
  }: {
    product: Product;
    variant: ProductVariant;
    quantity: number;
    targetPrimary: string;
    targetSecondary: string;
  }) => {
    const key = `${product.id}::${variant.id}::${targetPrimary.toLowerCase()}`;
    setCart((prev) => {
      const existing = prev.find((item) => item.key === key);
      if (existing) {
        return prev.map((item) =>
          item.key === key ? { ...item, quantity: item.quantity + quantity } : item,
        );
      }
      return [...prev, { key, product, variant, quantity, targetPrimary, targetSecondary }];
    });
    setDrawerMode("cart");
  };

  const handleUpdateCartQty = (key: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.key === key ? { ...item, quantity: item.quantity + delta } : item,
        )
        .filter((item) => item.quantity > 0),
    );
  };

  const handleCreateOrder = (order: OrderRecord) => {
    setOrders((prev) => [order, ...prev]);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setAppliedSearch(searchInput);
    setCurrentPage(1);
  };

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subscriberContact.trim()) return;
    setSubscribeNotice(
      `Tersimpan! Info update script & promo akan dibagikan ke "${subscriberContact.trim()}".`,
    );
    setSubscriberContact("");
  };

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="min-h-dvh bg-[#ECEEE6]">
      <div className="mx-auto min-h-dvh w-full max-w-[460px] overflow-x-hidden bg-[#F6F6F2] pb-20 text-[#1B2019]">
        <Navbar
          cartCount={cartCount}
          wishlistCount={wishlist.length}
          onlyWishlist={onlyWishlist}
          onGoHome={handleGoHome}
          onFocusSearch={handleFocusSearch}
          onToggleWishlistFilter={() => {
            setOnlyWishlist((v) => !v);
            setCurrentPage(1);
            scrollToCatalog();
          }}
          onOpenCart={() => setDrawerMode("cart")}
          onOpenOrders={() => setDrawerMode("orders")}
        />

        <main className="w-full min-w-0">
          <HeroBanner
            onShopNow={scrollToCatalog}
            onQuickCategory={(cat) => {
              setSelectedCategory(cat);
              setQuickFilter("none");
              setOnlyWishlist(false);
              setCurrentPage(1);
              scrollToCatalog();
            }}
          />

          <section
            ref={catalogRef}
            aria-label="Katalog produk"
            className="w-full min-w-0 px-4 pt-1"
          >
            <div className="w-full min-w-0 rounded-3xl border border-[#E5E6DF] bg-white p-3.5">
              <h2 className="text-base font-extrabold tracking-tight text-[#1B2019]">
                Temukan yang Kamu Butuhkan
              </h2>
              <p className="mt-0.5 text-[11px] text-[#62685F]">
                Sewa Pevita Workspace, Script GG, token, coin, dan skin.
              </p>

              <form onSubmit={handleSearchSubmit} className="mt-3 flex w-full gap-2">
                <div className="relative min-w-0 flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#888E84]" />
                  <input
                    ref={searchInputRef}
                    type="search"
                    value={searchInput}
                    onChange={(e) => {
                      setSearchInput(e.target.value);
                      setAppliedSearch(e.target.value);
                      setCurrentPage(1);
                    }}
                    placeholder="Cari sewa, script GG, coin, skin..."
                    className="h-10 w-full rounded-full border border-[#D4D7CE] bg-[#F6F6F2] pl-9 pr-3 text-xs text-[#1B2019] placeholder:text-[#888E84] focus:border-[#2F4F24] focus:bg-white focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="h-10 shrink-0 rounded-full bg-[#2F4F24] px-4 text-xs font-semibold text-white active:scale-[0.98]"
                >
                  Cari
                </button>
              </form>

              <div className="mt-3 w-full overflow-hidden">
                <div className="no-scrollbar flex w-full gap-1.5 overflow-x-auto pb-1">
                  {CATEGORIES.map((category) => {
                    const Icon = getCategoryIcon(category.id);
                    const active = selectedCategory === category.id && !onlyWishlist;
                    return (
                      <button
                        key={category.id}
                        type="button"
                        onClick={() => {
                          setSelectedCategory(category.id);
                          setOnlyWishlist(false);
                          setCurrentPage(1);
                        }}
                        className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold transition-colors ${
                          active
                            ? "bg-[#2F4F24] text-white"
                            : "bg-[#F1F1EC] text-[#4E544C]"
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5 shrink-0" />
                        <span>{category.label}</span>
                        <span
                          className={`tabular-nums rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                            active
                              ? "bg-white/20 text-white"
                              : "bg-white text-[#62685F]"
                          }`}
                        >
                          {categoryCounts[category.id]}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                {[
                  { id: "new" as const, label: "Terbaru", icon: Tag },
                  { id: "bestseller" as const, label: "Terlaris", icon: Flame },
                  { id: "sale" as const, label: "Promo", icon: Percent },
                ].map((item) => {
                  const Icon = item.icon;
                  const active = quickFilter === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setQuickFilter((prev) => (prev === item.id ? "none" : item.id));
                        setCurrentPage(1);
                      }}
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
                        active
                          ? "border-[#2F4F24] bg-[#E4EDE0] text-[#243F1B]"
                          : "border-[#E5E6DF] bg-white text-[#575D54]"
                      }`}
                    >
                      <Icon className="h-3 w-3" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}

                {(onlyWishlist || quickFilter !== "none" || appliedSearch.trim() !== "") && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory("all");
                      setQuickFilter("none");
                      setOnlyWishlist(false);
                      setSearchInput("");
                      setAppliedSearch("");
                      setCurrentPage(1);
                    }}
                    className="ml-auto text-[11px] font-bold text-[#2F4F24] underline"
                  >
                    Reset
                  </button>
                )}
              </div>

              <div className="mt-3.5">
                {paginatedProducts.length === 0 ? (
                  <div className="rounded-2xl border border-[#E5E6DF] bg-[#F6F6F2] p-6 text-center">
                    <p className="text-xs font-bold text-[#1B2019]">
                      Produk tidak ditemukan
                    </p>
                    <p className="mt-1 text-[11px] text-[#62685F]">
                      Coba kata kunci atau kategori lain.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2.5">
                    {paginatedProducts.map((product) => (
                      <ProductCard
                        key={product.id}
                        product={product}
                        isWishlisted={wishlist.includes(product.id)}
                        onToggleWishlist={handleToggleWishlist}
                        onOpenModal={(prod, mode) => {
                          setModalProduct(prod);
                          setModalMode(mode);
                        }}
                      />
                    ))}
                  </div>
                )}
              </div>

              {totalPages > 1 && (
                <div className="mt-4 flex items-center justify-between border-t border-[#EFEFE8] pt-3">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    className="inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-semibold text-[#4E544C] disabled:opacity-40"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Prev
                  </button>

                  <div className="flex items-center gap-1">
                    {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((page) => (
                      <button
                        key={page}
                        type="button"
                        onClick={() => setCurrentPage(page)}
                        className={`tabular-nums flex h-7 w-7 items-center justify-center rounded-lg text-xs font-bold ${
                          page === safePage
                            ? "bg-[#E4EDE0] text-[#243F1B]"
                            : "text-[#62685F]"
                        }`}
                      >
                        {page}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    className="inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-semibold text-[#4E544C] disabled:opacity-40"
                  >
                    Next
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>
          </section>

          <section className="mt-6 px-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-[#1B2019]">
                Pilihan Populer Lainnya
              </h2>
              <span className="text-[11px] font-semibold text-[#2F4F24]">Terlaris</span>
            </div>

            <div className="mt-2.5 grid grid-cols-2 gap-2.5">
              {popularProducts.map((product) => (
                <ProductCard
                  key={`pop-${product.id}`}
                  product={product}
                  isWishlisted={wishlist.includes(product.id)}
                  onToggleWishlist={handleToggleWishlist}
                  onOpenModal={(prod, mode) => {
                    setModalProduct(prod);
                    setModalMode(mode);
                  }}
                />
              ))}
            </div>
          </section>

          <section className="mt-6 px-4">
            <div className="rounded-3xl bg-gradient-to-br from-[#2F4F24] to-[#4A6F3B] p-4 text-white">
              <span className="inline-block rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-semibold">
                INFO STOK &amp; UPDATE SCRIPT
              </span>
              <h2 className="mt-2 text-lg font-extrabold leading-snug">
                Dapatkan Promo &amp; Rilis Script GG Terbaru
              </h2>
              <p className="mt-1 text-[11px] leading-relaxed text-white/85">
                Masukkan WhatsApp atau email untuk info restock item &amp; diskon sewa.
              </p>

              <form
                onSubmit={handleSubscribe}
                className="mt-3 flex items-center gap-1.5 rounded-full bg-white p-1"
              >
                <input
                  type="text"
                  value={subscriberContact}
                  onChange={(e) => setSubscriberContact(e.target.value)}
                  placeholder="WhatsApp atau email..."
                  className="min-w-0 flex-1 bg-transparent px-3 text-xs text-[#1B2019] placeholder:text-[#888E84] focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex h-9 shrink-0 items-center gap-1 rounded-full bg-[#2F4F24] px-3.5 text-xs font-semibold text-white"
                >
                  <span>Gabung</span>
                  <Send className="h-3 w-3" />
                </button>
              </form>

              {subscribeNotice && (
                <p className="mt-2 text-[11px] text-white/95">{subscribeNotice}</p>
              )}
              <p className="mt-2 text-[10px] text-white/80">
                Channel Telegram:{" "}
                <a
                  href={`https://t.me/${STORE_CONFIG.telegramUsername}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold underline"
                >
                  @{STORE_CONFIG.telegramUsername}
                </a>
              </p>
            </div>
          </section>
        </main>

        <Footer
          onSelectCategory={(cat) => {
            setSelectedCategory(cat);
            setQuickFilter("none");
            setOnlyWishlist(false);
            setCurrentPage(1);
            scrollToCatalog();
          }}
          onOpenOrders={() => setDrawerMode("orders")}
        />

        <nav
          aria-label="Navigasi bawah"
          className="fixed bottom-0 left-1/2 z-40 grid w-full max-w-[460px] -translate-x-1/2 grid-cols-4 border-t border-[#E5E6DF] bg-white/95 py-1.5 backdrop-blur-sm"
        >
          <button
            type="button"
            onClick={handleGoHome}
            className={`flex flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-semibold ${
              activeBottomTab === "home" ? "text-[#2F4F24]" : "text-[#62685F]"
            }`}
          >
            <Home className="h-4 w-4" />
            <span>Beranda</span>
          </button>

          <button
            type="button"
            onClick={scrollToCatalog}
            className={`flex flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-semibold ${
              activeBottomTab === "catalog" ? "text-[#2F4F24]" : "text-[#62685F]"
            }`}
          >
            <LayoutGrid className="h-4 w-4" />
            <span>Katalog</span>
          </button>

          <button
            type="button"
            onClick={() => setDrawerMode("cart")}
            className="relative flex flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-semibold text-[#62685F]"
          >
            <span className="relative">
              <ShoppingBag className="h-4 w-4" />
              {cartCount > 0 && (
                <span className="tabular-nums absolute -right-2.5 -top-1 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-[#2F4F24] px-1 text-[9px] font-bold text-white">
                  {cartCount}
                </span>
              )}
            </span>
            <span>Keranjang</span>
          </button>

          <button
            type="button"
            onClick={() => setDrawerMode("orders")}
            className="flex flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-semibold text-[#62685F]"
          >
            <ReceiptText className="h-4 w-4" />
            <span>Order</span>
          </button>
        </nav>

        <ProductCheckoutModal
          product={modalProduct}
          initialMode={modalMode}
          onClose={() => setModalProduct(null)}
          onAddToCart={handleAddToCart}
          onCreateOrder={handleCreateOrder}
        />

        <CartAndOrdersDrawer
          mode={drawerMode}
          cart={cart}
          orders={orders}
          onClose={() => setDrawerMode(null)}
          onUpdateQty={handleUpdateCartQty}
          onRemoveCartItem={(key) => setCart((prev) => prev.filter((i) => i.key !== key))}
          onClearCart={() => setCart([])}
          onCreateOrder={handleCreateOrder}
          onSwitchMode={(m) => setDrawerMode(m)}
        />
      </div>
    </div>
  );
}

export default App;
