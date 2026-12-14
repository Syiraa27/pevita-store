import {
  ChevronLeft,
  ChevronRight,
  Code2,
  Coins,
  Flame,
  LayoutGrid,
  MonitorSmartphone,
  Percent,
  Search,
  Send,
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
  const [activeNav, setActiveNav] = useState<string>("shop");
  const [selectedCategory, setSelectedCategory] = useState<CategoryId>("all");
  const [quickFilter, setQuickFilter] = useState<QuickFilterId>("none");
  const [onlyWishlist, setOnlyWishlist] = useState<boolean>(false);
  const [searchInput, setSearchInput] = useState<string>("");
  const [appliedSearch, setAppliedSearch] = useState<string>("");
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [recommendOffset, setRecommendOffset] = useState<number>(0);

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
      // ignore storage quota errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlist));
    } catch {
      // ignore storage quota errors
    }
  }, [wishlist]);

  useEffect(() => {
    try {
      localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
    } catch {
      // ignore storage quota errors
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

  const recommendedProducts = useMemo(() => {
    const pool = PRODUCTS.filter((p) => p.isBestSeller || p.onSale);
    const items: Product[] = [];
    for (let i = 0; i < Math.min(4, pool.length); i += 1) {
      items.push(pool[(recommendOffset + i) % pool.length]);
    }
    return items;
  }, [recommendOffset]);

  const scrollToCatalog = () => {
    catalogRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleSelectNav = (nav: string, category?: CategoryId) => {
    setActiveNav(nav);
    setOnlyWishlist(false);
    if (nav === "home") {
      setSelectedCategory("all");
      setQuickFilter("none");
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    if (nav === "promo") {
      setSelectedCategory("all");
      setQuickFilter("sale");
      setCurrentPage(1);
      scrollToCatalog();
      return;
    }
    if (category) {
      setSelectedCategory(category);
      setQuickFilter("none");
      setCurrentPage(1);
      scrollToCatalog();
    }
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
      `Terima kasih! Info update script & promo stok akan kami bagikan via kontak "${subscriberContact.trim()}".`,
    );
    setSubscriberContact("");
  };

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="min-h-dvh bg-[#F6F6F2] text-[#1B2019]">
      <Navbar
        activeNav={activeNav}
        cartCount={cartCount}
        wishlistCount={wishlist.length}
        onlyWishlist={onlyWishlist}
        onSelectNav={handleSelectNav}
        onFocusSearch={handleFocusSearch}
        onToggleWishlistFilter={() => {
          setOnlyWishlist((v) => !v);
          setCurrentPage(1);
          scrollToCatalog();
        }}
        onOpenCart={() => setDrawerMode("cart")}
        onOpenOrders={() => setDrawerMode("orders")}
      />

      <main>
        <HeroBanner
          onShopNow={scrollToCatalog}
          onQuickCategory={(cat) => {
            setSelectedCategory(cat);
            setQuickFilter("none");
            setCurrentPage(1);
            scrollToCatalog();
          }}
        />

        <section
          ref={catalogRef}
          aria-label="Katalog produk"
          className="relative z-10 mx-auto -mt-10 max-w-6xl px-4 sm:px-6"
        >
          <div className="rounded-3xl border border-[#E5E6DF] bg-white p-4 shadow-sm sm:p-7">
            <div className="flex flex-col gap-4 border-b border-[#EFEFE8] pb-5 md:flex-row md:items-center md:justify-between">
              <div>
                <h2 className="text-xl font-extrabold tracking-tight text-[#1B2019] sm:text-2xl">
                  Temukan yang Kamu Butuhkan
                </h2>
                <p className="mt-0.5 text-xs text-[#62685F]">
                  Pilih sewa Pevita Workspace, Script GG, token, coin, atau skin favoritmu.
                </p>
              </div>

              <form onSubmit={handleSearchSubmit} className="flex w-full gap-2 md:max-w-md">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#888E84]" />
                  <input
                    ref={searchInputRef}
                    type="search"
                    value={searchInput}
                    onChange={(e) => {
                      setSearchInput(e.target.value);
                      setAppliedSearch(e.target.value);
                      setCurrentPage(1);
                    }}
                    placeholder="Cari sewa workspace, script GG, coin, skin..."
                    className="h-11 w-full rounded-full border border-[#D4D7CE] bg-[#F6F6F2] pl-10 pr-4 text-xs text-[#1B2019] placeholder:text-[#888E84] focus:border-[#2F4F24] focus:bg-white focus:outline-none sm:text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="h-11 shrink-0 rounded-full bg-[#2F4F24] px-5 text-xs font-semibold text-white transition-colors hover:bg-[#243F1B] active:scale-[0.98] sm:text-sm"
                >
                  Cari
                </button>
              </form>
            </div>

            <div className="mt-6 grid gap-6 lg:grid-cols-12">
              <aside className="lg:col-span-3">
                <h3 className="text-sm font-bold text-[#1B2019]">Kategori</h3>
                <ul className="mt-3 flex gap-2 overflow-x-auto pb-2 lg:flex-col lg:gap-1 lg:overflow-visible lg:pb-0">
                  {CATEGORIES.map((category) => {
                    const Icon = getCategoryIcon(category.id);
                    const active = selectedCategory === category.id && !onlyWishlist;
                    return (
                      <li key={category.id} className="shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedCategory(category.id);
                            setOnlyWishlist(false);
                            setCurrentPage(1);
                          }}
                          className={`flex w-full items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-medium transition-colors sm:text-sm ${
                            active
                              ? "bg-[#E4EDE0] font-semibold text-[#243F1B]"
                              : "text-[#4E544C] hover:bg-[#F6F6F2] hover:text-[#1B2019]"
                          }`}
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <Icon className="h-4 w-4 shrink-0" />
                            <span className="truncate">{category.label}</span>
                          </span>
                          <span
                            className={`tabular-nums rounded-full px-2 py-0.5 text-[11px] font-bold ${
                              active
                                ? "bg-[#2F4F24] text-white"
                                : "bg-[#F1F1EC] text-[#62685F]"
                            }`}
                          >
                            {categoryCounts[category.id]}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>

                <div className="my-4 hidden border-t border-[#EFEFE8] lg:block" />

                <div className="mt-2 hidden space-y-1 lg:block">
                  {[
                    { id: "new" as const, label: "Terbaru", icon: Tag },
                    { id: "bestseller" as const, label: "Terlaris", icon: Flame },
                    { id: "sale" as const, label: "Sedang Promo", icon: Percent },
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
                        className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-medium transition-colors ${
                          active
                            ? "bg-[#E4EDE0] font-semibold text-[#243F1B]"
                            : "text-[#4E544C] hover:bg-[#F6F6F2]"
                        }`}
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </aside>

              <div className="lg:col-span-9">
                {(onlyWishlist || quickFilter !== "none" || appliedSearch.trim() !== "") && (
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#F6F6F2] px-3.5 py-2 text-xs">
                    <span className="text-[#4E544C]">
                      Menampilkan{" "}
                      <strong className="tabular-nums text-[#1B2019]">
                        {filteredProducts.length}
                      </strong>{" "}
                      produk
                      {onlyWishlist ? " (Favorit)" : ""}
                      {appliedSearch ? ` untuk "${appliedSearch}"` : ""}
                    </span>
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
                      className="font-semibold text-[#2F4F24] hover:underline"
                    >
                      Reset Filter
                    </button>
                  </div>
                )}

                {paginatedProducts.length === 0 ? (
                  <div className="rounded-2xl border border-[#E5E6DF] bg-[#F6F6F2] p-10 text-center">
                    <p className="text-sm font-bold text-[#1B2019]">
                      Produk tidak ditemukan
                    </p>
                    <p className="mt-1 text-xs text-[#62685F]">
                      Coba ubah kata kunci pencarian atau pilih kategori lain.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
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

                {totalPages > 1 && (
                  <div className="mt-6 flex items-center justify-between border-t border-[#EFEFE8] pt-4">
                    <button
                      type="button"
                      disabled={safePage <= 1}
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold text-[#4E544C] hover:bg-[#F1F1EC] disabled:opacity-40"
                    >
                      <ChevronLeft className="h-4 w-4" />
                      Sebelumnya
                    </button>

                    <div className="flex items-center gap-1.5">
                      {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((page) => (
                        <button
                          key={page}
                          type="button"
                          onClick={() => setCurrentPage(page)}
                          className={`tabular-nums flex h-8 w-8 items-center justify-center rounded-lg text-xs font-bold transition-colors ${
                            page === safePage
                              ? "bg-[#E4EDE0] text-[#243F1B]"
                              : "text-[#62685F] hover:bg-[#F1F1EC]"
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
                      className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold text-[#4E544C] hover:bg-[#F1F1EC] disabled:opacity-40"
                    >
                      Berikutnya
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto mt-10 max-w-6xl px-4 sm:px-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-extrabold tracking-tight text-[#1B2019]">
                Pilihan Populer Lainnya
              </h2>
              <p className="text-xs text-[#62685F]">
                Paket paling sering dipilih oleh pengguna Pevita Workspace.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setRecommendOffset((o) => Math.max(0, o - 1))}
                aria-label="Geser ke kiri"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#D4D7CE] bg-white text-[#1B2019] hover:bg-[#F1F1EC]"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setRecommendOffset((o) => o + 1)}
                aria-label="Geser ke kanan"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#D4D7CE] bg-white text-[#1B2019] hover:bg-[#F1F1EC]"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {recommendedProducts.map((product) => (
              <ProductCard
                key={`rec-${product.id}`}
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

        <section className="mx-auto mt-10 max-w-6xl px-4 sm:px-6">
          <div className="flex flex-col justify-between gap-6 rounded-3xl bg-gradient-to-r from-[#2F4F24] to-[#4A6F3B] p-6 text-white sm:p-8 lg:flex-row lg:items-center">
            <div className="max-w-lg">
              <span className="inline-block rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold tracking-wide">
                INFO STOK &amp; UPDATE SCRIPT
              </span>
              <h2 className="mt-2.5 text-2xl font-extrabold leading-tight sm:text-3xl">
                Dapatkan Promo &amp; Rilis Script GG Terbaru
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-white/85 sm:text-sm">
                Tinggalkan WhatsApp atau email kamu untuk info restock item, diskon sewa
                Pevita Workspace, dan changelog update terbaru.
              </p>
            </div>

            <div className="w-full max-w-md">
              <form
                onSubmit={handleSubscribe}
                className="flex items-center gap-2 rounded-full bg-white p-1.5"
              >
                <input
                  type="text"
                  value={subscriberContact}
                  onChange={(e) => setSubscriberContact(e.target.value)}
                  placeholder="Masukkan WhatsApp atau email kamu..."
                  className="min-w-0 flex-1 bg-transparent px-3.5 text-xs text-[#1B2019] placeholder:text-[#888E84] focus:outline-none sm:text-sm"
                />
                <button
                  type="submit"
                  aria-label="Kirim kontak"
                  className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-[#2F4F24] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#243F1B]"
                >
                  <span>Gabung</span>
                  <Send className="h-3.5 w-3.5" />
                </button>
              </form>
              {subscribeNotice && (
                <p className="mt-2 text-xs text-white/95">{subscribeNotice}</p>
              )}
              <p className="mt-2 text-[11px] text-white/80">
                Atau langsung gabung channel Telegram resmi{" "}
                <a
                  href={`https://t.me/${STORE_CONFIG.telegramUsername}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold underline"
                >
                  @{STORE_CONFIG.telegramUsername}
                </a>
                .
              </p>
            </div>
          </div>
        </section>
      </main>

      <Footer
        onSelectCategory={(cat) => {
          setSelectedCategory(cat);
          setQuickFilter("none");
          setCurrentPage(1);
          scrollToCatalog();
        }}
        onOpenOrders={() => setDrawerMode("orders")}
      />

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
  );
}

export default App;
