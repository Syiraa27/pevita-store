import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import {
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  ChevronRight,
  HelpCircle,
  Layers,
  LayoutGrid,
  MessageCircle,
  Moon,
  ReceiptText,
  RotateCw,
  Search,
  ShieldCheck,
  ShoppingBag,
  Star,
  Sun,
  X,
} from "lucide-react";
import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ItemDetailTarget } from "./components/ItemDetailView";
import { PullToRefreshScroll } from "./components/PullToRefresh";

const CartOrderView = lazy(() =>
  import("./components/CartOrderView").then((m) => ({
    default: m.CartOrderView,
  })),
);
const CategoryDetailView = lazy(() =>
  import("./components/CategoryDetailView").then((m) => ({
    default: m.CategoryDetailView,
  })),
);
const DigitalProductView = lazy(() =>
  import("./components/DigitalProductView").then((m) => ({
    default: m.DigitalProductView,
  })),
);
const ItemDetailView = lazy(() =>
  import("./components/ItemDetailView").then((m) => ({
    default: m.ItemDetailView,
  })),
);
const ReviewsView = lazy(() =>
  import("./components/ReviewsView").then((m) => ({
    default: m.ReviewsView,
  })),
);
import {
  KineticBrandLogo,
  KineticChars,
  KineticCounter,
  KineticMediaReveal,
  KineticSequenceItem,
  KineticTypewriter,
  KineticWordStream,
  RemotionHeroBackdrop,
  RemotionScrollBar,
  TiltCard,
} from "./components/KineticText";
import { STORE_CONFIG } from "./config/store";
import {
  getAssetPricing,
  getServiceOptionPricing,
} from "./data/pricing";
import { WORKSPACE_AND_SCRIPT_PRODUCTS } from "./data/products";
import {
  TOWNSHIP_SERVICES,
  getServiceOptionThumb,
} from "./data/townshipServices";
import {
  UI_COPY,
  getAssetName,
  getAssetSearchText,
  getLocalizedProduct,
  getProductSearchText,
  getServiceOptionLabel,
  getServiceSearchText,
  getServiceTitle,
  type Lang,
} from "./i18n";
import type {
  AssetGroupId,
  AssetItem,
  DigitalProduct,
  OrderDraftItem,
  OrderRecord,
  ReviewItem,
  SelectedAssetEntry,
  TownshipAssetMap,
  TownshipServiceCategory,
} from "./types/store";
import { formatRupiah } from "./utils/format";

type TownshipFilterGroup = "all" | "item" | "kota" | "profil" | "jasa";
type StoreSectionMode = "all" | "township" | "sewa";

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
  | { type: "orders" }
  | { type: "reviews" };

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
  if (hash === "#ulasan") return { type: "reviews" };
  return null;
}

const DRAFT_KEY = "pevita_draft_v2";
const ASSETS_SEL_KEY = "pevita_selected_assets_v3";
const ORDERS_KEY = "pevita_orders_v2";
const THEME_KEY = "pevita_theme_v1";
const LANG_KEY = "pevita_lang_v1";
const INITIAL_TOWNSHIP_COUNT = 8;

