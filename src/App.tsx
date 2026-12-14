import {
  ChevronRight,
  Code2,
  Gamepad2,
  Images,
  MessageCircle,
  MonitorSmartphone,
  Plus,
  ReceiptText,
  Search,
  ShoppingBag,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { AssetGalleryModal } from "./components/AssetGalleryModal";
import { DigitalProductModal } from "./components/DigitalProductModal";
import {
  KineticChars,
  KineticCounter,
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
import { ASSET_GALLERY_CARDS, TOWNSHIP_SERVICES } from "./data/townshipServices";
import type {
  AssetGroupId,
  AssetItem,
  DigitalProduct,
  GalleryLink,
  MainTab,
  OrderDraftItem,
  OrderRecord,
  SelectedAssetEntry,
  TownshipAssetMap,
  TownshipServiceCategory,
} from "./types/store";
import { formatRupiah } from "./utils/format";
import { PASTEL_STYLES } from "./utils/tones";

const DRAFT_KEY = "pevita_draft_v2";
const ASSETS_SEL_KEY = "pevita_selected_assets_v2";
const ORDERS_KEY = "pevita_orders_v2";

const HERO_PHRASES = [
  "Township · 2.574 Aset Gambar",
  "Sewa Aplikasi Pevita Workspace",
  "Koleksi Script GG & Add-on",
  "Order Cepat via WhatsApp",
];

export function App() {
  const [activeTab, setActiveTab] = useState<MainTab>("township");
  const [searchQuery, setSearchQuery] = useState("");
  const [assets, setAssets] = useState<TownshipAssetMap | null>(null);
  const [loadingAssets, setLoadingAssets] = useState(false);

  const [galleryState, setGalleryState] = useState<{
    isOpen: boolean;
    title: string;
    group: AssetGroupId;
    sub?: string;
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
      return raw ? (JSON.parse(raw) as SelectedAssetEntry[]) : [];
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

  const selectedPaths = useMemo(
    () => new Set(selectedAssets.map((e) => e.item.p)),
    [selectedAssets],
  );

  const filteredServices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return TOWNSHIP_SERVICES;
    return TOWNSHIP_SERVICES.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        s.items.some((i) => i.toLowerCase().includes(q)),
    );
  }, [searchQuery]);

  const matchedDirectAssets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q || q.length < 2 || !assets) return [];
    const results: Array<{ group: AssetGroupId; item: AssetItem }> = [];
    for (const [group, data] of Object.entries(assets)) {
      for (const item of data.items) {
        if (
          item.n.toLowerCase().includes(q) ||
          item.c.toLowerCase().includes(q)
        ) {
          results.push({ group: group as AssetGroupId, item });
          if (results.length >= 18) return results;
        }
      }
    }
    return results;
  }, [searchQuery, assets]);

  const workspaceProducts = useMemo(
    () =>
      WORKSPACE_AND_SCRIPT_PRODUCTS.filter((p) => p.category === "workspace").filter(
        (p) => {
          const q = searchQuery.trim().toLowerCase();
          return (
            !q ||
            p.name.toLowerCase().includes(q) ||
            p.shortDesc.toLowerCase().includes(q)
          );
        },
      ),
    [searchQuery],
  );

  const scriptProducts = useMemo(
    () =>
      WORKSPACE_AND_SCRIPT_PRODUCTS.filter((p) => p.category === "script").filter(
        (p) => {
          const q = searchQuery.trim().toLowerCase();
          return (
            !q ||
            p.name.toLowerCase().includes(q) ||
            p.shortDesc.toLowerCase().includes(q)
          );
        },
      ),
    [searchQuery],
  );

  const openGallery = (link: GalleryLink) => {
    setGalleryState({
      isOpen: true,
      title: link.label,
      group: link.group,
      sub: link.sub,
    });
  };

  const handleToggleAsset = (group: AssetGroupId, item: AssetItem) => {
    setSelectedAssets((prev) => {
      const exists = prev.some((e) => e.item.p === item.p);
      if (exists) return prev.filter((e) => e.item.p !== item.p);
      return [...prev, { group, item }];
    });
  };

  const cartTotalCount = draftItems.length + selectedAssets.length;
  const showHero = searchQuery.trim() === "";

  return (
    <div className="min-h-dvh bg-[#F4F1F5]">
      <div className="mx-auto min-h-dvh w-full max-w-[460px] overflow-x-hidden bg-white pb-20 text-[#1E1D24]">
        <RemotionScrollBar />

        <header className="sticky top-0 z-40 border-b border-[#EFECEF] bg-white/95 px-4 py-3 backdrop-blur-sm">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="display-font flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-[#FCE8EE] text-sm font-extrabold text-[#9A2F4E]">
                P
              </span>
              <div className="min-w-0 leading-tight">
                <span className="display-font block truncate text-sm font-extrabold text-[#1E1D24]">
                  {STORE_CONFIG.brandName}
                </span>
                <span className="mono-font block truncate text-[10px] text-[#6B6973]">
                  {STORE_CONFIG.domain}
                </span>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => setDrawerMode("cart")}
                aria-label="Daftar Order"
                className="relative inline-flex h-9 items-center gap-1.5 rounded-full bg-[#FCE8EE] px-3 text-xs font-bold text-[#9A2F4E]"
              >
                <ShoppingBag className="h-4 w-4" />
                <span className="tabular-nums">{cartTotalCount}</span>
              </button>

              <button
                type="button"
                onClick={() => setDrawerMode("orders")}
                aria-label="Riwayat Order"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F5F3F7] text-[#3E3B47]"
              >
                <ReceiptText className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="relative mt-2.5">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8F8B99]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari item Township, sewa app, atau script..."
              className="h-10 w-full rounded-full border border-[#E7E3EC] bg-[#FAF9FB] pl-9 pr-4 text-xs text-[#1E1D24] placeholder:text-[#8F8B99] focus:border-[#D8647D] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="mt-2.5 grid grid-cols-3 gap-1.5 rounded-2xl bg-[#F5F3F7] p-1">
            {[
              { id: "township" as const, label: "Township", icon: Gamepad2 },
              { id: "workspace" as const, label: "Sewa App", icon: MonitorSmartphone },
              { id: "script" as const, label: "Script GG", icon: Code2 },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition-colors ${
                    active ? "bg-white text-[#9A2F4E] shadow-xs" : "text-[#6B6973]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </header>

        <main className="px-4 pt-3.5">
          {showHero && (
            <section className="mb-5 rounded-3xl border border-[#F2E6EA] bg-gradient-to-b from-[#FFF9FB] to-[#FAF8FC] p-3.5">
              <div className="px-0.5">
                <KineticTypewriter
                  phrases={HERO_PHRASES}
                  className="mono-font text-[11px] font-medium text-[#6B6973]"
                />

                <KineticChars
                  as="h1"
                  immediate
                  delay={0.05}
                  stagger={0.075}
                  text="Pevita"
                  italicText="Store."
                  className="display-font mt-1.5 text-[28px] font-extrabold leading-[1.06] tracking-tight text-[#1E1D24]"
                  triggerKey={`hero-title-${activeTab}`}
                />

                <KineticWordStream
                  as="p"
                  immediate
                  delay={0.18}
                  stagger={0.032}
                  className="mt-1.5 text-xs leading-relaxed text-[#5B5866]"
                  text="Layanan Township lengkap, sewa aplikasi Pevita Workspace, dan koleksi Script GG dalam satu katalog mobile."
                  triggerKey={`hero-desc-${activeTab}`}
                />
              </div>

              <KineticMediaReveal immediate delay={0.14} className="mt-3">
                <div className="relative aspect-[16/9] w-full overflow-hidden rounded-2xl border border-[#EFEAEF] bg-[#FFF8FA]">
                  <img
                    src="/images/pevita-hero-brand.webp"
                    alt="Pevita Store Digital Showcase"
                    className="h-full w-full object-cover"
                  />
                </div>
              </KineticMediaReveal>

              <div className="mt-3 grid grid-cols-3 gap-2">
                <div className="rounded-2xl border border-[#F1E8EC] bg-white px-2.5 py-2 text-center">
                  <KineticCounter
                    target={2574}
                    className="display-font block text-base font-extrabold text-[#9A2F4E]"
                    triggerKey="m-assets"
                  />
                  <span className="block text-[10px] font-medium text-[#6B6973]">
                    Gambar Item
                  </span>
                </div>
                <div className="rounded-2xl border border-[#E4F0EA] bg-white px-2.5 py-2 text-center">
                  <KineticCounter
                    target={22}
                    className="display-font block text-base font-extrabold text-[#1D6347]"
                    triggerKey="m-cats"
                  />
                  <span className="block text-[10px] font-medium text-[#6B6973]">
                    Layanan
                  </span>
                </div>
                <div className="rounded-2xl border border-[#E6E9F5] bg-white px-2.5 py-2 text-center">
                  <KineticCounter
                    target={5}
                    className="display-font block text-base font-extrabold text-[#324782]"
                    triggerKey="m-apps"
                  />
                  <span className="block text-[10px] font-medium text-[#6B6973]">
                    App &amp; Script
                  </span>
                </div>
              </div>
            </section>
          )}

          {matchedDirectAssets.length > 0 && activeTab === "township" && (
            <section className="mb-4 rounded-2xl border border-[#F4DCE3] bg-[#FFF8FA] p-3">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-extrabold text-[#9A2F4E]">
                  Hasil Gambar Item ({matchedDirectAssets.length})
                </h2>
                <span className="text-[10px] text-[#6B6973]">Ketuk untuk pilih</span>
              </div>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {matchedDirectAssets.map(({ group, item }) => {
                  const selected = selectedPaths.has(item.p);
                  return (
                    <button
                      key={item.p}
                      type="button"
                      onClick={() => handleToggleAsset(group, item)}
                      className={`flex flex-col items-center rounded-xl border bg-white p-2 text-center ${
                        selected
                          ? "border-[#D8647D] ring-1 ring-[#D8647D]/30"
                          : "border-[#EFECEF]"
                      }`}
                    >
                      <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-[#FAF9FB]">
                        <img
                          src={item.p}
                          alt={item.n}
                          loading="lazy"
                          className="absolute inset-0 m-auto max-h-[80%] max-w-[80%] object-contain"
                        />
                      </div>
                      <span className="mt-1 line-clamp-1 text-[10px] font-semibold text-[#1E1D24]">
                        {item.n}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {activeTab === "township" && (
            <div className="space-y-5">
              <section>
                <div className="flex items-center justify-between">
                  <div>
                    <KineticChars
                      as="h2"
                      text="Galeri"
                      italicText="Gambar Item"
                      className="display-font text-base font-extrabold text-[#1E1D24]"
                      triggerKey="sec-galeri"
                    />
                    <p className="text-[11px] text-[#6B6973]">
                      Ketuk kategori untuk buka pop-up detail tiap gambar
                    </p>
                  </div>
                  <span className="tabular-nums rounded-full bg-[#FCE8EE] px-2.5 py-0.5 text-[10px] font-bold text-[#9A2F4E]">
                    2.574 Aset
                  </span>
                </div>

                <div className="no-scrollbar mt-2.5 flex gap-2.5 overflow-x-auto pb-1">
                  {ASSET_GALLERY_CARDS.map((card) => {
                    const tone = PASTEL_STYLES[card.tone];
                    return (
                      <button
                        key={card.group}
                        type="button"
                        onClick={() =>
                          openGallery({ label: card.title, group: card.group, sub: card.sub })
                        }
                        className={`flex w-32 shrink-0 flex-col rounded-2xl border p-2.5 text-left active:scale-[0.98] ${tone.bg} ${tone.border}`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span
                            className={`tabular-nums rounded-full px-2 py-0.5 text-[10px] font-bold ${tone.pillBg} ${tone.pillText}`}
                          >
                            {card.count}
                          </span>
                          <ChevronRight className={`h-3.5 w-3.5 ${tone.accentText}`} />
                        </div>

                        <div className="relative my-2 h-16 w-full overflow-hidden rounded-xl border border-white/80 bg-white">
                          <img
                            src={card.thumb}
                            alt={card.title}
                            loading="lazy"
                            className="absolute inset-0 m-auto max-h-[78%] max-w-[78%] object-contain"
                          />
                        </div>

                        <span className="truncate text-xs font-extrabold text-[#1E1D24]">
                          {card.title}
                        </span>
                        <span className="truncate text-[10px] text-[#6B6973]">
                          {card.subtitle}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              <section>
                <div className="flex items-center justify-between">
                  <KineticChars
                    as="h2"
                    text="Daftar Layanan"
                    italicText="Township"
                    className="display-font text-base font-extrabold text-[#1E1D24]"
                    triggerKey="sec-layanan"
                  />
                  <span className="tabular-nums text-[11px] text-[#6B6973]">
                    {filteredServices.length} kategori
                  </span>
                </div>

                <div className="mt-2.5 space-y-2.5">
                  {filteredServices.map((service, idx) => {
                    const tone = PASTEL_STYLES[service.tone];
                    return (
                      <KineticSequenceItem
                        key={service.id}
                        index={idx}
                        immediate={idx < 2}
                        triggerKey={`srv-${service.id}`}
                      >
                        <article
                          className={`rounded-2xl border p-3.5 ${tone.bg} ${tone.border}`}
                        >
                          <div className="flex items-start gap-3">
                            <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-2xl border border-[#ECEAEF] bg-white">
                              <img
                                src={service.thumb}
                                alt={service.title}
                                loading="lazy"
                                className="absolute inset-0 m-auto max-h-[78%] max-w-[78%] object-contain"
                              />
                            </div>

                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2">
                                <h3 className="truncate text-sm font-extrabold text-[#1E1D24]">
                                  {service.title}
                                </h3>
                                <button
                                  type="button"
                                  onClick={() => setActiveServiceModal(service)}
                                  className="shrink-0 rounded-full bg-[#D8647D] px-3 py-1 text-[11px] font-semibold text-white active:scale-[0.97]"
                                >
                                  Order
                                </button>
                              </div>

                              <ul className="mt-2 grid grid-cols-1 gap-1 text-[11px] text-[#4A4754]">
                                {service.items.map((item) => (
                                  <li key={item} className="flex items-start gap-1.5">
                                    <span
                                      className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${tone.pillBg}`}
                                    />
                                    <span className="leading-snug">{item}</span>
                                  </li>
                                ))}
                              </ul>

                              {service.galleries && service.galleries.length > 0 && (
                                <div className="mt-2.5 flex flex-wrap gap-1.5">
                                  {service.galleries.map((link) => (
                                    <button
                                      key={`${link.group}-${link.sub ?? ""}-${link.label}`}
                                      type="button"
                                      onClick={() => openGallery(link)}
                                      className="inline-flex items-center gap-1 rounded-full border border-[#E5DFE8] bg-white px-2.5 py-1 text-[10px] font-semibold text-[#1E1D24] active:scale-[0.97]"
                                    >
                                      <Images className="h-3 w-3 text-[#D8647D]" />
                                      {link.label}
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        </article>
                      </KineticSequenceItem>
                    );
                  })}
                </div>
              </section>
            </div>
          )}

          {activeTab === "workspace" && (
            <section className="space-y-3">
              <div>
                <KineticChars
                  as="h2"
                  immediate
                  text="Sewa Aplikasi"
                  italicText="Pevita Workspace"
                  className="display-font text-base font-extrabold text-[#1E1D24]"
                  triggerKey="tab-ws"
                />
                <KineticWordStream
                  as="p"
                  immediate
                  text="Pilih durasi sewa sesuai kebutuhanmu."
                  className="text-[11px] text-[#6B6973]"
                  triggerKey="tab-ws-sub"
                />
              </div>

              {workspaceProducts.map((product, idx) => (
                <KineticSequenceItem
                  key={product.id}
                  index={idx}
                  immediate
                  triggerKey={`ws-${product.id}`}
                >
                  <article className="flex items-center gap-3 rounded-2xl border border-[#D7EDE2] bg-[#F7FCF9] p-3.5">
                    <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl border border-[#E4F4EC] bg-white">
                      <img
                        src={product.image}
                        alt={product.name}
                        className="absolute inset-0 m-auto max-h-[80%] max-w-[80%] object-contain"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        {product.badge && (
                          <span className="rounded-full bg-[#E4F4EC] px-2 py-0.5 text-[10px] font-bold text-[#1D6347]">
                            {product.badge}
                          </span>
                        )}
                        <span className="text-[10px] text-[#6B6973]">
                          {product.deliveryType}
                        </span>
                      </div>
                      <h3 className="mt-1 truncate text-sm font-extrabold text-[#1E1D24]">
                        {product.name}
                      </h3>
                      <p className="mt-0.5 line-clamp-2 text-[11px] text-[#5B5866]">
                        {product.shortDesc}
                      </p>
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <div className="tabular-nums">
                          <span className="text-sm font-extrabold text-[#1E1D24]">
                            {formatRupiah(product.price)}
                          </span>
                          {product.originalPrice && (
                            <span className="ml-1.5 text-[10px] text-[#8F8B99] line-through">
                              {formatRupiah(product.originalPrice)}
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveDigitalModal(product)}
                          className="inline-flex h-8 items-center gap-1 rounded-full bg-[#D8647D] px-3.5 text-xs font-semibold text-white"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Pilih Paket
                        </button>
                      </div>
                    </div>
                  </article>
                </KineticSequenceItem>
              ))}
            </section>
          )}

          {activeTab === "script" && (
            <section className="space-y-3">
              <div>
                <KineticChars
                  as="h2"
                  immediate
                  text="Koleksi"
                  italicText="Script GG"
                  className="display-font text-base font-extrabold text-[#1E1D24]"
                  triggerKey="tab-sc"
                />
                <KineticWordStream
                  as="p"
                  immediate
                  text="Script terawat beserta panduan penggunaan lengkap."
                  className="text-[11px] text-[#6B6973]"
                  triggerKey="tab-sc-sub"
                />
              </div>

              {scriptProducts.map((product, idx) => (
                <KineticSequenceItem
                  key={product.id}
                  index={idx}
                  immediate
                  triggerKey={`sc-${product.id}`}
                >
                  <article className="flex items-center gap-3 rounded-2xl border border-[#DFE3F4] bg-[#F8F9FE] p-3.5">
                    <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl border border-[#EAEFFC] bg-white">
                      <img
                        src={product.image}
                        alt={product.name}
                        className="absolute inset-0 m-auto max-h-[80%] max-w-[80%] object-contain"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5">
                        {product.badge && (
                          <span className="rounded-full bg-[#EAEFFC] px-2 py-0.5 text-[10px] font-bold text-[#324782]">
                            {product.badge}
                          </span>
                        )}
                        <span className="text-[10px] text-[#6B6973]">
                          {product.deliveryType}
                        </span>
                      </div>
                      <h3 className="mt-1 truncate text-sm font-extrabold text-[#1E1D24]">
                        {product.name}
                      </h3>
                      <p className="mt-0.5 line-clamp-2 text-[11px] text-[#5B5866]">
                        {product.shortDesc}
                      </p>
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <div className="tabular-nums">
                          <span className="text-sm font-extrabold text-[#1E1D24]">
                            {formatRupiah(product.price)}
                          </span>
                          {product.originalPrice && (
                            <span className="ml-1.5 text-[10px] text-[#8F8B99] line-through">
                              {formatRupiah(product.originalPrice)}
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveDigitalModal(product)}
                          className="inline-flex h-8 items-center gap-1 rounded-full bg-[#D8647D] px-3.5 text-xs font-semibold text-white"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Pilih Lisensi
                        </button>
                      </div>
                    </div>
                  </article>
                </KineticSequenceItem>
              ))}
            </section>
          )}

          <footer className="mt-7 rounded-2xl border border-[#ECEAEF] bg-[#FAF9FB] p-4 text-center">
            <p className="text-xs font-bold text-[#1E1D24]">
              Butuh konsultasi atau order custom?
            </p>
            <p className="mt-0.5 text-[11px] text-[#6B6973]">
              Chat langsung ke WhatsApp Admin ({STORE_CONFIG.whatsappDisplay})
            </p>
            <a
              href={`https://wa.me/${STORE_CONFIG.whatsappNumber}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex h-10 items-center justify-center gap-2 rounded-full bg-[#1D6347] px-5 text-xs font-semibold text-white"
            >
              <MessageCircle className="h-4 w-4" />
              Chat WhatsApp {STORE_CONFIG.whatsappDisplay}
            </a>
            <p className="mt-3 text-[10px] text-[#8F8B99]">
              © {new Date().getFullYear()} {STORE_CONFIG.brandName} · {STORE_CONFIG.domain}
            </p>
          </footer>
        </main>

        <nav
          aria-label="Navigasi bawah"
          className="fixed bottom-0 left-1/2 z-40 grid w-full max-w-[460px] -translate-x-1/2 grid-cols-4 border-t border-[#EFECEF] bg-white/95 py-1.5 backdrop-blur-sm"
        >
          <button
            type="button"
            onClick={() => setActiveTab("township")}
            className={`flex flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-bold ${
              activeTab === "township" ? "text-[#9A2F4E]" : "text-[#6B6973]"
            }`}
          >
            <Gamepad2 className="h-4 w-4" />
            <span>Township</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("workspace")}
            className={`flex flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-bold ${
              activeTab === "workspace" ? "text-[#9A2F4E]" : "text-[#6B6973]"
            }`}
          >
            <MonitorSmartphone className="h-4 w-4" />
            <span>Sewa App</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("script")}
            className={`flex flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-bold ${
              activeTab === "script" ? "text-[#9A2F4E]" : "text-[#6B6973]"
            }`}
          >
            <Code2 className="h-4 w-4" />
            <span>Script GG</span>
          </button>

          <button
            type="button"
            onClick={() => setDrawerMode("cart")}
            className="relative flex flex-col items-center justify-center gap-0.5 py-1 text-[10px] font-bold text-[#6B6973]"
          >
            <span className="relative">
              <ShoppingBag className="h-4 w-4" />
              {cartTotalCount > 0 && (
                <span className="tabular-nums absolute -right-2.5 -top-1 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-[#D8647D] px-1 text-[9px] font-bold text-white">
                  {cartTotalCount}
                </span>
              )}
            </span>
            <span>Order</span>
          </button>
        </nav>

        <AssetGalleryModal
          isOpen={galleryState.isOpen}
          title={galleryState.title}
          initialGroup={galleryState.group}
          initialSub={galleryState.sub}
          assets={assets}
          loadingAssets={loadingAssets}
          selectedPaths={selectedPaths}
          onClose={() => setGalleryState((s) => ({ ...s, isOpen: false }))}
          onToggleSelect={handleToggleAsset}
          onOpenOrderDrawer={() => setDrawerMode("cart")}
        />

        <TownshipOrderModal
          service={activeServiceModal}
          onClose={() => setActiveServiceModal(null)}
          onAddItems={(items) => {
            setDraftItems((prev) => [...prev, ...items]);
            setDrawerMode("cart");
          }}
          onOpenGallery={openGallery}
        />

        <DigitalProductModal
          product={activeDigitalModal}
          onClose={() => setActiveDigitalModal(null)}
          onAddDraft={(item) => {
            setDraftItems((prev) => [...prev, item]);
            setDrawerMode("cart");
          }}
        />

        <OrderDrawerModal
          mode={drawerMode}
          draftItems={draftItems}
          selectedAssets={selectedAssets}
          orders={orders}
          onClose={() => setDrawerMode(null)}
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
