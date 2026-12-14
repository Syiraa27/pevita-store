import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Heart,
  Home,
  LayoutGrid,
  MessageCircle,
  ReceiptText,
  Search,
  Send,
  ShoppingBag,
  ShoppingCart,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { AssetGalleryModal } from "./components/AssetGalleryModal";
import { DigitalProductModal } from "./components/DigitalProductModal";
import {
  KineticChars,
  KineticMediaReveal,
  KineticSequenceItem,
  KineticTypewriter,
  KineticWordStream,
  RemotionScrollBar,
} from "./components/KineticText";
import { OrderDrawerModal } from "./components/OrderDrawerModal";
import { TownshipOrderModal } from "./components/TownshipOrderModal";
import { STORE_CONFIG } from "./config/store";
import { WORKSPACE_AND_SCRIPT_PRODUCTS } from "./data/products";
import { TOWNSHIP_SERVICES } from "./data/townshipServices";
import type {
  AssetGroupId,
  AssetItem,
  DigitalProduct,
  GalleryLink,
  OrderDraftItem,
  OrderRecord,
  SelectedAssetEntry,
  TownshipAssetMap,
  TownshipServiceCategory,
} from "./types/store";
import { formatRupiah } from "./utils/format";

type FilterGroup = "all" | "item" | "kota" | "profil" | "jasa" | "digital";

const TOWNSHIP_ITEM_IDS = new Set([
  "dompet",
  "kupon",
  "token",
  "puzzle",
  "lumbung",
  "konstruksi",
  "pertambangan",
]);
const TOWNSHIP_KOTA_IDS = new Set([
  "dekorasi-skin-stiker",
  "perluasan",
  "duplikat-gedung",
  "delete-building",
  "copy-layout",
]);
const TOWNSHIP_PROFIL_IDS = new Set([
  "profil",
  "statistik",
  "coop-frame",
  "spesial",
]);

function getTownshipFilterGroup(id: string): FilterGroup {
  if (TOWNSHIP_ITEM_IDS.has(id)) return "item";
  if (TOWNSHIP_KOTA_IDS.has(id)) return "kota";
  if (TOWNSHIP_PROFIL_IDS.has(id)) return "profil";
  return "jasa";
}

type UnifiedCatalogCard =
  | {
      kind: "digital";
      id: string;
      group: "workspace" | "script";
      badge: string;
      title: string;
      subtitle: string;
      priceText: string;
      originalPriceText?: string;
      image: string;
      product: DigitalProduct;
    }
  | {
      kind: "township";
      id: string;
      group: "township";
      badge: string;
      title: string;
      subtitle: string;
      priceText: string;
      image: string;
      service: TownshipServiceCategory;
    };

const DRAFT_KEY = "pevita_draft_v2";
const ASSETS_SEL_KEY = "pevita_selected_assets_v3";
const ORDERS_KEY = "pevita_orders_v2";
const WISHLIST_KEY = "pevita_wishlist_v3";
const PAGE_SIZE = 6;

const HERO_PHRASES = [
  "Township · 2.574 Aset Gambar",
  "Sewa Aplikasi Pevita Workspace",
  "Koleksi Script GG & Add-on",
  "Order Cepat via WhatsApp",
];