export function App() {
  const [theme, setTheme] = useState<"light" | "dark">(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      return saved === "dark" ? "dark" : "light";
    } catch {
      return "light";
    }
  });

  const [lang, setLang] = useState<Lang>(() => {
    try {
      const saved = localStorage.getItem(LANG_KEY);
      return saved === "en" ? "en" : "id";
    } catch {
      return "id";
    }
  });
  const t = UI_COPY[lang];

  const [activeView, setActiveView] = useState<ActiveView>(() => getViewFromHash());
  const [lastCategoryView, setLastCategoryView] = useState<ActiveView>(null);
  const [routeOverlay, setRouteOverlay] = useState<{
    tick: number;
    label: string;
  } | null>(null);

  const [storeSectionMode, setStoreSectionMode] =
    useState<StoreSectionMode>("all");
  const [townshipFilter, setTownshipFilter] =
    useState<TownshipFilterGroup>("all");
  const [showAllTownship, setShowAllTownship] = useState(false);
  const [showHowToOrder, setShowHowToOrder] = useState(false);
  const [searchInput, setSearchInput] = useState("");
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

  const [draftItems, setDraftItems] = useState<OrderDraftItem[]>(() => {
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw) as OrderDraftItem[];
      return parsed.filter((item) => item.id !== "ts-profil-Up Level Akun");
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
  const [reviewsData, setReviewsData] = useState<{
    avgStars: number;
    totalCount: number;
    hasMore: boolean;
    nextOffset: number;
    reviews: ReviewItem[];
  }>({ avgStars: 0, totalCount: 0, hasMore: false, nextOffset: 0, reviews: [] });
  const [loadingMoreReviews, setLoadingMoreReviews] = useState(false);

  useEffect(() => {
    let active = true;
    fetch(`${STORE_CONFIG.payApiUrl}/api/reviews?limit=100`)
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            ok?: boolean;
            avgStars?: number;
            totalCount?: number;
            hasMore?: boolean;
            nextOffset?: number;
            reviews?: ReviewItem[];
          } | null,
        ) => {
          if (!active || !data?.ok) return;
          const list = Array.isArray(data.reviews) ? data.reviews : [];
          setReviewsData({
            avgStars: Number(data.avgStars || 0),
            totalCount: Number(data.totalCount || 0),
            hasMore: Boolean(data.hasMore),
            nextOffset: Number(data.nextOffset ?? list.length),
            reviews: list,
          });
        },
      )
      .catch(() => {
        // graceful offline fallback
      });
    return () => {
      active = false;
    };
  }, []);

  const handleLoadMoreReviews = useCallback(async () => {
    if (loadingMoreReviews || !reviewsData.hasMore) return;
    setLoadingMoreReviews(true);
    try {
      const res = await fetch(
        `${STORE_CONFIG.payApiUrl}/api/reviews?limit=100&offset=${reviewsData.nextOffset}`,
      );
      const data = (await res.json().catch(() => null)) as {
        ok?: boolean;
        avgStars?: number;
        totalCount?: number;
        hasMore?: boolean;
        nextOffset?: number;
        reviews?: ReviewItem[];
      } | null;
      if (!res.ok || !data?.ok) return;
      const incoming = Array.isArray(data.reviews) ? data.reviews : [];
      setReviewsData((prev) => {
        const seen = new Set(prev.reviews.map((r) => r.id));
        const merged = [...prev.reviews];
        for (const r of incoming) {
          if (!seen.has(r.id)) merged.push(r);
        }
        return {
          avgStars: Number(data.avgStars ?? prev.avgStars),
          totalCount: Number(data.totalCount ?? prev.totalCount),
          hasMore: Boolean(data.hasMore),
          nextOffset: Number(data.nextOffset ?? merged.length),
          reviews: merged,
        };
      });
    } finally {
      setLoadingMoreReviews(false);
    }
  }, [loadingMoreReviews, reviewsData.hasMore, reviewsData.nextOffset]);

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
    document.documentElement.setAttribute("lang", lang);
    try {
      localStorage.setItem(LANG_KEY, lang);
    } catch {
      // ignore
    }
  }, [lang]);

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
          ? t.veilSewa
          : sectionId === "township"
            ? t.veilTownship
            : t.veilHome;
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
    [runFrostedTransition, t.veilHome, t.veilSewa, t.veilTownship],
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
        svc ? getServiceTitle(svc, lang) : t.townshipCountSuffix,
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
  }, [lastCategoryView, navigateWithVeil, backToHome, lang, t.townshipCountSuffix]);

  const handleToggleTheme = useCallback(
    (_e?: React.MouseEvent<HTMLButtonElement>) => {
      const nextTheme = theme === "light" ? "dark" : "light";
      document.documentElement.setAttribute("data-theme", nextTheme);
      setTheme(nextTheme);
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
      if (!trimmedQuery) return true;
      return getProductSearchText(p).includes(trimmedQuery);
    });
  }, [trimmedQuery]);

  const filteredTownshipServices = useMemo(() => {
    return TOWNSHIP_SERVICES.filter((s) => {
      if (
        townshipFilter !== "all" &&
        getTownshipFilterGroup(s.id) !== townshipFilter
      ) {
        return false;
      }
      if (!trimmedQuery) return true;
      return getServiceSearchText(s).includes(trimmedQuery);
    });
  }, [townshipFilter, trimmedQuery]);

  const shouldExpandTownship =
    showAllTownship ||
    storeSectionMode === "township" ||
    townshipFilter !== "all" ||
    Boolean(trimmedQuery);

  const visibleTownshipServices = shouldExpandTownship
    ? filteredTownshipServices
    : filteredTownshipServices.slice(0, INITIAL_TOWNSHIP_COUNT);

  const hiddenTownshipCount =
    filteredTownshipServices.length - visibleTownshipServices.length;

  const matchedDirectAssets = useMemo(() => {
    if (!trimmedQuery || trimmedQuery.length < 2 || !assets) return [];
    const results: Array<{ group: AssetGroupId; item: AssetItem }> = [];
    for (const [group, data] of Object.entries(assets)) {
      for (const item of data.items) {
        if (getAssetSearchText(item).includes(trimmedQuery)) {
          results.push({ group: group as AssetGroupId, item });
          if (results.length >= 9) return results;
        }
      }
    }
    return results;
  }, [trimmedQuery, assets]);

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
    const alreadyHas = selectedAssets.some((e) => e.packId === packId);
    if (alreadyHas) {
      setSelectedAssets((prev) => prev.filter((e) => e.packId !== packId));
      return;
    }

    // Deduplicate overlapping single items / sub-packs in the same category/sub
    setSelectedAssets((prev) => {
      const filtered = prev.filter((e) => {
        if (e.group !== group) return true;
        if (sub === "Semua") return false;
        return e.item.s !== sub && e.packId !== `all:${group}:${sub}`;
      });
      const cleanLabel = label
        .replace(/^Lihat\s+/i, "")
        .replace(/\s*\([^)]*\)/g, "")
        .replace(/\s*·\s*\d+$/g, "")
        .trim();
      const nextEntry: SelectedAssetEntry = {
        group,
        packId,
        item: {
          p: sampleThumb,
          n: sub !== "Semua" ? `Semua ${cleanLabel} · ${sub}` : `Semua ${cleanLabel}`,
          c: "ALL",
          s: sub,
        },
        quantity: count,
        modeLabel:
          group === "barn"
            ? `All ${count.toLocaleString("id-ID")} Item · @250 pcs`
            : `All ${count.toLocaleString("id-ID")} Item`,
      };
      return [...filtered, nextEntry];
    });

    // Clear overlapping Service Packs item in draftItems so user isn't double-listed
    const subToProfileDraft: Record<string, string> = {
      Namestyle: "ts-profil-All Namestyle",
      Frame: "ts-profil-All Frame",
      Avatar: "ts-profil-All Avatar",
      Badge: "ts-profil-All Badge",
      Tittle: "ts-profil-All Title",
    };
    setDraftItems((prev) =>
      prev.filter((d) => {
        if (group === "profile") {
          if (sub === "Semua") return !d.id.startsWith("ts-profil-");
          return d.id !== subToProfileDraft[sub];
        }
        if (group === "decoration" && sub === "Semua") {
          return d.id !== "ts-dekorasi-skin-stiker-All Dekorasi";
        }
        if (group === "skin" && sub === "Semua") {
          return d.id !== "ts-dekorasi-skin-stiker-All Skin";
        }
        if (group === "stickers" && sub === "Semua") {
          return d.id !== "ts-dekorasi-skin-stiker-All Stiker";
        }
        if (group === "statistic" && sub === "Semua") {
          return !d.id.startsWith("ts-statistik-");
        }
        if (group === "perks" && sub === "Semua") {
          return !d.id.startsWith("ts-perks-buff-");
        }
        return true;
      }),
    );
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

    // Clear duplicate gallery entries covered by this service pack
    const profileDraftToSub: Record<string, string> = {
      "All Namestyle": "Namestyle",
      "All Frame": "Frame",
      "All Avatar": "Avatar",
      "All Badge": "Badge",
      "All Title": "Tittle",
    };
    if (service.id === "profil" && profileDraftToSub[itemLabel]) {
      const sub = profileDraftToSub[itemLabel];
      setSelectedAssets((prev) =>
        prev.filter(
          (e) => !(e.group === "profile" && (e.item.s === sub || e.packId === `all:profile:${sub}`)),
        ),
      );
    } else if (service.id === "dekorasi-skin-stiker") {
      const mapGroup: Record<string, AssetGroupId> = {
        "All Dekorasi": "decoration",
        "All Skin": "skin",
        "All Stiker": "stickers",
      };
      const targetGroup = mapGroup[itemLabel];
      if (targetGroup) {
        setSelectedAssets((prev) => prev.filter((e) => e.group !== targetGroup));
      }
    }
  };

  const handleToggleAllServiceItems = (service: TownshipServiceCategory) => {
    const willAdd = !service.items.every((label) =>
      draftItems.some((d) => d.id === `ts-${service.id}-${label}`),
    );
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
        .map((label) => {
          const spec = getServiceOptionPricing(service.id, label);
          const defaultQty =
            spec.mode === "qty" || spec.mode === "tiered" ? spec.baseQty : 1;
          return {
            id: `ts-${service.id}-${label}`,
            title: service.title,
            subtitle: label,
            image: getServiceOptionThumb(service, label),
            quantity: defaultQty,
          };
        });
      return [...prev, ...additions];
    });
    if (willAdd) {
      if (service.id === "profil") {
        setSelectedAssets((prev) => prev.filter((e) => e.group !== "profile"));
      } else if (service.id === "perks-buff") {
        setSelectedAssets((prev) => prev.filter((e) => e.group !== "perks"));
      } else if (service.id === "statistik") {
        setSelectedAssets((prev) => prev.filter((e) => e.group !== "statistic"));
      } else if (service.id === "dekorasi-skin-stiker") {
        setSelectedAssets((prev) =>
          prev.filter(
            (e) =>
              e.group !== "decoration" &&
              e.group !== "skin" &&
              e.group !== "stickers",
          ),
        );
      }
    }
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
        const assetSpec = getAssetPricing(activeView.group, foundItem);
        resolvedInCart = Boolean(existing);
        resolvedInitialQty =
          existing?.quantity ??
          (assetSpec.mode === "qty" || assetSpec.mode === "tiered"
            ? assetSpec.baseQty
            : 1);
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
        const svcSpec = getServiceOptionPricing(
          foundSvc.id,
          activeView.optionLabel,
        );
        resolvedInCart = Boolean(existing);
        resolvedInitialQty =
          existing?.quantity ??
          (svcSpec.mode === "qty" || svcSpec.mode === "tiered"
            ? svcSpec.baseQty
            : 1);
        relatedOptionsForItem = foundSvc.items
          .filter((o) => o !== activeView.optionLabel)
          .slice(0, 6);
      }
    }
  }

  useEffect(() => {
    const prefetchChunks = () => {
      void import("./components/CategoryDetailView");
      void import("./components/DigitalProductView");
      void import("./components/ItemDetailView");
      void import("./components/CartOrderView");
    };
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof w.requestIdleCallback === "function") {
      const id = w.requestIdleCallback(prefetchChunks, { timeout: 1800 });
      return () => w.cancelIdleCallback?.(id);
    }
    const timer = window.setTimeout(prefetchChunks, 1200);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <div
        onContextMenu={(e) => {
          const el = e.target as HTMLElement | null;
          if (el && (el.tagName === "IMG" || el.closest("[data-protect-media='true']"))) {
            e.preventDefault();
          }
        }}
        onDragStart={(e) => {
          const el = e.target as HTMLElement | null;
          if (el?.tagName === "IMG") e.preventDefault();
        }}
        className="fixed inset-0 flex justify-center overflow-hidden bg-[var(--bg)] text-[var(--ink-body)]"
      >
        <div className="relative flex h-full w-full max-w-[460px] flex-col overflow-hidden">
          <RemotionScrollBar containerRef={scrollContainerRef} />

          {/* Locked Top Editorial Pill Header (Chrome toolbar stays consistent everywhere) */}
          <header className="relative z-20 shrink-0 px-3 pt-2.5 pb-1.5">
            <div className="ed-pill-nav flex items-center justify-between gap-1.5 rounded-full px-2.5 py-1.5">
              <KineticBrandLogo
                label={t.brandSubtitle}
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
              />

              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => setLang((prev) => (prev === "id" ? "en" : "id"))}
                  aria-label={t.langToggleLabel}
                  title={t.langToggleLabel}
                  className="inline-flex h-8 items-center gap-0.5 rounded-full border border-[var(--border)] bg-[var(--bg)] px-2 text-[10.5px] font-bold text-[var(--ink)] active:scale-95"
                >
                  <span className={lang === "id" ? "text-[var(--ink)]" : "text-[var(--ink-muted)]"}>
                    ID
                  </span>
                  <span className="text-[var(--ink-muted)] opacity-50">/</span>
                  <span className={lang === "en" ? "text-[var(--ink)]" : "text-[var(--ink-muted)]"}>
                    EN
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleManualRefresh}
                  aria-label={t.refreshTitle}
                  title={t.refreshTitle}
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--bg)] text-[var(--ink)] active:scale-95"
                >
                  <RotateCw
                    className={`h-3.5 w-3.5 ${manualRefreshing ? "animate-spin" : ""}`}
                  />
                </button>

                <button
                  type="button"
                  onClick={(e) => handleToggleTheme(e)}
                  aria-label={
                    theme === "light" ? t.themeToDark : t.themeToLight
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
                    navigateWithVeil(t.veilOrders, "#invoice", {
                      type: "orders",
                    })
                  }
                  aria-label={t.veilOrders}
                  className="relative inline-flex h-8 items-center gap-1 rounded-full border border-[var(--border)] bg-[var(--bg)] px-2.5 text-[11px] font-bold text-[var(--ink)] active:scale-95"
                >
                  <ReceiptText className="h-3.5 w-3.5 text-[var(--ink)]" />
                  <span>{t.historyPill}</span>
                  {orders.length > 0 && (
                    <span className="tabular-nums flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--ink)] px-1 text-[9px] font-bold text-[var(--bg)]">
                      {orders.length}
                    </span>
                  )}
                </button>
              </div>
            </div>
          </header>

          {/* Locked-Viewport Scroll Area with Custom Touch Pull-to-Refresh */}
          <PullToRefreshScroll scrollRef={scrollContainerRef} lang={lang}>

          {/* Hash-Routed Pages */}
          {activeView?.type === "item" && resolvedItemTarget ? (
            <Suspense fallback={null}>
              <ItemDetailView
              target={resolvedItemTarget}
              lang={lang}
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
                  getAssetName(rel, lang),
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
                  getServiceOptionLabel(opt, lang),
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
                navigateWithVeil(t.veilCart, "#keranjang", {
                  type: "cart",
                })
              }
              />
            </Suspense>
          ) : activeView?.type === "item" && !resolvedItemTarget ? (
            <div className="px-4 py-12 text-center">
              <div className="ed-card rounded-3xl p-8">
                <p className="display-font text-sm font-bold text-[var(--ink)]">
                  {loadingAssets ? t.refreshing : t.assetNotFound}
                </p>
                {!loadingAssets && (
                  <button
                    type="button"
                    onClick={backFromItemDetail}
                    className="mt-4 h-10 rounded-full bg-[var(--cobalt)] px-5 text-xs font-bold text-[var(--cobalt-ink)]"
                  >
                    {t.back}
                  </button>
                )}
              </div>
            </div>
          ) : activeView?.type === "category" && activeCategoryService ? (
            <Suspense fallback={null}>
              <CategoryDetailView
              service={activeCategoryService}
              lang={lang}
              assets={assets}
              loadingAssets={loadingAssets}
              selectedAssets={selectedAssets}
              draftItems={draftItems}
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
                  getAssetName(item, lang),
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
                  getServiceOptionLabel(optionLabel, lang),
                  `#item/opt/${svc.id}/${encodeURIComponent(optionLabel)}`,
                  {
                    type: "item",
                    kind: "serviceOption",
                    serviceId: svc.id,
                    optionLabel,
                  },
                )
              }
              />
            </Suspense>
          ) : activeView?.type === "gallery" ? (
            <Suspense fallback={null}>
              <CategoryDetailView
              service={null}
              lang={lang}
              directGalleryGroup={activeView.group}
              directGalleryLabel={activeView.label}
              directGallerySub={activeView.sub}
              assets={assets}
              loadingAssets={loadingAssets}
              selectedAssets={selectedAssets}
              draftItems={draftItems}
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
                  getAssetName(item, lang),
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
                  getServiceOptionLabel(optionLabel, lang),
                  `#item/opt/${svc.id}/${encodeURIComponent(optionLabel)}`,
                  {
                    type: "item",
                    kind: "serviceOption",
                    serviceId: svc.id,
                    optionLabel,
                  },
                )
              }
              />
            </Suspense>
          ) : activeView?.type === "digital" && activeDigitalProduct ? (
            <Suspense fallback={null}>
              <DigitalProductView
              product={activeDigitalProduct}
              lang={lang}
              onBack={() => backToHome("sewa")}
              onAddDraft={(item) => {
                handleMergeDraftItems([item]);
                navigateWithVeil(t.veilCart, "#keranjang", {
                  type: "cart",
                });
              }}
              />
            </Suspense>
          ) : activeView?.type === "cart" || activeView?.type === "orders" ? (
            <Suspense fallback={null}>
              <CartOrderView
              mode={activeView.type}
              lang={lang}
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
              onUpdateOrder={(updated) =>
                setOrders((prev) =>
                  prev.map((o) =>
                    o.orderId === updated.orderId ? { ...o, ...updated } : o,
                  ),
                )
              }
              onReviewSubmitted={(newReview) =>
                setReviewsData((prev) => {
                  const exists = prev.reviews.some(
                    (r) => r.order_id === newReview.order_id,
                  );
                  if (exists) return prev;
                  const nextCount = prev.totalCount + 1;
                  const nextAvg =
                    prev.totalCount === 0
                      ? newReview.stars
                      : Number(
                          (
                            (prev.avgStars * prev.totalCount + newReview.stars) /
                            nextCount
                          ).toFixed(1),
                        );
                  return {
                    avgStars: nextAvg,
                    totalCount: nextCount,
                    hasMore: prev.hasMore,
                    nextOffset: prev.nextOffset + 1,
                    reviews: [newReview, ...prev.reviews],
                  };
                })
              }
              onDeleteOrder={(orderId) =>
                setOrders((prev) => prev.filter((o) => o.orderId !== orderId))
              }
              onClearOrders={() => setOrders([])}
              onSwitchMode={(nextMode) =>
                navigateWithVeil(
                  nextMode === "cart" ? t.veilCart : t.veilOrders,
                  nextMode === "cart" ? "#keranjang" : "#invoice",
                  { type: nextMode },
                )
              }
              />
            </Suspense>
          ) : activeView?.type === "reviews" ? (
            <Suspense fallback={null}>
              <ReviewsView
                lang={lang}
                avgStars={reviewsData.avgStars}
                totalCount={reviewsData.totalCount}
                reviews={reviewsData.reviews}
                hasMore={reviewsData.hasMore}
                loadingMore={loadingMoreReviews}
                onLoadMore={handleLoadMoreReviews}
                onBack={() => backToHome()}
              />
            </Suspense>
          ) : (
            <>
              <main className="px-4 pb-8 pt-2.5">
                {/* Soft White Pastel Remotion Keynote Hero */}
                <section
                  ref={heroRef}
                  aria-label="Beranda Pevita Store"
                  className="hero-keynote-stage rounded-3xl p-3.5 text-[var(--ink)]"
                >
                  <RemotionHeroBackdrop />

                  <div className="relative z-10">
                    {/* Top Eyebrow Strip: Terminal Ticker + Live Chip */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="hero-typewriter-pill inline-flex min-w-0 flex-1 items-center rounded-full border border-[var(--border)] bg-[var(--bg-muted)]/85 px-2.5 py-1">
                        <KineticTypewriter
                          phrases={[...t.heroPhrases]}
                          className="mono-font text-[10px] font-medium text-[var(--ink-body)]"
                        />
                      </div>

                      <span className="brand-pill-tag inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--lime)] px-2.5 py-[3px] text-[10px] font-bold text-[var(--lime-ink)]">
                        <span className="brand-live-dot shrink-0" aria-hidden="true" />
                        <span>{t.heroLiveBadge}</span>
                      </span>
                    </div>

                    {/* Main Keynote Split: Gradient Typography + Clean 3D Studio Visual */}
                    <div className="mt-2.5 flex items-center gap-3">
                      <div className="min-w-0 flex-1">
                        <KineticChars
                          as="h1"
                          immediate
                          delay={0.04}
                          stagger={0.075}
                          text={t.heroTitle}
                          italicText={t.heroHighlight}
                          className="display-font text-[21px] font-extrabold leading-[1.08] tracking-tight text-[var(--ink)]"
                          italicClassName="hero-highlight-span"
                          triggerKey={`hero-headline-${lang}`}
                        />

                        <KineticWordStream
                          as="p"
                          immediate
                          delay={0.14}
                          stagger={0.036}
                          className="mt-1.5 text-[11.5px] leading-snug text-[var(--ink-muted)]"
                          text={t.heroDesc}
                          triggerKey={`hero-sub-${lang}`}
                        />
                      </div>

                      <KineticMediaReveal immediate delay={0.1} className="shrink-0">
                        <TiltCard tiltDeg={-1} className="hero-float-tile">
                          <div className="relative h-[88px] w-[88px] overflow-hidden rounded-[22px]" data-protect-media="true">
                            <img
                              src="/images/workspace/pevita-pro.webp"
                              alt="Pevita Workspace Logo"
                              className="h-full w-full object-contain drop-shadow-[0_8px_16px_rgba(21,30,52,0.22)]"
                            />
                            <span className="brand-sheen-layer z-10" aria-hidden="true" />
                          </div>
                        </TiltCard>
                      </KineticMediaReveal>
                    </div>

                    {/* Staggered Remotion Telemetry Strip */}
                    <div className="mt-3 grid grid-cols-3 gap-1.5">
                      <KineticSequenceItem
                        index={0}
                        immediate
                        baseDelay={0.12}
                        className="rounded-xl border border-[var(--border)] bg-[var(--bg)]/85 px-2.5 py-1.5"
                      >
                        <p className="display-font text-[13px] font-extrabold leading-tight text-[var(--ink)]">
                          <KineticCounter target={2567} suffix="+" duration={900} />
                        </p>
                        <p className="mt-0.5 truncate text-[9.5px] font-medium text-[var(--ink-muted)]">
                          {t.heroStatAssets}
                        </p>
                      </KineticSequenceItem>

                      <KineticSequenceItem
                        index={1}
                        immediate
                        baseDelay={0.12}
                        className="rounded-xl border border-[var(--border)] bg-[var(--bg)]/85 px-2.5 py-1.5"
                      >
                        <p className="display-font text-[13px] font-extrabold leading-tight text-[var(--ink)]">
                          <KineticCounter target={24} duration={720} />
                        </p>
                        <p className="mt-0.5 truncate text-[9.5px] font-medium text-[var(--ink-muted)]">
                          {t.heroStatCategories}
                        </p>
                      </KineticSequenceItem>

                      <KineticSequenceItem
                        index={2}
                        immediate
                        baseDelay={0.12}
                        className="rounded-xl border border-[var(--border)] bg-[var(--bg)]/85 px-2.5 py-1.5"
                      >
                        <p className="display-font text-[13px] font-extrabold leading-tight text-[var(--ink)]">
                          5-15m
                        </p>
                        <p className="mt-0.5 truncate text-[9.5px] font-medium text-[var(--ink-muted)]">
                          {t.heroStatSpeed}
                        </p>
                      </KineticSequenceItem>
                    </div>

                    {/* Collapsible 3-Step Order Guide + Payment Trust Strip */}
                    <div className="mt-3 border-t border-[var(--border)] pt-2.5">
                      <button
                        type="button"
                        onClick={() => setShowHowToOrder((v) => !v)}
                        aria-expanded={showHowToOrder}
                        className="flex w-full items-center justify-between gap-2 text-left"
                      >
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[var(--ink)]">
                          <HelpCircle className="h-3.5 w-3.5 text-[var(--ink)]" />
                          <span>{t.howToOrderLabel}</span>
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-full bg-[var(--bg-muted)] px-2 py-0.5 text-[10px] font-semibold text-[var(--ink-body)]">
                          <span>
                            {showHowToOrder
                              ? t.howToOrderOpen
                              : t.howToOrderClosed}
                          </span>
                          <ChevronDown
                            className={`h-3 w-3 transition-transform ${
                              showHowToOrder ? "rotate-180" : ""
                            }`}
                          />
                        </span>
                      </button>

                      <AnimatePresence initial={false}>
                        {showHowToOrder && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.2 }}
                            className="overflow-hidden"
                          >
                            <div className="mt-2.5 grid grid-cols-3 gap-1.5">
                              {t.steps.map((st) => (
                                <div
                                  key={st.no}
                                  className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] px-2.5 py-2"
                                >
                                  <span className="mono-font text-[9.5px] font-bold text-[var(--ink-muted)]">
                                    {st.no}
                                  </span>
                                  <p className="mt-0.5 text-[10.5px] font-bold leading-tight text-[var(--ink)]">
                                    {st.title}
                                  </p>
                                  <p className="mt-0.5 text-[9.5px] leading-snug text-[var(--ink-muted)]">
                                    {st.desc}
                                  </p>
                                </div>
                              ))}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>
                </section>

                {/* Unified Search Bar + Segmented Store Mode Switcher */}
                <section className="mt-3.5" aria-label={t.searchPlaceholder}>
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
                    <input
                      type="search"
                      value={searchInput}
                      onChange={(e) => {
                        setSearchInput(e.target.value);
                      }}
                      placeholder={t.searchPlaceholder}
                      className="ed-card h-11 w-full rounded-full pl-10 pr-10 text-xs text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--cobalt)] focus:outline-none"
                    />
                    {searchInput && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchInput("");
                        }}
                        aria-label={t.clearSearch}
                        className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-[var(--bg-muted)] text-[var(--ink)]"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>

                  {/* Segmented Mode Switcher: All | Township (24) | Sewa (2) */}
                  <div
                    role="tablist"
                    aria-label="Store mode"
                    className="ed-card mt-2.5 grid grid-cols-3 gap-1 rounded-full p-1"
                  >
                    {(
                      [
                        { id: "all", label: t.modeAll, count: null, icon: null },
                        {
                          id: "township",
                          label: t.modeTownship,
                          count: TOWNSHIP_SERVICES.length,
                          icon: LayoutGrid,
                        },
                        {
                          id: "sewa",
                          label: t.modeSewa,
                          count: WORKSPACE_AND_SCRIPT_PRODUCTS.length,
                          icon: Layers,
                        },
                      ] as const
                    ).map((tab) => {
                      const active = storeSectionMode === tab.id;
                      const Icon = tab.icon;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => setStoreSectionMode(tab.id)}
                          className={`relative inline-flex h-9 items-center justify-center gap-1 rounded-full px-2 text-[11px] font-bold transition-colors ${
                            active
                              ? "text-[var(--bg)]"
                              : "text-[var(--ink-body)]"
                          }`}
                        >
                          {active && (
                            <motion.span
                              layoutId="homeModePill"
                              className="absolute inset-0 rounded-full bg-[var(--ink)]"
                              transition={{
                                type: "spring",
                                stiffness: 380,
                                damping: 30,
                              }}
                            />
                          )}
                          {Icon && (
                            <Icon
                              className={`relative z-10 h-3.5 w-3.5 shrink-0 ${
                                active
                                  ? "text-[var(--lime)]"
                                  : "text-[var(--ink-muted)]"
                              }`}
                            />
                          )}
                          <span className="relative z-10 inline-flex items-center gap-1 truncate">
                            <span>{tab.label}</span>
                            {tab.count !== null && (
                              <span
                                className={`tabular-nums rounded-full px-1.5 py-0.5 text-[9.5px] font-bold leading-none ${
                                  active
                                    ? "bg-white/15 text-[var(--lime)]"
                                    : "bg-[var(--bg-muted)] text-[var(--ink-muted)]"
                                }`}
                              >
                                {tab.count}
                              </span>
                            )}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {matchedDirectAssets.length > 0 && (
                    <div className="ed-card mt-3 rounded-3xl p-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-[var(--ink)]">
                          {t.directSearchResults} ({matchedDirectAssets.length})
                        </span>
                        <span className="text-[10.5px] text-[var(--ink-muted)]">
                          {t.qtySetTap}
                        </span>
                      </div>
                      <div className="mt-2 grid grid-cols-3 gap-2">
                        {matchedDirectAssets.map(({ group, item }, idx) => {
                          const entry = selectedEntryByPath.get(item.p);
                          const displayName = getAssetName(item, lang);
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
                                    displayName,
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
                                    alt={displayName}
                                    loading="lazy"
                                    className="absolute inset-0 m-auto max-h-[80%] max-w-[80%] object-contain"
                                  />
                                </div>
                                <span className="mt-1 line-clamp-1 text-[10px] font-semibold text-[var(--ink)]">
                                  {displayName}
                                </span>
                              </button>
                            </KineticSequenceItem>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </section>

                {/* Section 1: Sewa App & Script GG */}
                {storeSectionMode !== "township" && (
                <section
                  id="sewa"
                  ref={digitalRef}
                  className="mt-5 scroll-mt-20"
                  aria-label={`${t.sewaTitle} ${t.sewaHighlight}`}
                >
                  <div className="flex items-end justify-between gap-2">
                    <div>
                      <KineticSequenceItem
                        index={0}
                        className="mono-font block text-[10.5px] font-medium text-[var(--ink-muted)]"
                      >
                        {t.sewaEyebrow}
                      </KineticSequenceItem>
                      <KineticChars
                        as="h2"
                        stagger={0.08}
                        text={`${t.sewaTitle} ${t.sewaHighlight}`}
                        className="display-font mt-0.5 text-xl font-extrabold tracking-tight text-[var(--ink)]"
                        triggerKey={`sec-digital-${lang}`}
                      />
                    </div>
                    <span className="tabular-nums shrink-0 rounded-full bg-[var(--lime)] px-2.5 py-0.5 text-[10.5px] font-bold text-[var(--lime-ink)]">
                      {filteredDigitalProducts.length} {t.sewaCountSuffix}
                    </span>
                  </div>

                  {filteredDigitalProducts.length === 0 ? (
                    <div className="ed-card mt-3 rounded-2xl p-5 text-center text-xs text-[var(--ink-muted)]">
                      {t.sewaEmpty}
                    </div>
                  ) : (
                    <div className="mt-3 space-y-2.5">
                      {filteredDigitalProducts.map((rawProduct, idx) => {
                        const product = getLocalizedProduct(rawProduct, lang);
                        return (
                        <KineticSequenceItem
                          key={product.id}
                          index={idx}
                          triggerKey={`dig-${product.id}`}
                        >
                          <TiltCard>
                            <button
                              type="button"
                              onClick={() =>
                                navigateWithVeil(
                                  product.name,
                                  `#produk/${product.id}`,
                                  { type: "digital", id: product.id },
                                )
                              }
                              className="ed-card flex w-full items-center gap-3 rounded-2xl p-2.5 text-left active:scale-[0.99] transition-transform"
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
                                    className={`shrink-0 whitespace-nowrap rounded-full px-2 py-0.5 text-[9.5px] font-bold ${
                                      product.category === "workspace"
                                        ? "bg-[var(--lime)] text-[var(--lime-ink)]"
                                        : "bg-[var(--coral)] text-[var(--coral-ink)]"
                                    }`}
                                  >
                                    {product.category === "workspace"
                                      ? t.badgeSewaApp
                                      : t.badgeScriptGg}
                                  </span>
                                  {product.badge && (
                                    <span className="truncate text-[10px] font-medium text-[var(--ink-muted)]">
                                      {product.badge}
                                    </span>
                                  )}
                                  {product.gallery && product.gallery.length > 0 && (
                                    <span className="mono-font shrink-0 rounded-full bg-[var(--bg-muted)] px-1.5 py-0.5 text-[9px] font-semibold text-[var(--ink-muted)]">
                                      {t.screensCountLabel(product.gallery.length)}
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

                              <div className="flex shrink-0 items-center gap-1.5">
                                <div className="text-right tabular-nums">
                                  <span className="block text-[13px] font-extrabold text-[var(--ink)]">
                                    {formatRupiah(product.price, lang)}
                                  </span>
                                  {product.originalPrice && (
                                    <span className="block text-[10px] text-[var(--ink-muted)] line-through">
                                      {formatRupiah(product.originalPrice, lang)}
                                    </span>
                                  )}
                                </div>
                                <ChevronRight className="h-4 w-4 text-[var(--ink-muted)]" />
                              </div>
                            </button>
                          </TiltCard>
                        </KineticSequenceItem>
                        );
                      })}
                    </div>
                  )}
                </section>
                )}

                {/* Section 2: Layanan & Aset Township */}
                {storeSectionMode !== "sewa" && (
                <section
                  id="township"
                  ref={catalogRef}
                  className={storeSectionMode === "township" ? "mt-5 scroll-mt-20" : "mt-7 scroll-mt-20"}
                  aria-label={`${t.townshipTitle} ${t.townshipHighlight}`}
                >
                  <div className="flex items-end justify-between gap-2">
                    <div>
                      <KineticSequenceItem
                        index={0}
                        className="mono-font block text-[10.5px] font-medium text-[var(--ink-muted)]"
                      >
                        {t.townshipEyebrow}
                      </KineticSequenceItem>
                      <KineticChars
                        as="h2"
                        stagger={0.08}
                        text={`${t.townshipTitle} ${t.townshipHighlight}`}
                        className="display-font mt-0.5 text-xl font-extrabold tracking-tight text-[var(--ink)]"
                        triggerKey={`sec-township-${lang}`}
                      />
                    </div>
                    <span className="tabular-nums shrink-0 rounded-full border border-[var(--border-strong)] bg-[var(--bg-card)] px-2.5 py-0.5 text-[10.5px] font-bold text-[var(--ink)]">
                      {filteredTownshipServices.length} {t.townshipCountSuffix}
                    </span>
                  </div>

                  {/* Sliding Spring Filter Pills */}
                  <div className="mt-3 w-full overflow-hidden">
                    <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-1">
                      {[
                        {
                          id: "all" as const,
                          label: t.filterAll,
                          count: TOWNSHIP_SERVICES.length,
                        },
                        {
                          id: "item" as const,
                          label: t.filterItem,
                          count: TOWNSHIP_SERVICES.filter(
                            (s) => getTownshipFilterGroup(s.id) === "item",
                          ).length,
                        },
                        {
                          id: "kota" as const,
                          label: t.filterKota,
                          count: TOWNSHIP_SERVICES.filter(
                            (s) => getTownshipFilterGroup(s.id) === "kota",
                          ).length,
                        },
                        {
                          id: "profil" as const,
                          label: t.filterProfil,
                          count: TOWNSHIP_SERVICES.filter(
                            (s) => getTownshipFilterGroup(s.id) === "profil",
                          ).length,
                        },
                        {
                          id: "jasa" as const,
                          label: t.filterJasa,
                          count: TOWNSHIP_SERVICES.filter(
                            (s) => getTownshipFilterGroup(s.id) === "jasa",
                          ).length,
                        },
                      ].map((tab) => {
                        const active = townshipFilter === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => {
                              setTownshipFilter(tab.id);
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
                    {visibleTownshipServices.length === 0 ? (
                      <div className="ed-card rounded-3xl p-6 text-center">
                        <p className="text-xs font-bold text-[var(--ink)]">
                          {t.townshipEmpty}
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setTownshipFilter("all");
                            setSearchInput("");
                          }}
                          className="mt-2 text-xs font-bold text-[var(--ink)] underline"
                        >
                          {t.resetFilter}
                        </button>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-3">
                        {visibleTownshipServices.map((service, idx) => {
                          const hasVisuals = Boolean(service.galleries?.length);
                          const displayTitle = getServiceTitle(service, lang);
                          const previewItems = service.items
                            .slice(0, 2)
                            .map((opt) => getServiceOptionLabel(opt, lang))
                            .join(", ");

                          const openCategoryPage = () =>
                            navigateWithVeil(
                              displayTitle,
                              `#kategori/${service.id}`,
                              { type: "category", id: service.id },
                            );

                          return (
                            <KineticSequenceItem
                              key={service.id}
                              index={idx % 6}
                              triggerKey={`svc-${service.id}`}
                              className="cv-grid-item"
                            >
                              <TiltCard>
                                <button
                                  type="button"
                                  onClick={openCategoryPage}
                                  className="ed-card flex h-full w-full min-w-0 flex-col rounded-3xl p-2.5 text-left active:scale-[0.98] transition-transform"
                                >
                                  <div className="relative aspect-square w-full overflow-hidden rounded-2xl bg-[var(--bg-muted)]" data-protect-media="true">
                                    <img
                                      src={service.thumb}
                                      alt={displayTitle}
                                      loading="lazy"
                                      decoding="async"
                                      className="absolute inset-0 m-auto max-h-[80%] max-w-[80%] object-contain"
                                    />

                                    <span
                                      className={`tabular-nums absolute left-1.5 top-1.5 rounded-full px-2 py-0.5 text-[9.5px] font-bold ${
                                        hasVisuals
                                          ? "bg-[var(--lime)] text-[var(--lime-ink)]"
                                          : "bg-[var(--coral)] text-[var(--coral-ink)]"
                                      }`}
                                    >
                                      {hasVisuals
                                        ? `${service.items.length} · ${t.fotoSuffix}`
                                        : `${service.items.length} ${t.itemSuffix}`}
                                    </span>
                                  </div>

                                  <div className="mt-2.5 flex min-w-0 flex-1 flex-col justify-between px-0.5">
                                    <div>
                                      <h3 className="display-font line-clamp-1 text-[13.5px] font-extrabold text-[var(--ink)]">
                                        {displayTitle}
                                      </h3>
                                      <p className="mt-0.5 line-clamp-1 text-[11px] text-[var(--ink-muted)]">
                                        {previewItems}
                                      </p>
                                    </div>

                                    <div className="mt-2.5 flex items-center justify-between border-t border-[var(--border)] pt-2">
                                      <span className="text-[11px] font-bold text-[var(--ink)]">
                                        {hasVisuals
                                          ? t.openGallery
                                          : t.chooseItem}
                                      </span>
                                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--bg-muted)] text-[var(--ink)]">
                                        <ArrowUpRight className="h-3.5 w-3.5" />
                                      </span>
                                    </div>
                                  </div>
                                </button>
                              </TiltCard>
                            </KineticSequenceItem>
                          );
                        })}
                      </div>
                    )}

                    {hiddenTownshipCount > 0 && (
                      <button
                        type="button"
                        onClick={() => setShowAllTownship(true)}
                        className="ed-card mt-3.5 flex h-11 w-full items-center justify-center gap-1.5 rounded-full text-xs font-bold text-[var(--ink)] active:scale-[0.98]"
                      >
                        <span>
                          {t.showAllCategories(
                            filteredTownshipServices.length,
                            hiddenTownshipCount,
                          )}
                        </span>
                        <ChevronDown className="h-4 w-4" />
                      </button>
                    )}

                    {showAllTownship &&
                      storeSectionMode === "all" &&
                      townshipFilter === "all" &&
                      !trimmedQuery && (
                        <button
                          type="button"
                          onClick={() => setShowAllTownship(false)}
                          className="mt-3 flex h-9 w-full items-center justify-center text-[11.5px] font-bold text-[var(--ink-muted)] underline underline-offset-2"
                        >
                          {t.collapseCategories(INITIAL_TOWNSHIP_COUNT)}
                        </button>
                      )}
                  </div>
                </section>
                )}

                {/* Verified Buyer Ratings & Testimonials */}
                <KineticSequenceItem index={0} className="mt-8">
                  <section aria-label={t.reviewSectionTitle} className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h2 className="display-font text-base font-extrabold tracking-tight text-[var(--ink)]">
                          {t.reviewSectionTitle}
                        </h2>
                        <p className="text-[11px] font-medium text-[var(--ink-muted)]">
                          {reviewsData.totalCount > 0
                            ? t.reviewAvgSummary(
                                reviewsData.avgStars,
                                reviewsData.totalCount,
                              )
                            : t.reviewEmpty}
                        </p>
                      </div>
                      {reviewsData.totalCount > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            navigateWithVeil(t.veilReviews, "#ulasan", {
                              type: "reviews",
                            })
                          }
                          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--bg-card)] px-3 py-1.5 shadow-sm transition-transform active:scale-95"
                        >
                          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                          <span className="mono-font text-xs font-extrabold text-[var(--ink)]">
                            {reviewsData.avgStars.toFixed(1)}
                          </span>
                          <span className="text-[10.5px] font-medium text-[var(--ink-muted)]">
                            · {reviewsData.totalCount}
                          </span>
                        </button>
                      )}
                    </div>

                    {reviewsData.reviews.length > 0 && (
                      <>
                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                          {reviewsData.reviews.slice(0, 6).map((rev) => (
                            <article
                              key={rev.id}
                              className="ed-card flex flex-col justify-between gap-2 rounded-2xl p-3.5"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <p className="truncate text-xs font-extrabold text-[var(--ink)]">
                                    {rev.display_name}
                                  </p>
                                  <p className="truncate text-[10.5px] text-[var(--ink-muted)]">
                                    {rev.item_summary}
                                  </p>
                                </div>
                                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-500/12 px-2 py-0.5 text-[10px] font-bold text-emerald-600">
                                  <ShieldCheck className="h-3 w-3" />
                                  {t.reviewVerifiedBadge}
                                </span>
                              </div>
                              <p className="text-[11.5px] leading-relaxed text-[var(--ink-body)]">
                                "{rev.comment}"
                              </p>
                              <div className="flex items-center justify-between pt-0.5">
                                <div className="flex items-center gap-0.5">
                                  {[1, 2, 3, 4, 5].map((n) => (
                                    <Star
                                      key={n}
                                      className={`h-3 w-3 ${
                                        n <= rev.stars
                                          ? "fill-amber-400 text-amber-400"
                                          : "text-[var(--border-strong)]"
                                      }`}
                                    />
                                  ))}
                                </div>
                                <span className="mono-font text-[10px] text-[var(--ink-muted)]">
                                  {rev.order_id}
                                </span>
                              </div>
                            </article>
                          ))}
                        </div>
                        {reviewsData.totalCount > 6 && (
                          <button
                            type="button"
                            onClick={() =>
                              navigateWithVeil(t.veilReviews, "#ulasan", {
                                type: "reviews",
                              })
                            }
                            className="ed-card flex h-11 w-full items-center justify-center gap-1.5 rounded-full text-xs font-bold text-[var(--ink)] active:scale-[0.98]"
                          >
                            <span>{t.viewAllReviewsBtn(reviewsData.totalCount)}</span>
                            <ChevronRight className="h-4 w-4" />
                          </button>
                        )}
                      </>
                    )}
                  </section>
                </KineticSequenceItem>

                {/* Editorial WhatsApp Help CTA + Footer */}
                <KineticSequenceItem index={1} className="mt-8">
                  <section aria-label={t.helpTitle}>
                    <div className="flex items-center justify-between gap-3 rounded-3xl bg-[var(--midnight)] p-4 text-[var(--midnight-ink)] shadow-lg">
                      <div className="min-w-0">
                        <p className="display-font text-sm font-extrabold">
                          {t.helpTitle}
                        </p>
                        <p className="mt-0.5 text-[11px] opacity-80">
                          {t.helpHours}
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
                  <div className="flex items-center justify-center text-center text-[11px] text-[var(--ink-muted)]">
                    <span>
                      © {new Date().getFullYear()} {STORE_CONFIG.brandName} ·{" "}
                      {STORE_CONFIG.domain}
                    </span>
                  </div>
                </footer>
              </main>
            </>
          )}
          </PullToRefreshScroll>

          {/* Single Unified Thumb-Zone Bottom Cart Bar (never overlaps content, zero Chrome jumps) */}
          {cartTotalCount > 0 &&
            activeView?.type !== "cart" &&
            activeView?.type !== "orders" && (
              <div className="relative z-20 shrink-0 border-t border-[var(--border)] bg-[var(--bg)]/95 px-3 py-2 backdrop-blur-sm">
                <button
                  type="button"
                  onClick={() =>
                    navigateWithVeil(t.veilCart, "#keranjang", {
                      type: "cart",
                    })
                  }
                  className="flex h-11 w-full items-center justify-between gap-3 rounded-full bg-[var(--midnight)] px-4 text-[var(--midnight-ink)] shadow-md active:scale-[0.98] transition-transform"
                >
                  <span className="inline-flex items-center gap-2 text-xs font-bold">
                    <ShoppingBag className="h-4 w-4 text-[var(--lime)]" />
                    <span className="tabular-nums">
                      {t.bottomCartItems(cartTotalCount)}
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--lime)] px-3 py-1 text-[11px] font-bold text-[var(--lime-ink)]">
                    <span>{t.bottomCartCta}</span>
                    <ArrowRight className="h-3 w-3" />
                  </span>
                </button>
              </div>
            )}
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
