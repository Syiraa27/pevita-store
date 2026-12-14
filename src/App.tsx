import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Heart,
  Layers,
  LayoutGrid,
  MessageCircle,
  Moon,
  ReceiptText,
  RotateCw,
  Search,
  ShoppingBag,
  Sun,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { AmbientPlexus } from "./components/AmbientMotion";
import { CartOrderView } from "./components/CartOrderView";
import { CategoryDetailView } from "./components/CategoryDetailView";
import { DigitalProductView } from "./components/DigitalProductView";
import { ItemDetailView, type ItemDetailTarget } from "./components/ItemDetailView";
import { PullToRefreshScroll } from "./components/PullToRefresh";
import {
  BlueprintBackdrop,
  KineticChars,
  KineticMediaReveal,
  KineticSequenceItem,
  KineticTypewriter,
  KineticWordStream,
  RemotionScrollBar,
  TiltCard,
} from "./components/KineticText";
import { STORE_CONFIG } from "./config/store";
import { WORKSPACE_AND_SCRIPT_PRODUCTS } from "./data/products";
import {
  TOWNSHIP_SERVICES,
  getServiceOptionThumb,
} from "./data/townshipServices";
import type {
  AssetGroupId,
  AssetItem,
  DigitalProduct,
  OrderDraftItem,
  OrderRecord,
  SelectedAssetEntry,
  TownshipAssetMap,
  TownshipServiceCategory,
} from "./types/store";
import { formatRupiah } from "./utils/format";

type TownshipFilterGroup = "all" | "item" | "kota" | "profil" | "jasa";

type ActiveView =
  | null
  | { type: "category"; id: string }
  | { type: "gallery"; group: AssetGroupId; label: string; sub?: string }
  | {
      type: "item";
      kind: "asset";
      group: AssetGroupId;
      itemPath: string;
      categoryTitle: string;
    }
  | {
      type: "item";
      kind: "serviceOption";
      serviceId: string;
      optionLabel: string;
    }
  | { type: "digital"; id: string }
  | { type: "cart" }
  | { type: "orders" };

const TOWNSHIP_ITEM_IDS = new Set([
  "dompet",
  "golden-pass",
  "kupon",
  "laboratorium",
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
]);
const TOWNSHIP_PROFIL_IDS = new Set([
  "profil",
  "perks-buff",
  "statistik",
  "coop-frame",
  "achievement-hall",
  "spesial",
]);

function getTownshipFilterGroup(id: string): TownshipFilterGroup {
  if (TOWNSHIP_ITEM_IDS.has(id)) return "item";
  if (TOWNSHIP_KOTA_IDS.has(id)) return "kota";
  if (TOWNSHIP_PROFIL_IDS.has(id)) return "profil";
  return "jasa";
}