export function App() {
  const [filterGroup, setFilterGroup] = useState<FilterGroup>("all");
  const [onlyWishlist, setOnlyWishlist] = useState(false);
  const [searchInput, setSearchInput] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [recommendOffset, setRecommendOffset] = useState(0);
  const [activeBottomTab, setActiveBottomTab] = useState<"home" | "catalog">("home");

  const [assets, setAssets] = useState<TownshipAssetMap | null>(null);
  const [loadingAssets, setLoadingAssets] = useState(false);

  const [galleryState, setGalleryState] = useState<{
    isOpen: boolean;
    title: string;
    group: AssetGroupId;
    sub?: string;
    related?: GalleryLink[];
  }>({
    isOpen: false,
    title: "Dekorasi",
    group: "decoration",
  });

  const [activeServiceModal, setActiveServiceModal] =
    useState<TownshipServiceCategory | null>(null);
  const [activeDigitalModal, setActiveDigitalModal] = useState<DigitalProduct | null>(
    null,
  );
  const [drawerMode, setDrawerMode] = useState<"cart" | "orders" | null>(null);

  const [subscriberContact, setSubscriberContact] = useState("");
  const [subscribeNotice, setSubscribeNotice] = useState("");

  const catalogRef = useRef<HTMLElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const [wishlist, setWishlist] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(WISHLIST_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [draftItems, setDraftItems] = useState<OrderDraftItem[]>(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      return raw ? (JSON.parse(raw) as OrderDraftItem[]) : [];
    } catch {
      return [];
    }
  });

  const [selectedAssets, setSelectedAssets] = useState<SelectedAssetEntry[]>(() => {
    try {
      const raw = localStorage.getItem(ASSETS_SEL_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw) as SelectedAssetEntry[];
      return parsed.map((entry) => ({
        ...entry,
        quantity:
          typeof entry.quantity === "number" && entry.quantity > 0
            ? entry.quantity
            : 1,
      }));
    } catch {
      return [];
    }
  });

  const [orders, setOrders] = useState<OrderRecord[]>(() => {
    try {
      const raw = localStorage.getItem(ORDERS_KEY);
      return raw ? (JSON.parse(raw) as OrderRecord[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    let cancelled = false;
    setLoadingAssets(true);
    fetch("/data/townshipAssets.json")
      .then((res) => res.json())
      .then((data: TownshipAssetMap) => {
        if (!cancelled) setAssets(data);
      })
      .catch(() => {
        // ignore network errors
      })
      .finally(() => {
        if (!cancelled) setLoadingAssets(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_KEY, JSON.stringify(wishlist));
    } catch {
      // ignore
    }
  }, [wishlist]);

  useEffect(() => {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draftItems));
    } catch {
      // ignore
    }
  }, [draftItems]);

  useEffect(() => {
    try {
      localStorage.setItem(ASSETS_SEL_KEY, JSON.stringify(selectedAssets));
    } catch {
      // ignore
    }
  }, [selectedAssets]);

  useEffect(() => {
    try {
      localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
    } catch {
      // ignore
    }
  }, [orders]);

  const isAnyModalOpen =
    galleryState.isOpen ||
    activeServiceModal !== null ||
    activeDigitalModal !== null ||
    drawerMode !== null;

  useEffect(() => {
    if (!isAnyModalOpen) return;
    const scrollY = window.scrollY;
    const html = document.documentElement;
    const body = document.body;
    const prevBehavior = html.style.scrollBehavior;
    html.style.scrollBehavior = "auto";
    body.style.position = "fixed";
    body.style.top = `-${scrollY}px`;
    body.style.left = "0";
    body.style.right = "0";
    body.style.width = "100%";
    body.style.overflow = "hidden";

    return () => {
      body.style.position = "";
      body.style.top = "";
      body.style.left = "";
      body.style.right = "";
      body.style.width = "";
      body.style.overflow = "";
      window.scrollTo(0, scrollY);
      html.style.scrollBehavior = prevBehavior;
    };
  }, [isAnyModalOpen]);

  const selectedEntryByPath = useMemo(
    () => new Map(selectedAssets.map((e) => [e.item.p, e])),
    [selectedAssets],
  );

  const allCards = useMemo<UnifiedCatalogCard[]>(() => {
    const digitalCards: UnifiedCatalogCard[] = WORKSPACE_AND_SCRIPT_PRODUCTS.map((p) => ({
      kind: "digital",
      id: p.id,
      group: p.category,
      badge: p.badge ?? (p.category === "workspace" ? "Sewa App" : "Script GG"),
      title: p.name,
      subtitle: p.deliveryType,
      priceText: formatRupiah(p.price),
      originalPriceText: p.originalPrice ? formatRupiah(p.originalPrice) : undefined,
      image: p.image,
      product: p,
    }));

    const townshipCards: UnifiedCatalogCard[] = TOWNSHIP_SERVICES.map((s) => ({
      kind: "township",
      id: `ts-${s.id}`,
      group: "township",
      badge: s.galleries ? `${s.items.length} Item + Foto` : `${s.items.length} Item`,
      title: s.title,
      subtitle: s.items.slice(0, 2).join(", "),
      priceText: s.galleries ? "Lihat Item / Order" : "Order via WA",
      image: s.thumb,
      service: s,
    }));

    return [...digitalCards, ...townshipCards];
  }, []);

  const filteredCards = useMemo(() => {
    const q = appliedSearch.trim().toLowerCase();
    return allCards.filter((card) => {
      if (filterGroup !== "all") {
        if (filterGroup === "digital") {
          if (card.kind !== "digital") return false;
        } else if (card.kind !== "township" || getTownshipFilterGroup(card.service.id) !== filterGroup) {
          return false;
        }
      }
      if (onlyWishlist && !wishlist.includes(card.id)) return false;
      if (q) {
        if (card.kind === "digital") {
          const hay = `${card.title} ${card.product.shortDesc} ${card.group}`.toLowerCase();
          if (!hay.includes(q)) return false;
        } else {
          const hay = `${card.title} ${card.service.items.join(" ")} township`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
      }
      return true;
    });
  }, [allCards, filterGroup, onlyWishlist, wishlist, appliedSearch]);

  const totalPages = Math.max(1, Math.ceil(filteredCards.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedCards = filteredCards.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );

  const matchedDirectAssets = useMemo(() => {
    const q = appliedSearch.trim().toLowerCase();
    if (!q || q.length < 2 || !assets) return [];
    const results: Array<{ group: AssetGroupId; item: AssetItem }> = [];
    for (const [group, data] of Object.entries(assets)) {
      for (const item of data.items) {
        if (item.n.toLowerCase().includes(q) || item.c.toLowerCase().includes(q)) {
          results.push({ group: group as AssetGroupId, item });
          if (results.length >= 12) return results;
        }
      }
    }
    return results;
  }, [appliedSearch, assets]);

  const popularCards = useMemo(() => {
    const pool = [
      allCards[0],
      allCards[3],
      allCards[5],
      allCards[15],
      allCards[14],
      allCards[11],
    ].filter(Boolean);
    const out: UnifiedCatalogCard[] = [];
    for (let i = 0; i < Math.min(4, pool.length); i += 1) {
      out.push(pool[(recommendOffset + i) % pool.length]);
    }
    return out;
  }, [allCards, recommendOffset]);

  const openGallery = (link: GalleryLink, related?: GalleryLink[]) => {
    setGalleryState({
      isOpen: true,
      title: link.label,
      group: link.group,
      sub: link.sub,
      related,
    });
  };

  const handleToggleWishlist = (id: string) => {
    setWishlist((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleSaveAssetQty = (
    group: AssetGroupId,
    item: AssetItem,
    quantity: number,
    modeLabel?: string,
  ) => {
    setSelectedAssets((prev) => {
      const idx = prev.findIndex((e) => e.item.p === item.p);
      const nextEntry: SelectedAssetEntry = {
        group,
        item,
        quantity: Math.max(1, quantity),
        modeLabel,
      };
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = nextEntry;
        return copy;
      }
      return [...prev, nextEntry];
    });
  };

  const handleUpdateAssetQty = (path: string, delta: number) => {
    setSelectedAssets((prev) =>
      prev.flatMap((entry) => {
        if (entry.item.p !== path) return [entry];
        const nextQty = entry.quantity + delta;
        if (nextQty <= 0) return [];
        return [{ ...entry, quantity: nextQty, modeLabel: undefined }];
      }),
    );
  };

  const handleUpdateDraftQty = (id: string, delta: number) => {
    setDraftItems((prev) =>
      prev.flatMap((item) => {
        if (item.id !== id) return [item];
        const nextQty = item.quantity + delta;
        if (nextQty <= 0) return [];
        return [{ ...item, quantity: nextQty }];
      }),
    );
  };

  const handleMergeDraftItems = (incoming: OrderDraftItem[]) => {
    setDraftItems((prev) => {
      const next = [...prev];
      for (const item of incoming) {
        const existingIdx = next.findIndex(
          (d) =>
            d.id === item.id &&
            (d.targetInfo ?? "") === (item.targetInfo ?? ""),
        );
        if (existingIdx >= 0) {
          next[existingIdx] = {
            ...next[existingIdx],
            quantity: next[existingIdx].quantity + item.quantity,
          };
        } else {
          next.push(item);
        }
      }
      return next;
    });
  };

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

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subscriberContact.trim()) return;
    setSubscribeNotice(
      `Tersimpan! Info promo & stok akan dibagikan ke "${subscriberContact.trim()}".`,
    );
    setSubscriberContact("");
  };

  const cartTotalCount = draftItems.length + selectedAssets.length;

  const renderCard = (card: UnifiedCatalogCard, idx: number, immediate = false) => {
    const isSaved = wishlist.includes(card.id);
    const primaryGallery =
      card.kind === "township" ? card.service.galleries?.[0] : undefined;

    return (
      <KineticSequenceItem
        key={card.id}
        index={idx}
        immediate={immediate}
        triggerKey={`card-${card.id}-${safePage}`}
      >
        <article className="flex h-full min-w-0 flex-col rounded-2xl border border-[#E5E6DF] bg-white p-2.5">
          <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-[#F1F1EC]">
            <button
              type="button"
              onClick={() => {
                if (card.kind === "digital") {
                  setActiveDigitalModal(card.product);
                } else if (primaryGallery) {
                  openGallery(primaryGallery, card.service.galleries);
                } else {
                  setActiveServiceModal(card.service);
                }
              }}
              className="relative block h-full w-full"
              aria-label={`Lihat ${card.title}`}
            >
              <img
                src={card.image}
                alt={card.title}
                loading="lazy"
                className="absolute inset-0 m-auto max-h-[78%] max-w-[78%] object-contain"
              />
            </button>

            <span className="absolute left-1.5 top-1.5 rounded-full bg-[#E4EDE0] px-2 py-0.5 text-[10px] font-semibold text-[#243F1B]">
              {card.badge}
            </span>

            <button
              type="button"
              onClick={() => handleToggleWishlist(card.id)}
              aria-label={isSaved ? "Hapus favorit" : "Simpan favorit"}
              className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-[#373D35]"
            >
              <Heart
                className={`h-3.5 w-3.5 ${
                  isSaved ? "fill-[#2F4F24] text-[#2F4F24]" : "text-[#4E544C]"
                }`}
              />
            </button>
          </div>

          <div className="mt-2.5 flex min-w-0 flex-1 flex-col">
            <h3 className="line-clamp-1 text-xs font-extrabold text-[#1B2019]">
              {card.title}
            </h3>
            <p className="mt-0.5 line-clamp-1 text-[10px] text-[#62685F]">
              {card.subtitle}
            </p>

            <div className="mt-1.5 flex items-baseline gap-1.5 tabular-nums">
              <span className="text-xs font-extrabold text-[#1B2019]">
                {card.priceText}
              </span>
              {card.kind === "digital" && card.originalPriceText && (
                <span className="text-[10px] text-[#888E84] line-through">
                  {card.originalPriceText}
                </span>
              )}
            </div>

            <div className="mt-2.5 grid grid-cols-2 gap-1.5 pt-0.5">
              <button
                type="button"
                onClick={() => {
                  if (card.kind === "digital") {
                    setActiveDigitalModal(card.product);
                  } else if (primaryGallery) {
                    openGallery(primaryGallery, card.service.galleries);
                  } else {
                    setActiveServiceModal(card.service);
                  }
                }}
                className="h-8 rounded-full border border-[#D4D7CE] bg-white px-2 text-[11px] font-semibold text-[#1B2019] active:bg-[#F1F1EC]"
              >
                {primaryGallery ? "Lihat Item" : "Detail"}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (card.kind === "digital") {
                    setActiveDigitalModal(card.product);
                  } else {
                    setActiveServiceModal(card.service);
                  }
                }}
                className="h-8 rounded-full bg-[#2F4F24] px-2 text-[11px] font-semibold text-white active:scale-[0.98]"
              >
                Order
              </button>
            </div>
          </div>
        </article>
      </KineticSequenceItem>
    );
  };

  return (
    <div className="min-h-dvh bg-[#ECEEE7]">
      <div
        className={`mx-auto min-h-dvh w-full max-w-[460px] overflow-x-hidden bg-[#F6F6F2] text-[#1B2019] ${
          cartTotalCount > 0 ? "pb-32" : "pb-20"
        }`}
      >
        <RemotionScrollBar />

        <header className="sticky top-0 z-40 border-b border-[#E5E6DF] bg-[#F6F6F2]/95 px-4 py-2.5 backdrop-blur-sm">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleGoHome}
              className="flex min-w-0 items-center gap-2.5 text-left"
            >
              <span className="display-font flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#2F4F24] text-sm font-extrabold text-white">
                P
              </span>
              <div className="min-w-0 leading-tight">
                <span className="display-font block truncate text-sm font-extrabold text-[#1B2019]">
                  {STORE_CONFIG.brandName}
                </span>
                <span className="mono-font block truncate text-[10px] text-[#62685F]">
                  {STORE_CONFIG.domain}
                </span>
              </div>
            </button>

            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={handleFocusSearch}
                aria-label="Cari produk"
                className="flex h-9 w-9 items-center justify-center rounded-full text-[#373D35] active:bg-[#EAECE4]"
              >
                <Search className="h-[18px] w-[18px]" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setOnlyWishlist((v) => !v);
                  setCurrentPage(1);
                  scrollToCatalog();
                }}
                aria-label="Produk tersimpan"
                className={`relative flex h-9 w-9 items-center justify-center rounded-full ${
                  onlyWishlist ? "bg-[#E4EDE0] text-[#243F1B]" : "text-[#373D35]"
                }`}
              >
                <Heart className={`h-[18px] w-[18px] ${onlyWishlist ? "fill-[#2F4F24]" : ""}`} />
                {wishlist.length > 0 && (
                  <span className="tabular-nums absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#2F4F24] px-1 text-[9px] font-bold text-white">
                    {wishlist.length}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setDrawerMode("cart")}
                aria-label="Keranjang"
                className="relative flex h-9 w-9 items-center justify-center rounded-full text-[#373D35] active:bg-[#EAECE4]"
              >
                <ShoppingCart className="h-[18px] w-[18px]" />
                {cartTotalCount > 0 && (
                  <span className="tabular-nums absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#2F4F24] px-1 text-[9px] font-bold text-white">
                    {cartTotalCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setDrawerMode("orders")}
                aria-label="Riwayat order"
                className="flex h-9 w-9 items-center justify-center rounded-full text-[#373D35] active:bg-[#EAECE4]"
              >
                <ReceiptText className="h-[18px] w-[18px]" />
              </button>
            </div>
          </div>
        </header>

        <main>
          <section className="bg-gradient-to-b from-[#EAECE4] to-[#F6F6F2] px-4 pb-11 pt-4">
            <KineticTypewriter
              phrases={HERO_PHRASES}
              className="mono-font text-[11px] font-medium text-[#575D54]"
            />

            <KineticChars
              as="h1"
              immediate
              delay={0.06}
              stagger={0.09}
              text="Sewa Workspace &"
              italicText="Item Pilihan."
              className="display-font mt-1.5 text-[29px] font-extrabold leading-[1.06] tracking-tight text-[#1B2019]"
              triggerKey="hero-headline"
            />

            <KineticWordStream
              as="p"
              immediate
              delay={0.22}
              stagger={0.045}
              className="mt-2 text-xs leading-relaxed text-[#575D54]"
              text="Penyewaan aplikasi Pevita Workspace, koleksi Script GG, dan layanan lengkap item Township dalam satu toko mobile."
              triggerKey="hero-sub"
            />

            <div className="mt-3.5 flex items-center gap-2">
              <button
                type="button"
                onClick={scrollToCatalog}
                className="inline-flex h-10 items-center gap-1.5 rounded-full bg-[#2F4F24] px-5 text-xs font-semibold text-white active:scale-[0.98]"
              >
                <span>Belanja Sekarang</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setDrawerMode("orders")}
                className="inline-flex h-10 items-center rounded-full border border-[#D4D7CE] bg-white px-4 text-xs font-semibold text-[#1B2019]"
              >
                Cek Order
              </button>
            </div>

            <KineticMediaReveal immediate delay={0.14} className="mt-4">
              <div className="relative aspect-[16/9] w-full overflow-hidden rounded-2xl border border-[#DFDFD6] bg-white">
                <img
                  src="/images/pevita-hero-brand.webp"
                  alt="Pevita Store Digital Showcase"
                  className="h-full w-full object-cover"
                />
              </div>
            </KineticMediaReveal>
          </section>

          <section
            ref={catalogRef}
            aria-label="Katalog utama"
            className="relative z-10 mx-3 -mt-6 rounded-3xl border border-[#E5E6DF] bg-white p-3.5 shadow-xs"
          >
            <div className="flex items-center justify-between gap-2">
              <KineticChars
                as="h2"
                text="Temukan yang"
                italicText="Kamu Butuhkan"
                className="display-font text-lg font-extrabold tracking-tight text-[#1B2019]"
                triggerKey="catalog-heading"
              />
              <span className="tabular-nums shrink-0 rounded-full bg-[#E4EDE0] px-2.5 py-0.5 text-[10px] font-bold text-[#243F1B]">
                {filteredCards.length} Produk
              </span>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                setAppliedSearch(searchInput);
                setCurrentPage(1);
              }}
              className="mt-2.5 flex gap-2"
            >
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
                  placeholder="Cari sewa, script GG, dekorasi, token..."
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
              <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
                {[
                  { id: "all" as const, label: "Semua", count: allCards.length },
                  {
                    id: "item" as const,
                    label: "Item & Kupon",
                    count: TOWNSHIP_SERVICES.filter(
                      (s) => getTownshipFilterGroup(s.id) === "item",
                    ).length,
                  },
                  {
                    id: "kota" as const,
                    label: "Kota & Dekorasi",
                    count: TOWNSHIP_SERVICES.filter(
                      (s) => getTownshipFilterGroup(s.id) === "kota",
                    ).length,
                  },
                  {
                    id: "profil" as const,
                    label: "Profil & Stiker",
                    count: TOWNSHIP_SERVICES.filter(
                      (s) => getTownshipFilterGroup(s.id) === "profil",
                    ).length,
                  },
                  {
                    id: "jasa" as const,
                    label: "Jasa & Paket",
                    count: TOWNSHIP_SERVICES.filter(
                      (s) => getTownshipFilterGroup(s.id) === "jasa",
                    ).length,
                  },
                  {
                    id: "digital" as const,
                    label: "Sewa & Script",
                    count: WORKSPACE_AND_SCRIPT_PRODUCTS.length,
                  },
                ].map((tab) => {
                  const active = filterGroup === tab.id && !onlyWishlist;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        setFilterGroup(tab.id);
                        setOnlyWishlist(false);
                        setCurrentPage(1);
                      }}
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                        active
                          ? "bg-[#2F4F24] text-white"
                          : "bg-[#F1F1EC] text-[#4E544C]"
                      }`}
                    >
                      <span>{tab.label}</span>
                      <span
                        className={`tabular-nums rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                          active
                            ? "bg-white/20 text-white"
                            : "bg-white text-[#62685F]"
                        }`}
                      >
                        {tab.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {matchedDirectAssets.length > 0 && (
              <div className="mt-3 rounded-2xl border border-[#D3DEC9] bg-[#F6F6F2] p-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-[#243F1B]">
                    Gambar Item Cocok ({matchedDirectAssets.length})
                  </span>
                  <span className="text-[10px] text-[#62685F]">Ketuk atur jumlah</span>
                </div>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  {matchedDirectAssets.map(({ group, item }) => {
                    const entry = selectedEntryByPath.get(item.p);
                    return (
                      <button
                        key={item.p}
                        type="button"
                        onClick={() =>
                          openGallery({
                            label: item.n,
                            group,
                            sub: item.s || undefined,
                          })
                        }
                        className={`relative flex flex-col items-center rounded-xl border bg-white p-1.5 text-center ${
                          entry
                            ? "border-[#2F4F24] ring-1 ring-[#2F4F24]/25"
                            : "border-[#E5E6DF]"
                        }`}
                      >
                        {entry && (
                          <span className="absolute right-1 top-1 z-10 rounded-full bg-[#2F4F24] px-1.5 py-0.5 text-[9px] font-bold text-white">
                            {entry.modeLabel ?? `×${entry.quantity}`}
                          </span>
                        )}
                        <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-[#F1F1EC]">
                          <img
                            src={item.p}
                            alt={item.n}
                            loading="lazy"
                            className="absolute inset-0 m-auto max-h-[80%] max-w-[80%] object-contain"
                          />
                        </div>
                        <span className="mt-1 line-clamp-1 text-[10px] font-semibold text-[#1B2019]">
                          {item.n}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="mt-3.5">
              {paginatedCards.length === 0 ? (
                <div className="rounded-2xl border border-[#E5E6DF] bg-[#F6F6F2] p-6 text-center">
                  <p className="text-xs font-bold text-[#1B2019]">Produk tidak ditemukan</p>
                  <button
                    type="button"
                    onClick={() => {
                      setFilterGroup("all");
                      setOnlyWishlist(false);
                      setSearchInput("");
                      setAppliedSearch("");
                      setCurrentPage(1);
                    }}
                    className="mt-2 text-xs font-semibold text-[#2F4F24] underline"
                  >
                    Reset Filter
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  {paginatedCards.map((card, idx) => renderCard(card, idx, idx < 2))}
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
          </section>

          <section className="mt-6 px-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <KineticChars
                  as="h2"
                  text="Sewa App &"
                  italicText="Script GG"
                  className="display-font text-base font-extrabold text-[#1B2019]"
                  triggerKey="sec-workspace"
                />
                <p className="text-[11px] text-[#62685F]">
                  Akses cepat sewa Pevita Workspace &amp; script siap pakai
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setFilterGroup("digital");
                  setOnlyWishlist(false);
                  setCurrentPage(1);
                  scrollToCatalog();
                }}
                className="tabular-nums shrink-0 rounded-full bg-[#E4EDE0] px-2.5 py-1 text-[10px] font-bold text-[#243F1B]"
              >
                {WORKSPACE_AND_SCRIPT_PRODUCTS.length} Paket
              </button>
            </div>

            <div className="no-scrollbar mt-2.5 flex gap-2.5 overflow-x-auto pb-1">
              {WORKSPACE_AND_SCRIPT_PRODUCTS.map((product) => (
                <button
                  key={product.id}
                  type="button"
                  onClick={() => setActiveDigitalModal(product)}
                  className="flex w-40 shrink-0 flex-col rounded-2xl border border-[#E5E6DF] bg-white p-2.5 text-left active:scale-[0.98]"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="rounded-full bg-[#E4EDE0] px-2 py-0.5 text-[9.5px] font-bold text-[#243F1B]">
                      {product.category === "workspace" ? "Sewa App" : "Script GG"}
                    </span>
                    <ChevronRight className="h-3.5 w-3.5 text-[#62685F]" />
                  </div>

                  <div className="relative my-2 h-16 w-full overflow-hidden rounded-xl bg-[#F1F1EC]">
                    <img
                      src={product.image}
                      alt={product.name}
                      loading="lazy"
                      className="absolute inset-0 m-auto max-h-[78%] max-w-[78%] object-contain"
                    />
                  </div>

                  <span className="truncate text-xs font-extrabold text-[#1B2019]">
                    {product.name}
                  </span>
                  <span className="mt-0.5 truncate text-[10px] text-[#62685F]">
                    {product.deliveryType}
                  </span>
                  <span className="mt-1.5 text-xs font-extrabold text-[#2F4F24] tabular-nums">
                    {formatRupiah(product.price)}
                  </span>
                </button>
              ))}
            </div>
          </section>

          <section className="mt-6 px-4">
            <div className="flex items-center justify-between gap-2">
              <KineticChars
                as="h2"
                text="Pilihan"
                italicText="Populer"
                className="display-font text-base font-extrabold text-[#1B2019]"
                triggerKey="sec-populer"
              />
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setRecommendOffset((o) => Math.max(0, o - 1))}
                  aria-label="Geser kiri"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-[#D4D7CE] bg-white text-[#1B2019]"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setRecommendOffset((o) => o + 1)}
                  aria-label="Geser kanan"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-[#D4D7CE] bg-white text-[#1B2019]"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="mt-2.5 grid grid-cols-2 gap-2.5">
              {popularCards.map((card, idx) => renderCard(card, idx))}
            </div>
          </section>

          <section className="mt-6 px-4">
            <div className="rounded-3xl bg-gradient-to-br from-[#2F4F24] to-[#436836] p-4 text-white">
              <span className="mono-font inline-block rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-medium">
                INFO STOK &amp; UPDATE SCRIPT
              </span>
              <h2 className="display-font mt-2 text-lg font-extrabold leading-snug">
                Dapatkan Info Promo &amp; Update Script Terbaru
              </h2>
              <p className="mt-1 text-[11px] leading-relaxed text-white/85">
                Tinggalkan kontak WhatsApp atau email untuk info promo sewa dan restock
                item.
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
                  aria-label="Gabung"
                  className="inline-flex h-9 shrink-0 items-center gap-1 rounded-full bg-[#2F4F24] px-3.5 text-xs font-semibold text-white"
                >
                  <span>Gabung</span>
                  <Send className="h-3 w-3" />
                </button>
              </form>

              {subscribeNotice && (
                <p className="mt-2 text-[11px] text-white/95">{subscribeNotice}</p>
              )}
            </div>
          </section>

          <footer className="mt-7 border-t border-[#E5E6DF] bg-[#F1F1EC] px-4 py-6">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="display-font flex h-7 w-7 items-center justify-center rounded-lg bg-[#2F4F24] text-xs font-bold text-white">
                  P
                </span>
                <span className="display-font text-sm font-extrabold text-[#1B2019]">
                  {STORE_CONFIG.brandName}
                </span>
              </div>

              <a
                href={`https://wa.me/${STORE_CONFIG.whatsappNumber}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[#2F4F24] px-3 text-[11px] font-semibold text-white"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span>{STORE_CONFIG.whatsappDisplay}</span>
              </a>
            </div>

            <p className="mt-2.5 text-[11px] leading-relaxed text-[#62685F]">
              {STORE_CONFIG.tagline} Jam layanan: {STORE_CONFIG.supportHours}.
            </p>

            <div className="mt-4 grid grid-cols-2 gap-4 border-t border-[#DFDFD6] pt-4 text-xs">
              <div>
                <h3 className="text-[11px] font-bold uppercase tracking-wide text-[#1B2019]">
                  Katalog
                </h3>
                <ul className="mt-1.5 space-y-1 text-[#575D54]">
                  <li>
                    <button
                      type="button"
                      onClick={() => {
                        setFilterGroup("item");
                        setCurrentPage(1);
                        scrollToCatalog();
                      }}
                    >
                      Layanan Township
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => {
                        setFilterGroup("digital");
                        setCurrentPage(1);
                        scrollToCatalog();
                      }}
                    >
                      Sewa Pevita Workspace
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => {
                        setFilterGroup("digital");
                        setCurrentPage(1);
                        scrollToCatalog();
                      }}
                    >
                      Koleksi Script GG
                    </button>
                  </li>
                </ul>
              </div>

              <div>
                <h3 className="text-[11px] font-bold uppercase tracking-wide text-[#1B2019]">
                  Bantuan
                </h3>
                <ul className="mt-1.5 space-y-1 text-[#575D54]">
                  <li>
                    <button type="button" onClick={() => setDrawerMode("orders")}>
                      Cek Status Order
                    </button>
                  </li>
                  <li>
                    <a
                      href={`https://wa.me/${STORE_CONFIG.whatsappNumber}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      WhatsApp Admin
                    </a>
                  </li>
                  <li>
                    <a
                      href="https://pevitaworkspace.my.id"
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Portal Utama
                    </a>
                  </li>
                </ul>
              </div>
            </div>

            <p className="mt-4 border-t border-[#DFDFD6] pt-3 text-[10px] text-[#62685F]">
              © {new Date().getFullYear()} {STORE_CONFIG.brandName} · {STORE_CONFIG.domain}
            </p>
          </footer>
        </main>

        <nav
          aria-label="Navigasi bawah"
          className="fixed bottom-0 left-1/2 z-40 grid w-full max-w-[460px] -translate-x-1/2 grid-cols-4 border-t border-[#E5E6DF] bg-white/95 py-1.5 backdrop-blur-sm"
        >
          <button
            type="button"
            onClick={handleGoHome}
            className={`flex flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-bold ${
              activeBottomTab === "home" ? "text-[#2F4F24]" : "text-[#62685F]"
            }`}
          >
            <Home className="h-4 w-4" />
            <span>Beranda</span>
          </button>

          <button
            type="button"
            onClick={scrollToCatalog}
            className={`flex flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-bold ${
              activeBottomTab === "catalog" ? "text-[#2F4F24]" : "text-[#62685F]"
            }`}
          >
            <LayoutGrid className="h-4 w-4" />
            <span>Katalog</span>
          </button>

          <button
            type="button"
            onClick={() => setDrawerMode("cart")}
            className="relative flex flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-bold text-[#62685F]"
          >
            <span className="relative">
              <ShoppingBag className="h-4 w-4" />
              {cartTotalCount > 0 && (
                <span className="tabular-nums absolute -right-2.5 -top-1 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-[#2F4F24] px-1 text-[9px] font-bold text-white">
                  {cartTotalCount}
                </span>
              )}
            </span>
            <span>Keranjang</span>
          </button>

          <button
            type="button"
            onClick={() => setDrawerMode("orders")}
            className="flex flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-bold text-[#62685F]"
          >
            <ReceiptText className="h-4 w-4" />
            <span>Order</span>
          </button>
        </nav>

        {cartTotalCount > 0 && !isAnyModalOpen && (
          <div className="fixed bottom-[62px] left-1/2 z-30 w-full max-w-[460px] -translate-x-1/2 px-3">
            <button
              type="button"
              onClick={() => setDrawerMode("cart")}
              className="flex w-full items-center justify-between gap-2 rounded-2xl border border-[#243F1B]/15 bg-[#2F4F24] px-4 py-2.5 text-white shadow-lg active:scale-[0.99] transition-transform"
            >
              <span className="inline-flex items-center gap-2 text-xs font-bold">
                <ShoppingBag className="h-4 w-4" />
                <span>{cartTotalCount} item di keranjang</span>
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-semibold">
                Lihat
                <ArrowRight className="h-3 w-3" />
              </span>
            </button>
          </div>
        )}

        <AssetGalleryModal
          isOpen={galleryState.isOpen}
          title={galleryState.title}
          initialGroup={galleryState.group}
          initialSub={galleryState.sub}
          relatedGalleries={galleryState.related}
          assets={assets}
          loadingAssets={loadingAssets}
          selectedAssets={selectedAssets}
          onClose={() => setGalleryState((s) => ({ ...s, isOpen: false }))}
          onSaveAssetQty={handleSaveAssetQty}
          onRemoveAsset={(path) =>
            setSelectedAssets((prev) => prev.filter((e) => e.item.p !== path))
          }
          onOpenCart={() => {
            setGalleryState((s) => ({ ...s, isOpen: false }));
            setDrawerMode("cart");
          }}
        />

        <TownshipOrderModal
          service={activeServiceModal}
          onClose={() => setActiveServiceModal(null)}
          onAddItems={(items) => {
            handleMergeDraftItems(items);
            setDrawerMode("cart");
          }}
          onOpenGallery={(link, allLinks) => {
            setActiveServiceModal(null);
            openGallery(link, allLinks);
          }}
        />

        <DigitalProductModal
          product={activeDigitalModal}
          onClose={() => setActiveDigitalModal(null)}
          onAddDraft={(item) => {
            handleMergeDraftItems([item]);
            setDrawerMode("cart");
          }}
        />

        <OrderDrawerModal
          mode={drawerMode}
          draftItems={draftItems}
          selectedAssets={selectedAssets}
          orders={orders}
          onClose={() => setDrawerMode(null)}
          onUpdateDraftQty={handleUpdateDraftQty}
          onUpdateAssetQty={handleUpdateAssetQty}
          onRemoveDraft={(id) =>
            setDraftItems((prev) => prev.filter((item) => item.id !== id))
          }
          onRemoveAsset={(path) =>
            setSelectedAssets((prev) => prev.filter((e) => e.item.p !== path))
          }
          onClearAllDrafts={() => {
            setDraftItems([]);
            setSelectedAssets([]);
          }}
          onCreateOrder={(order) => setOrders((prev) => [order, ...prev])}
          onSwitchMode={(m) => setDrawerMode(m)}
        />
      </div>
    </div>
  );
}

export default App;
