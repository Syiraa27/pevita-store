import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Heart,
  Home,
  Layers,
  LayoutGrid,
  MessageCircle,
  ReceiptText,
  Search,
  ShoppingBag,
  X,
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

type TownshipFilterGroup = "all" | "item" | "kota" | "profil" | "jasa";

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

function getTownshipFilterGroup(id: string): TownshipFilterGroup {
  if (TOWNSHIP_ITEM_IDS.has(id)) return "item";
  if (TOWNSHIP_KOTA_IDS.has(id)) return "kota";
  if (TOWNSHIP_PROFIL_IDS.has(id)) return "profil";
  return "jasa";
}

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
  const [townshipFilter, setTownshipFilter] = useState<TownshipFilterGroup>("all");
  const [onlyWishlist, setOnlyWishlist] = useState(false);
  const [searchInput, setSearchInput] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [activeBottomTab, setActiveBottomTab] = useState<
    "home" | "digital" | "township"
  >("home");

  const [assets, setAssets] = useState<TownshipAssetMap | null>(null);
  const [loadingAssets, setLoadingAssets] = useState(false);

  const [galleryState, setGalleryState] = useState<{
    isOpen: boolean;
    title: string;
    group: AssetGroupId;
    sub?: string;
    related?: GalleryLink[];
    sourceService?: TownshipServiceCategory;
  }>({
    isOpen: false,
    title: "Dekorasi",
    group: "decoration",
  });

  const [activeServiceModal, setActiveServiceModal] =
    useState<TownshipServiceCategory | null>(null);
  const [activeDigitalModal, setActiveDigitalModal] =
    useState<DigitalProduct | null>(null);
  const [drawerMode, setDrawerMode] = useState<"cart" | "orders" | null>(null);

  const digitalRef = useRef<HTMLElement | null>(null);
  const catalogRef = useRef<HTMLElement | null>(null);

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
    const html = document.documentElement;
    const prevOverflow = html.style.overflow;
    html.style.overflow = "hidden";
    return () => {
      html.style.overflow = prevOverflow;
    };
  }, [isAnyModalOpen]);

  const selectedEntryByPath = useMemo(() => {
    const map = new Map<string, SelectedAssetEntry>();
    for (const e of selectedAssets) {
      if (!e.packId) map.set(e.item.p, e);
    }
    return map;
  }, [selectedAssets]);

  const trimmedQuery = searchInput.trim().toLowerCase();

  const filteredDigitalProducts = useMemo(() => {
    return WORKSPACE_AND_SCRIPT_PRODUCTS.filter((p) => {
      if (onlyWishlist && !wishlist.includes(p.id)) return false;
      if (!trimmedQuery) return true;
      return `${p.name} ${p.shortDesc} ${p.category} ${p.deliveryType}`
        .toLowerCase()
        .includes(trimmedQuery);
    });
  }, [trimmedQuery, onlyWishlist, wishlist]);

  const filteredTownshipServices = useMemo(() => {
    return TOWNSHIP_SERVICES.filter((s) => {
      const cardId = `ts-${s.id}`;
      if (onlyWishlist && !wishlist.includes(cardId)) return false;
      if (townshipFilter !== "all" && getTownshipFilterGroup(s.id) !== townshipFilter) {
        return false;
      }
      if (!trimmedQuery) return true;
      return `${s.title} ${s.items.join(" ")} township`
        .toLowerCase()
        .includes(trimmedQuery);
    });
  }, [townshipFilter, onlyWishlist, wishlist, trimmedQuery]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredTownshipServices.length / PAGE_SIZE),
  );
  const safePage = Math.min(currentPage, totalPages);
  const paginatedServices = filteredTownshipServices.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );

  const matchedDirectAssets = useMemo(() => {
    if (!trimmedQuery || trimmedQuery.length < 2 || !assets) return [];
    const results: Array<{ group: AssetGroupId; item: AssetItem }> = [];
    for (const [group, data] of Object.entries(assets)) {
      for (const item of data.items) {
        if (
          item.n.toLowerCase().includes(trimmedQuery) ||
          item.c.toLowerCase().includes(trimmedQuery)
        ) {
          results.push({ group: group as AssetGroupId, item });
          if (results.length >= 9) return results;
        }
      }
    }
    return results;
  }, [trimmedQuery, assets]);

  const openGallery = (
    link: GalleryLink,
    related?: GalleryLink[],
    sourceService?: TownshipServiceCategory,
  ) => {
    setGalleryState({
      isOpen: true,
      title: link.label,
      group: link.group,
      sub: link.sub,
      related,
      sourceService,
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
      const idx = prev.findIndex((e) => !e.packId && e.item.p === item.p);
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

  const handleToggleAllCategory = (
    packId: string,
    group: AssetGroupId,
    label: string,
    sub: string,
    sampleThumb: string,
    count: number,
  ) => {
    setSelectedAssets((prev) => {
      if (prev.some((e) => e.packId === packId)) {
        return prev.filter((e) => e.packId !== packId);
      }
      const nextEntry: SelectedAssetEntry = {
        group,
        packId,
        item: {
          p: sampleThumb,
          n: sub !== "Semua" ? `Semua ${label} (${sub})` : `Semua ${label}`,
          c: "ALL",
          s: sub,
        },
        quantity: count,
        modeLabel: `All ${count.toLocaleString("id-ID")} Item`,
      };
      return [...prev, nextEntry];
    });
  };

  const handleRemoveAsset = (pathOrPackId: string) => {
    setSelectedAssets((prev) =>
      prev.filter((e) => (e.packId ?? e.item.p) !== pathOrPackId),
    );
  };

  const handleUpdateAssetQty = (path: string, nextQuantity: number) => {
    setSelectedAssets((prev) =>
      prev.flatMap((entry) => {
        if (entry.packId || entry.item.p !== path) return [entry];
        if (nextQuantity <= 0) return [];
        return [{ ...entry, quantity: nextQuantity, modeLabel: undefined }];
      }),
    );
  };

  const handleUpdateDraftQty = (id: string, nextQuantity: number) => {
    setDraftItems((prev) =>
      prev.flatMap((item) => {
        if (item.id !== id) return [item];
        if (nextQuantity <= 0) return [];
        return [{ ...item, quantity: nextQuantity }];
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

  const scrollToDigital = () => {
    setActiveBottomTab("digital");
    digitalRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const scrollToTownship = () => {
    setActiveBottomTab("township");
    catalogRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleGoHome = () => {
    setActiveBottomTab("home");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const cartTotalCount = draftItems.length + selectedAssets.length;

  return (
    <div className="min-h-dvh bg-[#ECEEE7]">
      <div className="mx-auto min-h-dvh w-full max-w-[460px] overflow-x-clip bg-[#F6F6F2] pb-24 text-[#1B2019]">
        <RemotionScrollBar />

        <header className="sticky top-0 z-30 border-b border-[#E5E6DF] bg-[#F6F6F2]/95 px-4 py-2.5 backdrop-blur-sm">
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

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setOnlyWishlist((v) => !v);
                  setCurrentPage(1);
                }}
                aria-label="Produk favorit"
                className={`relative flex h-9 w-9 items-center justify-center rounded-full border transition-colors active:scale-95 ${
                  onlyWishlist
                    ? "border-[#2F4F24] bg-[#E4EDE0] text-[#243F1B]"
                    : "border-[#E0E2D9] bg-white text-[#373D35]"
                }`}
              >
                <Heart
                  className={`h-4 w-4 ${onlyWishlist ? "fill-[#2F4F24]" : ""}`}
                />
                {wishlist.length > 0 && (
                  <span className="tabular-nums absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#2F4F24] px-1 text-[9px] font-bold text-white">
                    {wishlist.length}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setDrawerMode("orders")}
                className="relative inline-flex h-9 items-center gap-1.5 rounded-full border border-[#E0E2D9] bg-white px-3 text-xs font-semibold text-[#1B2019] active:scale-95"
              >
                <ReceiptText className="h-3.5 w-3.5 text-[#2F4F24]" />
                <span>Invoice</span>
                {orders.length > 0 && (
                  <span className="tabular-nums rounded-full bg-[#E4EDE0] px-1.5 py-0.5 text-[10px] font-bold text-[#243F1B]">
                    {orders.length}
                  </span>
                )}
              </button>
            </div>
          </div>
        </header>

        <main className="px-4 pt-3.5">
          {/* Hero */}
          <section aria-label="Beranda Pevita Store">
            <KineticTypewriter
              phrases={HERO_PHRASES}
              className="mono-font text-[11px] font-medium text-[#575D54]"
            />

            <KineticChars
              as="h1"
              immediate
              delay={0.05}
              stagger={0.08}
              text="Sewa Workspace &"
              italicText="Item Pilihan."
              className="display-font mt-1 text-[27px] font-extrabold leading-[1.08] tracking-tight text-[#1B2019]"
              triggerKey="hero-headline"
            />

            <KineticWordStream
              as="p"
              immediate
              delay={0.18}
              stagger={0.04}
              className="mt-1.5 text-xs leading-relaxed text-[#575D54]"
              text="Sewa Pevita Workspace, koleksi Script GG, dan 2.574 item visual Township dalam satu alur order cepat."
              triggerKey="hero-sub"
            />

            <KineticMediaReveal immediate delay={0.12} className="mt-3">
              <div className="relative aspect-[16/9] w-full overflow-hidden rounded-2xl border border-[#DFDFD6] bg-white">
                <img
                  src="/images/pevita-hero-brand.webp"
                  alt="Pevita Store Showcase"
                  className="h-full w-full object-cover"
                />
              </div>
            </KineticMediaReveal>
          </section>

          {/* Search Bar */}
          <section className="mt-4" aria-label="Pencarian cepat">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7A8076]" />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => {
                  setSearchInput(e.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Cari coin, dekorasi, workspace, script..."
                className="h-11 w-full rounded-full border border-[#D8DBD1] bg-white pl-10 pr-10 text-xs text-[#1B2019] placeholder:text-[#888E84] focus:border-[#2F4F24] focus:outline-none"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchInput("");
                    setCurrentPage(1);
                  }}
                  aria-label="Hapus pencarian"
                  className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-[#F1F1EC] text-[#4E544C]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {matchedDirectAssets.length > 0 && (
              <div className="mt-3 rounded-2xl border border-[#D6DFCE] bg-white p-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-[#243F1B]">
                    Item Visual Cocok ({matchedDirectAssets.length})
                  </span>
                  <span className="text-[10.5px] text-[#62685F]">
                    Ketuk atur qty
                  </span>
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
                        className={`relative flex flex-col items-center rounded-xl border bg-[#F6F6F2] p-1.5 text-center transition-colors active:scale-[0.98] ${
                          entry
                            ? "border-[#2F4F24] ring-1 ring-[#2F4F24]/25"
                            : "border-[#E5E6DF]"
                        }`}
                      >
                        {entry && (
                          <span className="tabular-nums absolute right-1 top-1 z-10 rounded-full bg-[#2F4F24] px-1.5 py-0.5 text-[9px] font-bold text-white">
                            {entry.modeLabel ?? `×${entry.quantity.toLocaleString("id-ID")}`}
                          </span>
                        )}
                        <div className="relative aspect-square w-full overflow-hidden rounded-lg bg-white">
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
          </section>

          {/* Section 1: Sewa App & Script GG */}
          <section
            ref={digitalRef}
            className="mt-6 scroll-mt-16"
            aria-label="Sewa App dan Script GG"
          >
            <div className="flex items-end justify-between gap-2">
              <div>
                <KineticChars
                  as="h2"
                  text="Sewa App &"
                  italicText="Script GG"
                  className="display-font text-lg font-extrabold tracking-tight text-[#1B2019]"
                  triggerKey="sec-digital"
                />
                <p className="text-[11px] text-[#62685F]">
                  Harga tetap per durasi atau paket siap pakai
                </p>
              </div>
              <span className="tabular-nums shrink-0 rounded-full bg-[#E4EDE0] px-2.5 py-0.5 text-[10.5px] font-bold text-[#243F1B]">
                {filteredDigitalProducts.length} Paket
              </span>
            </div>

            {filteredDigitalProducts.length === 0 ? (
              <div className="mt-2.5 rounded-2xl border border-[#E5E6DF] bg-white p-4 text-center text-xs text-[#62685F]">
                Tidak ada paket Sewa App atau Script GG yang cocok.
              </div>
            ) : (
              <div className="mt-2.5 space-y-2">
                {filteredDigitalProducts.map((product) => {
                  const isSaved = wishlist.includes(product.id);
                  return (
                    <div
                      key={product.id}
                      className="flex items-center gap-3 rounded-2xl border border-[#E5E6DF] bg-white p-2.5 transition-colors active:bg-[#F9FAF6]"
                    >
                      <button
                        type="button"
                        onClick={() => setActiveDigitalModal(product)}
                        className="flex min-w-0 flex-1 items-center gap-3 text-left"
                      >
                        <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-[#F1F1EC]">
                          <img
                            src={product.image}
                            alt={product.name}
                            loading="lazy"
                            className="absolute inset-0 m-auto max-h-[78%] max-w-[78%] object-contain"
                          />
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="rounded-full bg-[#E4EDE0] px-2 py-0.5 text-[9.5px] font-bold text-[#243F1B]">
                              {product.category === "workspace"
                                ? "Sewa App"
                                : "Script GG"}
                            </span>
                            {product.badge && (
                              <span className="truncate text-[10px] font-medium text-[#62685F]">
                                {product.badge}
                              </span>
                            )}
                          </div>
                          <h3 className="mt-0.5 truncate text-[13px] font-bold text-[#1B2019]">
                            {product.name}
                          </h3>
                          <p className="truncate text-[11px] text-[#62685F]">
                            {product.deliveryType}
                          </p>
                        </div>

                        <div className="shrink-0 text-right tabular-nums">
                          <span className="block text-[13px] font-extrabold text-[#2F4F24]">
                            {formatRupiah(product.price)}
                          </span>
                          {product.originalPrice && (
                            <span className="block text-[10px] text-[#888E84] line-through">
                              {formatRupiah(product.originalPrice)}
                            </span>
                          )}
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleToggleWishlist(product.id)}
                        aria-label={isSaved ? "Hapus favorit" : "Simpan favorit"}
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F6F6F2] text-[#373D35] active:scale-95"
                      >
                        <Heart
                          className={`h-4 w-4 ${
                            isSaved
                              ? "fill-[#2F4F24] text-[#2F4F24]"
                              : "text-[#62685F]"
                          }`}
                        />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Section 2: Layanan & Aset Township */}
          <section
            ref={catalogRef}
            className="mt-7 scroll-mt-16"
            aria-label="Layanan dan Aset Township"
          >
            <div className="flex items-end justify-between gap-2">
              <div>
                <KineticChars
                  as="h2"
                  text="Layanan &"
                  italicText="Aset Township"
                  className="display-font text-lg font-extrabold tracking-tight text-[#1B2019]"
                  triggerKey="sec-township"
                />
                <p className="text-[11px] text-[#62685F]">
                  Ketuk kategori untuk pilih item, gambar &amp; atur qty
                </p>
              </div>
              <span className="tabular-nums shrink-0 rounded-full bg-white border border-[#E0E2D9] px-2.5 py-0.5 text-[10.5px] font-bold text-[#1B2019]">
                {filteredTownshipServices.length} Kategori
              </span>
            </div>

            <div className="mt-3 w-full overflow-hidden">
              <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
                {[
                  {
                    id: "all" as const,
                    label: "Semua",
                    count: TOWNSHIP_SERVICES.length,
                  },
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
                ].map((tab) => {
                  const active = townshipFilter === tab.id && !onlyWishlist;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        setTownshipFilter(tab.id);
                        setOnlyWishlist(false);
                        setCurrentPage(1);
                      }}
                      className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-colors ${
                        active
                          ? "bg-[#2F4F24] text-white"
                          : "border border-[#E2E4DC] bg-white text-[#4E544C]"
                      }`}
                    >
                      <span>{tab.label}</span>
                      <span
                        className={`tabular-nums rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                          active
                            ? "bg-white/20 text-white"
                            : "bg-[#F1F1EC] text-[#62685F]"
                        }`}
                      >
                        {tab.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-3">
              {paginatedServices.length === 0 ? (
                <div className="rounded-2xl border border-[#E5E6DF] bg-white p-6 text-center">
                  <p className="text-xs font-bold text-[#1B2019]">
                    Kategori tidak ditemukan
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setTownshipFilter("all");
                      setOnlyWishlist(false);
                      setSearchInput("");
                      setCurrentPage(1);
                    }}
                    className="mt-2 text-xs font-semibold text-[#2F4F24] underline"
                  >
                    Reset Filter
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  {paginatedServices.map((service, idx) => {
                    const cardId = `ts-${service.id}`;
                    const isSaved = wishlist.includes(cardId);
                    const primaryGallery = service.galleries?.[0];
                    const openServiceCard = () => {
                      if (primaryGallery) {
                        openGallery(primaryGallery, service.galleries, service);
                      } else {
                        setActiveServiceModal(service);
                      }
                    };

                    return (
                      <KineticSequenceItem
                        key={service.id}
                        index={idx}
                        immediate={idx < 4}
                        triggerKey={`svc-${service.id}-${safePage}`}
                      >
                        <article className="flex h-full min-w-0 flex-col rounded-2xl border border-[#E5E6DF] bg-white p-2.5">
                          <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-[#F3F4EF]">
                            <button
                              type="button"
                              onClick={openServiceCard}
                              className="relative block h-full w-full"
                              aria-label={`Buka ${service.title}`}
                            >
                              <img
                                src={service.thumb}
                                alt={service.title}
                                loading="lazy"
                                className="absolute inset-0 m-auto max-h-[80%] max-w-[80%] object-contain"
                              />
                            </button>

                            <span className="tabular-nums absolute left-1.5 top-1.5 rounded-full bg-white/95 px-2 py-0.5 text-[10px] font-semibold text-[#243F1B]">
                              {primaryGallery
                                ? `${service.items.length} · Foto`
                                : `${service.items.length} Item`}
                            </span>

                            <button
                              type="button"
                              onClick={() => handleToggleWishlist(cardId)}
                              aria-label={isSaved ? "Hapus favorit" : "Simpan favorit"}
                              className="absolute right-1 top-1 flex h-8 w-8 items-center justify-center rounded-full bg-white/95 text-[#373D35] active:scale-95"
                            >
                              <Heart
                                className={`h-3.5 w-3.5 ${
                                  isSaved
                                    ? "fill-[#2F4F24] text-[#2F4F24]"
                                    : "text-[#62685F]"
                                }`}
                              />
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={openServiceCard}
                            className="mt-2.5 flex min-w-0 flex-1 flex-col justify-between text-left"
                          >
                            <div>
                              <h3 className="line-clamp-1 text-[13px] font-bold text-[#1B2019]">
                                {service.title}
                              </h3>
                              <p className="mt-0.5 line-clamp-1 text-[11px] text-[#62685F]">
                                {service.items.slice(0, 2).join(", ")}
                              </p>
                            </div>

                            <div className="mt-2.5 flex items-center justify-between border-t border-[#F1F1EC] pt-2">
                              <span className="text-[11px] font-semibold text-[#2F4F24]">
                                {primaryGallery ? "Lihat & Pilih" : "Pilih Item"}
                              </span>
                              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#E4EDE0] text-[#2F4F24]">
                                <ArrowRight className="h-3 w-3" />
                              </span>
                            </div>
                          </button>
                        </article>
                      </KineticSequenceItem>
                    );
                  })}
                </div>
              )}

              {totalPages > 1 && (
                <div className="mt-4 flex items-center justify-between rounded-2xl border border-[#E5E6DF] bg-white px-2.5 py-2">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    className="inline-flex h-9 items-center gap-1 rounded-full px-2.5 text-xs font-semibold text-[#4E544C] disabled:opacity-40"
                  >
                    <ChevronLeft className="h-4 w-4" />
                    Prev
                  </button>

                  <div className="flex items-center gap-1">
                    {Array.from({ length: totalPages }, (_, idx) => idx + 1).map(
                      (page) => (
                        <button
                          key={page}
                          type="button"
                          onClick={() => setCurrentPage(page)}
                          className={`tabular-nums flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold transition-colors ${
                            page === safePage
                              ? "bg-[#2F4F24] text-white"
                              : "text-[#62685F]"
                          }`}
                        >
                          {page}
                        </button>
                      ),
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() =>
                      setCurrentPage((p) => Math.min(totalPages, p + 1))
                    }
                    className="inline-flex h-9 items-center gap-1 rounded-full px-2.5 text-xs font-semibold text-[#4E544C] disabled:opacity-40"
                  >
                    Next
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </div>
          </section>

          {/* Compact WhatsApp Help & Footer */}
          <section className="mt-7" aria-label="Bantuan admin">
            <div className="flex items-center justify-between gap-3 rounded-2xl bg-[#2F4F24] p-4 text-white">
              <div className="min-w-0">
                <p className="text-[13px] font-bold">Butuh bantuan pilih item?</p>
                <p className="mt-0.5 text-[11px] text-white/80">
                  Admin aktif {STORE_CONFIG.supportHours}
                </p>
              </div>
              <a
                href={`https://wa.me/${STORE_CONFIG.whatsappNumber}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-white px-3.5 text-xs font-bold text-[#2F4F24] active:scale-95"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                <span>WhatsApp</span>
              </a>
            </div>
          </section>

          <footer className="mt-6 border-t border-[#E0E2D9] pt-4 pb-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#62685F]">
              <span>
                © {new Date().getFullYear()} {STORE_CONFIG.brandName} ·{" "}
                {STORE_CONFIG.domain}
              </span>
              <a
                href="https://pevitaworkspace.my.id"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#2F4F24] underline underline-offset-2"
              >
                Portal Utama
              </a>
            </div>
          </footer>
        </main>

        <nav
          aria-label="Navigasi bawah"
          className="fixed bottom-0 left-1/2 z-30 grid w-full max-w-[460px] -translate-x-1/2 grid-cols-4 border-t border-[#E5E6DF] bg-white/95 pt-1.5 pb-[max(0.45rem,env(safe-area-inset-bottom))] backdrop-blur-sm"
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
            onClick={scrollToDigital}
            className={`flex flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-bold ${
              activeBottomTab === "digital" ? "text-[#2F4F24]" : "text-[#62685F]"
            }`}
          >
            <Layers className="h-4 w-4" />
            <span>Sewa &amp; Script</span>
          </button>

          <button
            type="button"
            onClick={scrollToTownship}
            className={`flex flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-bold ${
              activeBottomTab === "township"
                ? "text-[#2F4F24]"
                : "text-[#62685F]"
            }`}
          >
            <LayoutGrid className="h-4 w-4" />
            <span>Township</span>
          </button>

          <button
            type="button"
            onClick={() => setDrawerMode("cart")}
            className="relative flex flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-bold text-[#62685F]"
          >
            <span className="relative">
              <ShoppingBag className="h-4 w-4" />
              {cartTotalCount > 0 && (
                <span className="tabular-nums absolute -right-2.5 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#2F4F24] px-1 text-[9px] font-bold text-white">
                  {cartTotalCount}
                </span>
              )}
            </span>
            <span>Keranjang</span>
          </button>
        </nav>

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
          onToggleAllCategory={handleToggleAllCategory}
          onOpenOptions={
            galleryState.sourceService
              ? () => {
                  const svc = galleryState.sourceService!;
                  setGalleryState((s) => ({ ...s, isOpen: false }));
                  setActiveServiceModal(svc);
                }
              : undefined
          }
          onRemoveAsset={handleRemoveAsset}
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
            const svc = activeServiceModal ?? undefined;
            setActiveServiceModal(null);
            openGallery(link, allLinks, svc);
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
          onRemoveAsset={handleRemoveAsset}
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