function getViewFromHash(): ActiveView {
  const hash = window.location.hash || "";
  const mCat = hash.match(/^#kategori\/([a-z0-9-]+)$/);
  if (mCat && TOWNSHIP_SERVICES.some((s) => s.id === mCat[1])) {
    return { type: "category", id: mCat[1] };
  }
  const mGal = hash.match(/^#galeri\/([a-z_]+)(?:\/(.+))?$/);
  if (mGal) {
    return {
      type: "gallery",
      group: mGal[1] as AssetGroupId,
      label: decodeURIComponent(mGal[2] || mGal[1]),
    };
  }
  const mItemAsset = hash.match(/^#item\/asset\/([a-z_]+)\/([^/]+)\/(.+)$/);
  if (mItemAsset) {
    return {
      type: "item",
      kind: "asset",
      group: mItemAsset[1] as AssetGroupId,
      categoryTitle: decodeURIComponent(mItemAsset[2]),
      itemPath: decodeURIComponent(mItemAsset[3]),
    };
  }
  const mItemOpt = hash.match(/^#item\/opt\/([a-z0-9-]+)\/(.+)$/);
  if (mItemOpt && TOWNSHIP_SERVICES.some((s) => s.id === mItemOpt[1])) {
    return {
      type: "item",
      kind: "serviceOption",
      serviceId: mItemOpt[1],
      optionLabel: decodeURIComponent(mItemOpt[2]),
    };
  }
  const mDig = hash.match(/^#produk\/([a-z0-9-]+)$/);
  if (mDig && WORKSPACE_AND_SCRIPT_PRODUCTS.some((p) => p.id === mDig[1])) {
    return { type: "digital", id: mDig[1] };
  }
  if (hash === "#keranjang") return { type: "cart" };
  if (hash === "#invoice") return { type: "orders" };
  return null;
}

const DRAFT_KEY = "pevita_draft_v2";
const ASSETS_SEL_KEY = "pevita_selected_assets_v3";
const ORDERS_KEY = "pevita_orders_v2";
const WISHLIST_KEY = "pevita_wishlist_v3";
const THEME_KEY = "pevita_theme_v1";
const PAGE_SIZE = 6;

const HERO_PHRASES = [
  "Township · 2.574 Aset Gambar",
  "Sewa Aplikasi Pevita Workspace",
  "Koleksi Script GG & Add-on",
  "Order Cepat via WhatsApp",
];

export function App() {
  const [theme, setTheme] = useState<"light" | "dark">(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      return saved === "dark" ? "dark" : "light";
    } catch {
      return "light";
    }
  });

  const [activeView, setActiveView] = useState<ActiveView>(() => getViewFromHash());
  const [lastCategoryView, setLastCategoryView] = useState<ActiveView>(null);
  const [routeOverlay, setRouteOverlay] = useState<{
    tick: number;
    label: string;
  } | null>(null);

  const [townshipFilter, setTownshipFilter] = useState<TownshipFilterGroup>("all");
  const [onlyWishlist, setOnlyWishlist] = useState(false);
  const [searchInput, setSearchInput] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [manualRefreshing, setManualRefreshing] = useState(false);

  const [assets, setAssets] = useState<TownshipAssetMap | null>(null);
  const [loadingAssets, setLoadingAssets] = useState(false);

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const heroRef = useRef<HTMLElement | null>(null);
  const digitalRef = useRef<HTMLElement | null>(null);
  const catalogRef = useRef<HTMLElement | null>(null);
  const routeSwapTimerRef = useRef<number | null>(null);
  const routeEndTimerRef = useRef<number | null>(null);
  const routeTickRef = useRef(0);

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
    document.documentElement.setAttribute("data-theme", theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute("content", theme === "dark" ? "#1B2034" : "#F7F4EE");
    }
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    const syncHash = () => {
      setActiveView(getViewFromHash());
    };
    window.addEventListener("hashchange", syncHash);
    window.addEventListener("popstate", syncHash);
    return () => {
      window.removeEventListener("hashchange", syncHash);
      window.removeEventListener("popstate", syncHash);
    };
  }, []);

  useEffect(() => {
    if (activeView?.type === "category" || activeView?.type === "gallery") {
      setLastCategoryView(activeView);
    }
    if (activeView) {
      scrollContainerRef.current?.scrollTo({ top: 0, left: 0, behavior: "auto" });
    }
  }, [activeView]);

  useEffect(() => {
    return () => {
      if (routeSwapTimerRef.current) clearTimeout(routeSwapTimerRef.current);
      if (routeEndTimerRef.current) clearTimeout(routeEndTimerRef.current);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoadingAssets(true);
    fetch("/data/townshipAssets.json")
      .then((res) => res.json())
      .then((data: TownshipAssetMap) => {
        if (!cancelled) setAssets(data);
      })
      .catch(() => {
        // ignore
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

  const runFrostedTransition = useCallback(
    (label: string, onMidSwap: () => void) => {
      if (routeSwapTimerRef.current) clearTimeout(routeSwapTimerRef.current);
      if (routeEndTimerRef.current) clearTimeout(routeEndTimerRef.current);
      routeTickRef.current += 1;
      setRouteOverlay({ tick: routeTickRef.current, label });

      routeSwapTimerRef.current = window.setTimeout(() => {
        onMidSwap();
      }, 150);

      routeEndTimerRef.current = window.setTimeout(() => {
        setRouteOverlay(null);
      }, 390);
    },
    [],
  );

  const navigateWithVeil = useCallback(
    (label: string, targetHash: string, nextView: ActiveView) => {
      runFrostedTransition(label, () => {
        scrollContainerRef.current?.scrollTo({ top: 0, left: 0, behavior: "auto" });
        if (window.location.hash !== targetHash) {
          window.location.hash = targetHash;
        } else {
          setActiveView(nextView);
        }
      });
    },
    [runFrostedTransition],
  );

  const backToHome = useCallback(
    (sectionId?: string) => {
      const label =
        sectionId === "sewa"
          ? "Sewa & Script"
          : sectionId === "township"
            ? "Katalog Township"
            : "Beranda Pevita";
      runFrostedTransition(label, () => {
        setActiveView(null);
        const hash = sectionId ? `#${sectionId}` : "#top";
        if (window.history?.replaceState) {
          window.history.replaceState(null, "", hash);
        } else {
          window.location.hash = hash;
        }
        requestAnimationFrame(() => {
          if (sectionId === "sewa" && digitalRef.current) {
            digitalRef.current.scrollIntoView({ behavior: "auto" });
          } else if (sectionId === "township" && catalogRef.current) {
            catalogRef.current.scrollIntoView({ behavior: "auto" });
          } else {
            scrollContainerRef.current?.scrollTo({ top: 0, behavior: "auto" });
          }
        });
      });
    },
    [runFrostedTransition],
  );

  const handleManualRefresh = () => {
    setManualRefreshing(true);
    window.setTimeout(() => {
      window.location.reload();
    }, 180);
  };

  const backFromItemDetail = useCallback(() => {
    if (lastCategoryView?.type === "category") {
      const svc = TOWNSHIP_SERVICES.find((s) => s.id === lastCategoryView.id);
      navigateWithVeil(
        svc?.title ?? "Kategori",
        `#kategori/${lastCategoryView.id}`,
        lastCategoryView,
      );
      return;
    }
    if (lastCategoryView?.type === "gallery") {
      navigateWithVeil(
        lastCategoryView.label,
        `#galeri/${lastCategoryView.group}/${encodeURIComponent(lastCategoryView.label)}`,
        lastCategoryView,
      );
      return;
    }
    backToHome("township");
  }, [lastCategoryView, navigateWithVeil, backToHome]);

  const handleToggleTheme = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      const nextTheme = theme === "light" ? "dark" : "light";
      const reduceMotion =
        typeof window !== "undefined" &&
        window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

      const doc = document as Document & {
        startViewTransition?: (cb: () => void) => { ready: Promise<void> };
      };

      if (typeof doc.startViewTransition !== "function" || reduceMotion) {
        setTheme(nextTheme);
        return;
      }

      const rect = e.currentTarget.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const endRadius = Math.hypot(
        Math.max(cx, window.innerWidth - cx),
        Math.max(cy, window.innerHeight - cy),
      );

      const transition = doc.startViewTransition(() => {
        flushSync(() => {
          setTheme(nextTheme);
        });
        document.documentElement.setAttribute("data-theme", nextTheme);
      });

      transition.ready
        .then(() => {
          document.documentElement.animate(
            {
              clipPath: [
                `circle(0px at ${cx}px ${cy}px)`,
                `circle(${endRadius}px at ${cx}px ${cy}px)`,
              ],
            },
            {
              duration: 500,
              easing: "cubic-bezier(0.22, 1, 0.36, 1)",
              pseudoElement: "::view-transition-new(root)",
            },
          );
        })
        .catch(() => {});
    },
    [theme],
  );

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
      if (
        townshipFilter !== "all" &&
        getTownshipFilterGroup(s.id) !== townshipFilter
      ) {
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

  const handleSaveServiceItemQty = (
    service: TownshipServiceCategory,
    itemLabel: string,
    quantity: number,
  ) => {
    const itemId = `ts-${service.id}-${itemLabel}`;
    setDraftItems((prev) => {
      const idx = prev.findIndex((d) => d.id === itemId);
      const entry: OrderDraftItem = {
        id: itemId,
        title: service.title,
        subtitle: itemLabel,
        image: getServiceOptionThumb(service, itemLabel),
        quantity: Math.max(1, quantity),
      };
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = entry;
        return copy;
      }
      return [...prev, entry];
    });
  };

  const handleToggleAllServiceItems = (service: TownshipServiceCategory) => {
    setDraftItems((prev) => {
      const allMarked = service.items.every((label) =>
        prev.some((d) => d.id === `ts-${service.id}-${label}`),
      );
      if (allMarked) {
        return prev.filter((d) => !d.id.startsWith(`ts-${service.id}-`));
      }
      const existingIds = new Set(prev.map((d) => d.id));
      const additions: OrderDraftItem[] = service.items
        .filter((label) => !existingIds.has(`ts-${service.id}-${label}`))
        .map((label) => ({
          id: `ts-${service.id}-${label}`,
          title: service.title,
          subtitle: label,
          image: getServiceOptionThumb(service, label),
          quantity: 1,
        }));
      return [...prev, ...additions];
    });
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

  const cartTotalCount = draftItems.length + selectedAssets.length;

  const activeCategoryService =
    activeView?.type === "category"
      ? TOWNSHIP_SERVICES.find((s) => s.id === activeView.id) ?? null
      : null;

  const activeDigitalProduct: DigitalProduct | null =
    activeView?.type === "digital"
      ? WORKSPACE_AND_SCRIPT_PRODUCTS.find((p) => p.id === activeView.id) ?? null
      : null;

  // Build resolved ItemDetailTarget for full-page #item/... route
  let resolvedItemTarget: ItemDetailTarget | null = null;
  let resolvedInitialQty = 1;
  let resolvedInCart = false;
  let relatedAssetsForItem: AssetItem[] = [];
  let relatedOptionsForItem: string[] = [];

  if (activeView?.type === "item") {
    if (activeView.kind === "asset") {
      const foundItem = assets?.[activeView.group]?.items.find(
        (i) => i.p === activeView.itemPath,
      );
      if (foundItem) {
        resolvedItemTarget = {
          kind: "asset",
          group: activeView.group,
          item: foundItem,
          categoryTitle: activeView.categoryTitle,
        };
        const existing = selectedEntryByPath.get(foundItem.p);
        resolvedInCart = Boolean(existing);
        resolvedInitialQty = existing?.quantity ?? 1;
        relatedAssetsForItem = (assets?.[activeView.group]?.items ?? [])
          .filter((i) => i.p !== foundItem.p)
          .slice(0, 6);
      }
    } else {
      const foundSvc = TOWNSHIP_SERVICES.find(
        (s) => s.id === activeView.serviceId,
      );
      if (foundSvc) {
        resolvedItemTarget = {
          kind: "serviceOption",
          categoryTitle: foundSvc.title,
          service: foundSvc,
          optionLabel: activeView.optionLabel,
        };
        const draftId = `ts-${foundSvc.id}-${activeView.optionLabel}`;
        const existing = draftItems.find((d) => d.id === draftId);
        resolvedInCart = Boolean(existing);
        resolvedInitialQty = existing?.quantity ?? 1;
        relatedOptionsForItem = foundSvc.items
          .filter((o) => o !== activeView.optionLabel)
          .slice(0, 6);
      }
    }
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="fixed inset-0 flex justify-center overflow-hidden bg-[var(--bg)] text-[var(--ink-body)]">
        <div className="relative flex h-full w-full max-w-[460px] flex-col overflow-hidden">
          <RemotionScrollBar containerRef={scrollContainerRef} />

          {/* Locked Top Editorial Pill Header (Chrome toolbar stays consistent everywhere) */}
          <header className="relative z-20 shrink-0 px-3 pt-2.5 pb-1.5">
            <div className="ed-pill-nav flex items-center justify-between gap-1.5 rounded-full px-2.5 py-1.5">
              <button
                type="button"
                onClick={() => {
                  if (activeView) {
                    backToHome();
                  } else {
                    scrollContainerRef.current?.scrollTo({
                      top: 0,
                      behavior: "smooth",
                    });
                  }
                }}
                className="flex min-w-0 items-center gap-1.5 pl-1.5 text-left"
              >
                <span className="display-font text-[15px] font-extrabold tracking-tight text-[var(--ink)]">
                  pevita
                </span>
                <span className="mono-font rounded-full bg-[var(--lime)] px-2 py-0.5 text-[9.5px] font-semibold text-[var(--lime-ink)]">
                  store
                </span>
              </button>

              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={handleManualRefresh}
                  aria-label="Muat ulang halaman"
                  title="Refresh halaman"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--bg)] text-[var(--ink)] active:scale-95"
                >
                  <RotateCw
                    className={`h-3.5 w-3.5 ${manualRefreshing ? "animate-spin" : ""}`}
                  />
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (activeView) {
                      backToHome("township");
                    } else {
                      setOnlyWishlist((v) => !v);
                      setCurrentPage(1);
                    }
                  }}
                  aria-label="Produk favorit"
                  className={`relative flex h-8 w-8 items-center justify-center rounded-full border transition-transform active:scale-95 ${
                    onlyWishlist && !activeView
                      ? "border-[var(--cobalt)] bg-[var(--lime)] text-[var(--lime-ink)]"
                      : "border-[var(--border)] bg-[var(--bg)] text-[var(--ink)]"
                  }`}
                >
                  <Heart
                    className={`h-3.5 w-3.5 ${onlyWishlist && !activeView ? "fill-current" : ""}`}
                  />
                  {wishlist.length > 0 && (
                    <span className="tabular-nums absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--cobalt)] px-1 text-[8.5px] font-bold text-[var(--cobalt-ink)]">
                      {wishlist.length}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={(e) => handleToggleTheme(e)}
                  aria-label={
                    theme === "light"
                      ? "Ganti ke tema gelap"
                      : "Ganti ke tema terang"
                  }
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--bg)] text-[var(--ink)] active:scale-95"
                >
                  {theme === "light" ? (
                    <Moon className="h-3.5 w-3.5" />
                  ) : (
                    <Sun className="h-3.5 w-3.5" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() =>
                    navigateWithVeil("Riwayat Invoice", "#invoice", {
                      type: "orders",
                    })
                  }
                  aria-label="Riwayat Invoice"
                  className="relative flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--bg)] text-[var(--ink)] active:scale-95"
                >
                  <ReceiptText className="h-3.5 w-3.5" />
                  {orders.length > 0 && (
                    <span className="tabular-nums absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--cobalt)] px-1 text-[8.5px] font-bold text-[var(--cobalt-ink)]">
                      {orders.length}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() =>
                    navigateWithVeil("Keranjang Belanja", "#keranjang", {
                      type: "cart",
                    })
                  }
                  className="inline-flex h-8 items-center gap-1 rounded-full bg-[var(--lime)] px-2.5 text-[11px] font-bold text-[var(--lime-ink)] active:scale-95"
                >
                  <ShoppingBag className="h-3.5 w-3.5" />
                  <span>{cartTotalCount}</span>
                </button>
              </div>
            </div>
          </header>

          {/* Locked-Viewport Scroll Area with Custom Touch Pull-to-Refresh */}
          <PullToRefreshScroll scrollRef={scrollContainerRef}>

          {/* Hash-Routed Pages */}
          {activeView?.type === "item" && resolvedItemTarget ? (
            <ItemDetailView
              target={resolvedItemTarget}
              initialQuantity={resolvedInitialQty}
              isAlreadyInCart={resolvedInCart}
              relatedAssets={relatedAssetsForItem}
              relatedOptions={relatedOptionsForItem}
              onBack={backFromItemDetail}
              onSave={(qty) => {
                if (
                  resolvedItemTarget?.kind === "asset" &&
                  resolvedItemTarget.group &&
                  resolvedItemTarget.item
                ) {
                  handleSaveAssetQty(
                    resolvedItemTarget.group,
                    resolvedItemTarget.item,
                    qty,
                  );
                } else if (
                  resolvedItemTarget?.kind === "serviceOption" &&
                  resolvedItemTarget.service &&
                  resolvedItemTarget.optionLabel
                ) {
                  handleSaveServiceItemQty(
                    resolvedItemTarget.service,
                    resolvedItemTarget.optionLabel,
                    qty,
                  );
                }
              }}
              onRemove={() => {
                if (
                  resolvedItemTarget?.kind === "asset" &&
                  resolvedItemTarget.item
                ) {
                  handleRemoveAsset(resolvedItemTarget.item.p);
                } else if (
                  resolvedItemTarget?.kind === "serviceOption" &&
                  resolvedItemTarget.service &&
                  resolvedItemTarget.optionLabel
                ) {
                  const id = `ts-${resolvedItemTarget.service.id}-${resolvedItemTarget.optionLabel}`;
                  setDraftItems((prev) => prev.filter((item) => item.id !== id));
                }
              }}
              onSelectRelatedAsset={(rel) => {
                if (!resolvedItemTarget?.group) return;
                navigateWithVeil(
                  rel.n,
                  `#item/asset/${resolvedItemTarget.group}/${encodeURIComponent(resolvedItemTarget.categoryTitle)}/${encodeURIComponent(rel.p)}`,
                  {
                    type: "item",
                    kind: "asset",
                    group: resolvedItemTarget.group,
                    categoryTitle: resolvedItemTarget.categoryTitle,
                    itemPath: rel.p,
                  },
                );
              }}
              onSelectRelatedOption={(opt) => {
                if (!resolvedItemTarget?.service) return;
                navigateWithVeil(
                  opt,
                  `#item/opt/${resolvedItemTarget.service.id}/${encodeURIComponent(opt)}`,
                  {
                    type: "item",
                    kind: "serviceOption",
                    serviceId: resolvedItemTarget.service.id,
                    optionLabel: opt,
                  },
                );
              }}
              onOpenCart={() =>
                navigateWithVeil("Keranjang Belanja", "#keranjang", {
                  type: "cart",
                })
              }
            />
          ) : activeView?.type === "item" && !resolvedItemTarget ? (
            <div className="px-4 py-12 text-center">
              <div className="ed-card rounded-3xl p-8">
                <p className="display-font text-sm font-bold text-[var(--ink)]">
                  {loadingAssets ? "Memuat detail item..." : "Item tidak ditemukan"}
                </p>
                {!loadingAssets && (
                  <button
                    type="button"
                    onClick={backFromItemDetail}
                    className="mt-4 h-10 rounded-full bg-[var(--cobalt)] px-5 text-xs font-bold text-[var(--cobalt-ink)]"
                  >
                    Kembali
                  </button>
                )}
              </div>
            </div>
          ) : activeView?.type === "category" && activeCategoryService ? (
            <CategoryDetailView
              service={activeCategoryService}
              assets={assets}
              loadingAssets={loadingAssets}
              selectedAssets={selectedAssets}
              draftItems={draftItems}
              cartTotalCount={cartTotalCount}
              onBack={() => backToHome("township")}
              onSaveAssetQty={handleSaveAssetQty}
              onToggleAllCategory={handleToggleAllCategory}
              onRemoveAsset={handleRemoveAsset}
              onSaveServiceItemQty={handleSaveServiceItemQty}
              onRemoveDraftById={(id) =>
                setDraftItems((prev) => prev.filter((item) => item.id !== id))
              }
              onToggleAllServiceItems={handleToggleAllServiceItems}
              onOpenAssetPage={(group, item, categoryTitle) =>
                navigateWithVeil(
                  item.n,
                  `#item/asset/${group}/${encodeURIComponent(categoryTitle)}/${encodeURIComponent(item.p)}`,
                  {
                    type: "item",
                    kind: "asset",
                    group,
                    categoryTitle,
                    itemPath: item.p,
                  },
                )
              }
              onOpenServiceOptionPage={(svc, optionLabel) =>
                navigateWithVeil(
                  optionLabel,
                  `#item/opt/${svc.id}/${encodeURIComponent(optionLabel)}`,
                  {
                    type: "item",
                    kind: "serviceOption",
                    serviceId: svc.id,
                    optionLabel,
                  },
                )
              }
              onOpenCart={() =>
                navigateWithVeil("Keranjang Belanja", "#keranjang", {
                  type: "cart",
                })
              }
            />
          ) : activeView?.type === "gallery" ? (
            <CategoryDetailView
              service={null}
              directGalleryGroup={activeView.group}
              directGalleryLabel={activeView.label}
              directGallerySub={activeView.sub}
              assets={assets}
              loadingAssets={loadingAssets}
              selectedAssets={selectedAssets}
              draftItems={draftItems}
              cartTotalCount={cartTotalCount}
              onBack={() => backToHome("township")}
              onSaveAssetQty={handleSaveAssetQty}
              onToggleAllCategory={handleToggleAllCategory}
              onRemoveAsset={handleRemoveAsset}
              onSaveServiceItemQty={handleSaveServiceItemQty}
              onRemoveDraftById={(id) =>
                setDraftItems((prev) => prev.filter((item) => item.id !== id))
              }
              onToggleAllServiceItems={handleToggleAllServiceItems}
              onOpenAssetPage={(group, item, categoryTitle) =>
                navigateWithVeil(
                  item.n,
                  `#item/asset/${group}/${encodeURIComponent(categoryTitle)}/${encodeURIComponent(item.p)}`,
                  {
                    type: "item",
                    kind: "asset",
                    group,
                    categoryTitle,
                    itemPath: item.p,
                  },
                )
              }
              onOpenServiceOptionPage={(svc, optionLabel) =>
                navigateWithVeil(
                  optionLabel,
                  `#item/opt/${svc.id}/${encodeURIComponent(optionLabel)}`,
                  {
                    type: "item",
                    kind: "serviceOption",
                    serviceId: svc.id,
                    optionLabel,
                  },
                )
              }
              onOpenCart={() =>
                navigateWithVeil("Keranjang Belanja", "#keranjang", {
                  type: "cart",
                })
              }
            />
          ) : activeView?.type === "digital" && activeDigitalProduct ? (
            <DigitalProductView
              product={activeDigitalProduct}
              onBack={() => backToHome("sewa")}
              onAddDraft={(item) => {
                handleMergeDraftItems([item]);
                navigateWithVeil("Keranjang Belanja", "#keranjang", {
                  type: "cart",
                });
              }}
            />
          ) : activeView?.type === "cart" || activeView?.type === "orders" ? (
            <CartOrderView
              mode={activeView.type}
              draftItems={draftItems}
              selectedAssets={selectedAssets}
              orders={orders}
              onBack={() => backToHome("township")}
              onScrollTop={() =>
                scrollContainerRef.current?.scrollTo({
                  top: 0,
                  behavior: "smooth",
                })
              }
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
              onSwitchMode={(nextMode) =>
                navigateWithVeil(
                  nextMode === "cart" ? "Keranjang Belanja" : "Riwayat Invoice",
                  nextMode === "cart" ? "#keranjang" : "#invoice",
                  { type: nextMode },
                )
              }
            />
          ) : (
            <>
              <main className="px-4 pb-10 pt-3">
                {/* Storefront Hero with Blueprint + Plexus Atmosphere */}
                <section
                  ref={heroRef}
                  aria-label="Beranda Pevita Store"
                  className="relative overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--bg-card)]/65 p-4"
                >
                  <BlueprintBackdrop label="STOREFRONT · PEVITA SUITE" />
                  <AmbientPlexus hostRef={heroRef} />

                  <div className="relative z-10">
                    <KineticTypewriter
                      phrases={HERO_PHRASES}
                      className="mono-font text-[11px] font-medium text-[var(--ink-muted)]"
                    />

                    <KineticChars
                      as="h1"
                      immediate
                      delay={0.06}
                      stagger={0.085}
                      text="Sewa Workspace &"
                      italicText="Item Pilihan."
                      className="display-font mt-1.5 text-[27px] font-extrabold leading-[1.06] tracking-tight text-[var(--ink)]"
                      triggerKey="hero-headline"
                    />

                    <KineticWordStream
                      as="p"
                      immediate
                      delay={0.18}
                      stagger={0.042}
                      className="mt-1.5 text-xs leading-relaxed text-[var(--ink-muted)]"
                      text="Penyewaan aplikasi Pevita Workspace, Script GG, dan 2.574 aset item Township dalam alur toko mobile."
                      triggerKey="hero-sub"
                    />

                    <KineticMediaReveal immediate delay={0.14} className="mt-3.5">
                      <div className="ed-card relative aspect-[16/9] w-full overflow-hidden rounded-2xl">
                        <img
                          src="/images/pevita-hero-brand.webp"
                          alt="Pevita Store Showcase"
                          className="h-full w-full object-cover"
                        />
                        <span className="mono-font absolute bottom-2.5 left-2.5 rounded-full bg-[var(--coral)] px-2.5 py-1 text-[10px] font-semibold text-[var(--coral-ink)] shadow-sm">
                          2.574 Aset · Order WA
                        </span>
                      </div>
                    </KineticMediaReveal>
                  </div>
                </section>

                {/* Unified Search Bar */}
                <section className="mt-4" aria-label="Pencarian cepat">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
                    <input
                      type="search"
                      value={searchInput}
                      onChange={(e) => {
                        setSearchInput(e.target.value);
                        setCurrentPage(1);
                      }}
                      placeholder="Cari item Township, sewa app, atau script..."
                      className="ed-card h-11 w-full rounded-full pl-10 pr-10 text-xs text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--cobalt)] focus:outline-none"
                    />
                    {searchInput && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchInput("");
                          setCurrentPage(1);
                        }}
                        aria-label="Hapus pencarian"
                        className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-[var(--bg-muted)] text-[var(--ink)]"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  {/* Quick Jump Chips (Inline Flow, zero fixed overlay jumping) */}
                  <div className="mt-2.5 flex items-center gap-2 overflow-x-auto pb-0.5 no-scrollbar">
                    <button
                      type="button"
                      onClick={() =>
                        digitalRef.current?.scrollIntoView({
                          behavior: "smooth",
                          block: "start",
                        })
                      }
                      className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--bg-card)] px-3 text-[11px] font-bold text-[var(--ink)] active:scale-95"
                    >
                      <Layers className="h-3.5 w-3.5 text-[var(--cobalt)]" />
                      <span>Sewa &amp; Script ({WORKSPACE_AND_SCRIPT_PRODUCTS.length})</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        catalogRef.current?.scrollIntoView({
                          behavior: "smooth",
                          block: "start",
                        })
                      }
                      className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--bg-card)] px-3 text-[11px] font-bold text-[var(--ink)] active:scale-95"
                    >
                      <LayoutGrid className="h-3.5 w-3.5 text-[var(--cobalt)]" />
                      <span>Township ({TOWNSHIP_SERVICES.length})</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        navigateWithVeil("Keranjang Belanja", "#keranjang", {
                          type: "cart",
                        })
                      }
                      className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full bg-[var(--lime)] px-3 text-[11px] font-bold text-[var(--lime-ink)] active:scale-95"
                    >
                      <ShoppingBag className="h-3.5 w-3.5" />
                      <span>Keranjang ({cartTotalCount})</span>
                    </button>
                  </div>

                  {matchedDirectAssets.length > 0 && (
                    <div className="ed-card mt-3 rounded-3xl p-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-[var(--cobalt)]">
                          Aset Visual Cocok ({matchedDirectAssets.length})
                        </span>
                        <span className="text-[10.5px] text-[var(--ink-muted)]">
                          Ketuk buka halaman item
                        </span>
                      </div>
                      <div className="mt-2 grid grid-cols-3 gap-2">
                        {matchedDirectAssets.map(({ group, item }, idx) => {
                          const entry = selectedEntryByPath.get(item.p);
                          return (
                            <KineticSequenceItem
                              key={item.p}
                              index={idx}
                              triggerKey={`srch-${item.p}`}
                            >
                              <button
                                type="button"
                                onClick={() =>
                                  navigateWithVeil(
                                    item.n,
                                    `#item/asset/${group}/${encodeURIComponent(item.s || group)}/${encodeURIComponent(item.p)}`,
                                    {
                                      type: "item",
                                      kind: "asset",
                                      group,
                                      categoryTitle: item.s || group,
                                      itemPath: item.p,
                                    },
                                  )
                                }
                                className={`relative flex w-full flex-col items-center rounded-2xl border bg-[var(--bg)] p-1.5 text-center transition-transform active:scale-95 ${
                                  entry
                                    ? "border-[var(--cobalt)] ring-1 ring-[var(--cobalt)]"
                                    : "border-[var(--border)]"
                                }`}
                              >
                                {entry && (
                                  <span className="tabular-nums absolute right-1 top-1 z-10 rounded-full bg-[var(--cobalt)] px-1.5 py-0.5 text-[9px] font-bold text-[var(--cobalt-ink)]">
                                    ×{entry.quantity.toLocaleString("id-ID")}
                                  </span>
                                )}
                                <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-[var(--bg-card)]">
                                  <img
                                    src={item.p}
                                    alt={item.n}
                                    loading="lazy"
                                    className="absolute inset-0 m-auto max-h-[80%] max-w-[80%] object-contain"
                                  />
                                </div>
                                <span className="mt-1 line-clamp-1 text-[10px] font-semibold text-[var(--ink)]">
                                  {item.n}
                                </span>
                              </button>
                            </KineticSequenceItem>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </section>

                {/* Section 1: Sewa App & Script GG (Distinct Storefront Cards + Gradual Scroll Fade) */}
                <section
                  id="sewa"
                  ref={digitalRef}
                  className="mt-7 scroll-mt-20"
                  aria-label="Sewa App dan Script GG"
                >
                  <div className="flex items-end justify-between gap-2">
                    <div>
                      <KineticSequenceItem
                        index={0}
                        className="mono-font block text-[10.5px] font-medium text-[var(--ink-muted)]"
                      >
                        ( Workspace &amp; Tools )
                      </KineticSequenceItem>
                      <KineticChars
                        as="h2"
                        stagger={0.08}
                        text="Sewa App &"
                        italicText="Script GG"
                        className="display-font mt-0.5 text-xl font-extrabold tracking-tight text-[var(--ink)]"
                        triggerKey="sec-digital"
                      />
                    </div>
                    <span className="tabular-nums shrink-0 rounded-full bg-[var(--lime)] px-2.5 py-0.5 text-[10.5px] font-bold text-[var(--lime-ink)]">
                      {filteredDigitalProducts.length} Paket
                    </span>
                  </div>

                  {filteredDigitalProducts.length === 0 ? (
                    <div className="ed-card mt-3 rounded-2xl p-5 text-center text-xs text-[var(--ink-muted)]">
                      Tidak ada paket Sewa App atau Script GG yang cocok.
                    </div>
                  ) : (
                    <div className="mt-3 space-y-2.5">
                      {filteredDigitalProducts.map((product, idx) => {
                        const isSaved = wishlist.includes(product.id);
                        return (
                          <KineticSequenceItem
                            key={product.id}
                            index={idx}
                            triggerKey={`dig-${product.id}`}
                          >
                            <TiltCard>
                              <div className="ed-card flex items-center gap-3 rounded-2xl p-2.5">
                                <button
                                  type="button"
                                  onClick={() =>
                                    navigateWithVeil(
                                      product.name,
                                      `#produk/${product.id}`,
                                      { type: "digital", id: product.id },
                                    )
                                  }
                                  className="flex min-w-0 flex-1 items-center gap-3 text-left"
                                >
                                  <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-[var(--bg-muted)]">
                                    <img
                                      src={product.image}
                                      alt={product.name}
                                      loading="lazy"
                                      className="absolute inset-0 m-auto max-h-[80%] max-w-[80%] object-contain"
                                    />
                                  </div>

                                  <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-1.5">
                                      <span
                                        className={`rounded-full px-2 py-0.5 text-[9.5px] font-bold ${
                                          product.category === "workspace"
                                            ? "bg-[var(--lime)] text-[var(--lime-ink)]"
                                            : "bg-[var(--coral)] text-[var(--coral-ink)]"
                                        }`}
                                      >
                                        {product.category === "workspace"
                                          ? "Sewa App"
                                          : "Script GG"}
                                      </span>
                                      {product.badge && (
                                        <span className="truncate text-[10px] font-medium text-[var(--ink-muted)]">
                                          {product.badge}
                                        </span>
                                      )}
                                    </div>
                                    <h3 className="display-font mt-0.5 truncate text-[14px] font-bold text-[var(--ink)]">
                                      {product.name}
                                    </h3>
                                    <p className="truncate text-[11px] text-[var(--ink-muted)]">
                                      {product.deliveryType}
                                    </p>
                                  </div>

                                  <div className="shrink-0 text-right tabular-nums">
                                    <span className="block text-[13px] font-extrabold text-[var(--cobalt)]">
                                      {formatRupiah(product.price)}
                                    </span>
                                    {product.originalPrice && (
                                      <span className="block text-[10px] text-[var(--ink-muted)] line-through">
                                        {formatRupiah(product.originalPrice)}
                                      </span>
                                    )}
                                  </div>
                                </button>

                                <button
                                  type="button"
                                  onClick={() => handleToggleWishlist(product.id)}
                                  aria-label={
                                    isSaved ? "Hapus favorit" : "Simpan favorit"
                                  }
                                  className="relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--bg)] text-[var(--ink-muted)] active:scale-95"
                                >
                                  <Heart
                                    className={`h-4 w-4 ${
                                      isSaved
                                        ? "fill-[var(--cobalt)] text-[var(--cobalt)]"
                                        : ""
                                    }`}
                                  />
                                </button>
                              </div>
                            </TiltCard>
                          </KineticSequenceItem>
                        );
                      })}
                    </div>
                  )}
                </section>

                {/* Section 2: Layanan & Aset Township (Pinterest Grid + Sliding Spring Filter + TiltCard + Gradual Scroll Fade) */}
                <section
                  id="township"
                  ref={catalogRef}
                  className="mt-8 scroll-mt-20"
                  aria-label="Layanan dan Aset Township"
                >
                  <div className="flex items-end justify-between gap-2">
                    <div>
                      <KineticSequenceItem
                        index={0}
                        className="mono-font block text-[10.5px] font-medium text-[var(--ink-muted)]"
                      >
                        ( Katalog Top-Up )
                      </KineticSequenceItem>
                      <KineticChars
                        as="h2"
                        stagger={0.08}
                        text="Layanan &"
                        italicText="Aset Township"
                        className="display-font mt-0.5 text-xl font-extrabold tracking-tight text-[var(--ink)]"
                        triggerKey="sec-township"
                      />
                    </div>
                    <span className="tabular-nums shrink-0 rounded-full border border-[var(--border-strong)] bg-[var(--bg-card)] px-2.5 py-0.5 text-[10.5px] font-bold text-[var(--ink)]">
                      {filteredTownshipServices.length} Kategori
                    </span>
                  </div>

                  {/* Sliding Spring Filter Pills */}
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
                        const active =
                          townshipFilter === tab.id && !onlyWishlist;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => {
                              setTownshipFilter(tab.id);
                              setOnlyWishlist(false);
                              setCurrentPage(1);
                            }}
                            className={`relative inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-semibold ${
                              active ? "text-[var(--bg)]" : "text-[var(--ink-body)]"
                            }`}
                          >
                            {active ? (
                              <motion.span
                                layoutId="townshipFilterPill"
                                className="absolute inset-0 rounded-full bg-[var(--ink)]"
                                transition={{
                                  type: "spring",
                                  stiffness: 380,
                                  damping: 30,
                                }}
                              />
                            ) : (
                              <span className="absolute inset-0 rounded-full border border-[var(--border)] bg-[var(--bg-card)]" />
                            )}
                            <span className="relative z-10">{tab.label}</span>
                            <span
                              className={`tabular-nums relative z-10 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                                active
                                  ? "bg-[var(--lime)] text-[var(--lime-ink)]"
                                  : "bg-[var(--bg-muted)] text-[var(--ink-muted)]"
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
                      <div className="ed-card rounded-3xl p-6 text-center">
                        <p className="text-xs font-bold text-[var(--ink)]">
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
                          className="mt-2 text-xs font-bold text-[var(--cobalt)] underline"
                        >
                          Reset Filter
                        </button>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-3">
                        {paginatedServices.map((service, idx) => {
                          const cardId = `ts-${service.id}`;
                          const isSaved = wishlist.includes(cardId);
                          const hasVisuals = Boolean(service.galleries?.length);

                          const openCategoryPage = () =>
                            navigateWithVeil(
                              service.title,
                              `#kategori/${service.id}`,
                              { type: "category", id: service.id },
                            );

                          return (
                            <KineticSequenceItem
                              key={service.id}
                              index={idx}
                              triggerKey={`svc-${service.id}-${safePage}`}
                            >
                              <TiltCard>
                                <article className="ed-card flex h-full min-w-0 flex-col rounded-3xl p-2.5">
                                  <div className="relative aspect-square w-full overflow-hidden rounded-2xl bg-[var(--bg-muted)]">
                                    <button
                                      type="button"
                                      onClick={openCategoryPage}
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

                                    <span
                                      className={`tabular-nums absolute left-1.5 top-1.5 rounded-full px-2 py-0.5 text-[9.5px] font-bold ${
                                        hasVisuals
                                          ? "bg-[var(--lime)] text-[var(--lime-ink)]"
                                          : "bg-[var(--coral)] text-[var(--coral-ink)]"
                                      }`}
                                    >
                                      {hasVisuals
                                        ? `${service.items.length} · Foto`
                                        : `${service.items.length} Item`}
                                    </span>

                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleToggleWishlist(cardId)
                                      }
                                      aria-label={
                                        isSaved
                                          ? "Hapus favorit"
                                          : "Simpan favorit"
                                      }
                                      className="relative z-10 absolute right-1.5 top-1.5 flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--bg-card)]/90 text-[var(--ink-muted)] active:scale-95"
                                    >
                                      <Heart
                                        className={`h-3.5 w-3.5 ${
                                          isSaved
                                            ? "fill-[var(--cobalt)] text-[var(--cobalt)]"
                                            : ""
                                        }`}
                                      />
                                    </button>
                                  </div>

                                  <button
                                    type="button"
                                    onClick={openCategoryPage}
                                    className="mt-2.5 flex min-w-0 flex-1 flex-col justify-between px-0.5 text-left"
                                  >
                                    <div>
                                      <h3 className="display-font line-clamp-1 text-[13.5px] font-extrabold text-[var(--ink)]">
                                        {service.title}
                                      </h3>
                                      <p className="mt-0.5 line-clamp-1 text-[11px] text-[var(--ink-muted)]">
                                        {service.items.slice(0, 2).join(", ")}
                                      </p>
                                    </div>

                                    <div className="mt-2.5 flex items-center justify-between border-t border-[var(--border)] pt-2">
                                      <span className="text-[11px] font-bold text-[var(--cobalt)]">
                                        {hasVisuals
                                          ? "Buka Galeri"
                                          : "Pilih Item"}
                                      </span>
                                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--bg-muted)] text-[var(--ink)]">
                                        <ArrowUpRight className="h-3.5 w-3.5" />
                                      </span>
                                    </div>
                                  </button>
                                </article>
                              </TiltCard>
                            </KineticSequenceItem>
                          );
                        })}
                      </div>
                    )}

                    {totalPages > 1 && (
                      <div className="ed-card mt-4 flex items-center justify-between rounded-full px-2.5 py-1.5">
                        <button
                          type="button"
                          disabled={safePage <= 1}
                          onClick={() =>
                            setCurrentPage((p) => Math.max(1, p - 1))
                          }
                          className="inline-flex h-9 items-center gap-1 rounded-full px-3 text-xs font-bold text-[var(--ink-body)] disabled:opacity-40"
                        >
                          <ChevronLeft className="h-4 w-4" />
                          Prev
                        </button>

                        <div className="flex items-center gap-1">
                          {Array.from(
                            { length: totalPages },
                            (_, idx) => idx + 1,
                          ).map((page) => (
                            <button
                              key={page}
                              type="button"
                              onClick={() => setCurrentPage(page)}
                              className={`tabular-nums flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold transition-colors ${
                                page === safePage
                                  ? "bg-[var(--cobalt)] text-[var(--cobalt-ink)]"
                                  : "text-[var(--ink-muted)]"
                              }`}
                            >
                              {page}
                            </button>
                          ))}
                        </div>

                        <button
                          type="button"
                          disabled={safePage >= totalPages}
                          onClick={() =>
                            setCurrentPage((p) => Math.min(totalPages, p + 1))
                          }
                          className="inline-flex h-9 items-center gap-1 rounded-full px-3 text-xs font-bold text-[var(--ink-body)] disabled:opacity-40"
                        >
                          Next
                          <ChevronRight className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                  </div>
                </section>

                {/* Editorial WhatsApp Help CTA + Footer */}
                <KineticSequenceItem index={0} className="mt-8">
                  <section aria-label="Bantuan admin">
                    <div className="flex items-center justify-between gap-3 rounded-3xl bg-[var(--midnight)] p-4 text-[var(--midnight-ink)] shadow-lg">
                      <div className="min-w-0">
                        <p className="display-font text-sm font-extrabold">
                          Butuh bantuan pilih item?
                        </p>
                        <p className="mt-0.5 text-[11px] opacity-80">
                          Admin aktif {STORE_CONFIG.supportHours}
                        </p>
                      </div>
                      <a
                        href={`https://wa.me/${STORE_CONFIG.whatsappNumber}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-[var(--lime)] px-4 text-xs font-bold text-[var(--lime-ink)] active:scale-95"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        <span>WhatsApp</span>
                      </a>
                    </div>
                  </section>
                </KineticSequenceItem>

                <footer className="mt-6 border-t border-[var(--border)] pt-4 pb-2">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--ink-muted)]">
                    <span>
                      © {new Date().getFullYear()} {STORE_CONFIG.brandName} ·{" "}
                      {STORE_CONFIG.domain}
                    </span>
                    <a
                      href="https://pevitaworkspace.my.id"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-bold text-[var(--cobalt)] underline underline-offset-2"
                    >
                      Portal Utama
                    </a>
                  </div>
                </footer>
              </main>
            </>
          )}
          </PullToRefreshScroll>
        </div>
      </div>

      {/* Theme-Matched Frosted Veil Route Transition */}
      <AnimatePresence>
        {routeOverlay && (
          <motion.div
            key={`route-veil-${routeOverlay.tick}`}
            className="route-frosted-veil"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            aria-hidden="true"
          >
            <motion.div
              className="route-progress-bar"
              initial={{ scaleX: 0 }}
              animate={{ scaleX: [0, 0.76, 1] }}
              transition={{
                duration: 0.42,
                times: [0, 0.6, 1],
                ease: [0.16, 1, 0.3, 1],
              }}
            />
            <motion.div
              className="route-loading-pill"
              initial={{ opacity: 0, y: 8, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.96 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            >
              <span className="route-spinner" />
              <span className="route-pill-text">{routeOverlay.label}</span>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </MotionConfig>
  );
}

export default App;
