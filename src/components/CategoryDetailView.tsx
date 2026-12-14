import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCheck,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  Trash2,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type {
  AssetGroupId,
  AssetItem,
  OrderDraftItem,
  SelectedAssetEntry,
  TownshipAssetMap,
  TownshipServiceCategory,
} from "../types/store";

interface CategoryDetailViewProps {
  service: TownshipServiceCategory | null;
  directGalleryGroup?: AssetGroupId;
  directGalleryLabel?: string;
  directGallerySub?: string;
  assets: TownshipAssetMap | null;
  loadingAssets: boolean;
  selectedAssets: SelectedAssetEntry[];
  draftItems: OrderDraftItem[];
  cartTotalCount: number;
  onBack: () => void;
  onSaveAssetQty: (
    group: AssetGroupId,
    item: AssetItem,
    quantity: number,
    modeLabel?: string,
  ) => void;
  onToggleAllCategory: (
    packId: string,
    group: AssetGroupId,
    label: string,
    sub: string,
    sampleThumb: string,
    count: number,
  ) => void;
  onRemoveAsset: (pathOrPackId: string) => void;
  onSaveServiceItemQty: (
    service: TownshipServiceCategory,
    itemLabel: string,
    quantity: number,
  ) => void;
  onRemoveDraftById: (id: string) => void;
  onToggleAllServiceItems: (service: TownshipServiceCategory) => void;
  onOpenCart: () => void;
}

const BATCH_SIZE = 60;
const QTY_PRESETS = [1, 5, 10, 100, 500, 1000] as const;

type FocusTarget =
  | {
      kind: "asset";
      group: AssetGroupId;
      item: AssetItem;
    }
  | {
      kind: "serviceOption";
      label: string;
    };

export function CategoryDetailView({
  service,
  directGalleryGroup,
  directGalleryLabel,
  directGallerySub,
  assets,
  loadingAssets,
  selectedAssets,
  draftItems,
  cartTotalCount,
  onBack,
  onSaveAssetQty,
  onToggleAllCategory,
  onRemoveAsset,
  onSaveServiceItemQty,
  onRemoveDraftById,
  onToggleAllServiceItems,
  onOpenCart,
}: CategoryDetailViewProps) {
  const galleries = service?.galleries ?? [];
  const defaultGallery = galleries[0];

  const [viewMode, setViewMode] = useState<"gallery" | "options">(
    directGalleryGroup || defaultGallery ? "gallery" : "options",
  );
  const [activeGroup, setActiveGroup] = useState<AssetGroupId>(
    directGalleryGroup ?? defaultGallery?.group ?? "decoration",
  );
  const [activeTitle, setActiveTitle] = useState<string>(
    directGalleryLabel ?? defaultGallery?.label ?? service?.title ?? "Kategori",
  );
  const [activeSub, setActiveSub] = useState<string>(
    directGallerySub ?? defaultGallery?.sub ?? "Semua",
  );
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(BATCH_SIZE);
  const [focusTarget, setFocusTarget] = useState<FocusTarget | null>(null);
  const [qtyInput, setQtyInput] = useState(1);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
    setQuery("");
    setLimit(BATCH_SIZE);
    setFocusTarget(null);
    if (directGalleryGroup) {
      setViewMode("gallery");
      setActiveGroup(directGalleryGroup);
      setActiveTitle(directGalleryLabel ?? "Galeri Item");
      setActiveSub(directGallerySub ?? "Semua");
    } else if (defaultGallery) {
      setViewMode("gallery");
      setActiveGroup(defaultGallery.group);
      setActiveTitle(defaultGallery.label);
      setActiveSub(defaultGallery.sub ?? "Semua");
    } else {
      setViewMode("options");
      setActiveTitle(service?.title ?? "Kategori");
    }
  }, [
    service?.id,
    directGalleryGroup,
    directGalleryLabel,
    directGallerySub,
    defaultGallery?.group,
    defaultGallery?.label,
    defaultGallery?.sub,
    service?.title,
  ]);

  const selectedMap = useMemo(() => {
    const map = new Map<string, SelectedAssetEntry>();
    for (const entry of selectedAssets) {
      if (!entry.packId) map.set(entry.item.p, entry);
    }
    return map;
  }, [selectedAssets]);

  const draftQtyById = useMemo(() => {
    const map = new Map<string, OrderDraftItem>();
    for (const item of draftItems) {
      map.set(item.id, item);
    }
    return map;
  }, [draftItems]);

  const groupData = assets?.[activeGroup];

  const filteredItems = useMemo(() => {
    if (!groupData) return [];
    const q = query.trim().toLowerCase();
    return groupData.items.filter((item) => {
      if (activeSub !== "Semua" && item.s !== activeSub) return false;
      if (q) {
        return (
          item.n.toLowerCase().includes(q) ||
          item.c.toLowerCase().includes(q) ||
          item.s.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [groupData, activeSub, query]);

  const visibleItems = filteredItems.slice(0, limit);
  const hasMore = visibleItems.length < filteredItems.length;

  const currentPackId = `all:${activeGroup}:${activeSub}`;
  const isAllGallerySelected = useMemo(
    () => selectedAssets.some((e) => e.packId === currentPackId),
    [selectedAssets, currentPackId],
  );

  const serviceItems = service?.items ?? [];
  const filteredServiceItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return serviceItems;
    return serviceItems.filter((label) => label.toLowerCase().includes(q));
  }, [serviceItems, query]);

  const allServiceSelected =
    Boolean(service) &&
    serviceItems.length > 0 &&
    serviceItems.every((label) => draftQtyById.has(`ts-${service!.id}-${label}`));

  const markedServiceCount = service
    ? serviceItems.filter((label) => draftQtyById.has(`ts-${service.id}-${label}`))
        .length
    : 0;

  const openAssetFocus = (item: AssetItem) => {
    const existing = selectedMap.get(item.p);
    setQtyInput(existing ? existing.quantity : 1);
    setFocusTarget({ kind: "asset", group: activeGroup, item });
  };

  const openServiceFocus = (label: string) => {
    if (!service) return;
    const existing = draftQtyById.get(`ts-${service.id}-${label}`);
    setQtyInput(existing ? existing.quantity : 1);
    setFocusTarget({ kind: "serviceOption", label });
  };

  const handleSaveFocus = () => {
    if (!focusTarget) return;
    const finalQty = Math.max(1, qtyInput);
    if (focusTarget.kind === "asset") {
      onSaveAssetQty(focusTarget.group, focusTarget.item, finalQty);
    } else if (service) {
      onSaveServiceItemQty(service, focusTarget.label, finalQty);
    }
    setFocusTarget(null);
  };

  const handleRemoveFocus = () => {
    if (!focusTarget) return;
    if (focusTarget.kind === "asset") {
      onRemoveAsset(focusTarget.item.p);
    } else if (service) {
      onRemoveDraftById(`ts-${service.id}-${focusTarget.label}`);
    }
    setFocusTarget(null);
  };

  const pageHeading = service?.title ?? directGalleryLabel ?? activeTitle;
  const focusIsSaved =
    focusTarget?.kind === "asset"
      ? selectedMap.has(focusTarget.item.p)
      : focusTarget?.kind === "serviceOption" && service
        ? draftQtyById.has(`ts-${service.id}-${focusTarget.label}`)
        : false;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.16 }}
      className="px-4 pb-28 pt-3"
    >
      {/* Top Editorial Breadcrumb Row (mirrors ProjectDetailView cs-top-row) */}
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--border)]">
        <span className="mono-font text-[11px] font-medium text-[var(--ink-muted)]">
          ( Katalog ·{" "}
          {viewMode === "gallery"
            ? `${filteredItems.length.toLocaleString("id-ID")} Aset`
            : `${serviceItems.length} Layanan`}{" "}
          )
        </span>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-card)] px-3.5 text-xs font-bold text-[var(--ink)] active:scale-95"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Semua Katalog</span>
        </button>
      </div>

      {/* Editorial Heading */}
      <div className="mt-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="display-font text-[26px] font-extrabold leading-[1.08] tracking-tight text-[var(--ink)]">
              {pageHeading}
            </h1>
            <p className="mt-1 text-xs leading-relaxed text-[var(--ink-muted)]">
              Ketuk item untuk atur jumlah (1 sampai 1.000 / custom) atau pakai tombol
              Tandai Semua.
            </p>
          </div>
          {service?.thumb && (
            <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--bg-muted)]">
              <img
                src={service.thumb}
                alt={pageHeading}
                className="absolute inset-0 m-auto max-h-[80%] max-w-[80%] object-contain"
              />
            </div>
          )}
        </div>
      </div>

      {/* Mode & Related Gallery Switcher */}
      {(galleries.length > 0 || (service && galleries.length > 0)) && (
        <div className="mt-4 flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
          {galleries.map((g) => {
            const active =
              viewMode === "gallery" &&
              g.group === activeGroup &&
              (g.sub ?? "Semua") === activeSub;
            return (
              <button
                key={`${g.group}-${g.sub ?? ""}-${g.label}`}
                type="button"
                onClick={() => {
                  setViewMode("gallery");
                  setActiveGroup(g.group);
                  setActiveTitle(g.label);
                  setActiveSub(g.sub ?? "Semua");
                  setLimit(BATCH_SIZE);
                  setQuery("");
                }}
                className={`h-9 shrink-0 rounded-full border px-3.5 text-xs font-semibold transition-colors ${
                  active
                    ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--bg)]"
                    : "border-[var(--border)] bg-[var(--bg-card)] text-[var(--ink-body)]"
                }`}
              >
                {g.label}
              </button>
            );
          })}

          {service && (
            <button
              type="button"
              onClick={() => {
                setViewMode("options");
                setQuery("");
              }}
              className={`h-9 shrink-0 rounded-full border px-3.5 text-xs font-semibold transition-colors ${
                viewMode === "options"
                  ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--bg)]"
                  : "border-[var(--border)] bg-[var(--bg-card)] text-[var(--ink-body)]"
              }`}
            >
              Daftar Paket ({serviceItems.length})
            </button>
          )}
        </div>
      )}

      {/* Search + Tandai Semua Toolbar */}
      <div className="mt-3 space-y-2.5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]" />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setLimit(BATCH_SIZE);
            }}
            placeholder={
              viewMode === "gallery"
                ? "Cari nama atau kode gambar..."
                : "Cari item layanan..."
            }
            className="h-11 w-full rounded-full border border-[var(--border-strong)] bg-[var(--bg-card)] pl-10 pr-10 text-xs text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--cobalt)] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Hapus pencarian"
              className="absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full bg-[var(--bg-muted)] text-[var(--ink)]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {viewMode === "gallery" && groupData && groupData.subs.length > 0 && (
          <div className="flex gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
            {["Semua", ...groupData.subs].map((sub) => {
              const active = activeSub === sub;
              return (
                <button
                  key={sub}
                  type="button"
                  onClick={() => {
                    setActiveSub(sub);
                    setLimit(BATCH_SIZE);
                  }}
                  className={`h-8 shrink-0 rounded-full px-3 text-[11px] font-semibold transition-colors ${
                    active
                      ? "bg-[var(--cobalt)] text-[var(--cobalt-ink)]"
                      : "bg-[var(--bg-muted)] text-[var(--ink-body)]"
                  }`}
                >
                  {sub}
                </button>
              );
            })}
          </div>
        )}

        {/* Tandai Semua Action Bar */}
        {viewMode === "gallery" && !loadingAssets && filteredItems.length > 0 && (
          <div className="flex items-center justify-between gap-2 rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] px-3.5 py-2.5">
            <span className="tabular-nums text-[11.5px] font-semibold text-[var(--ink-muted)]">
              {isAllGallerySelected
                ? `Semua ${filteredItems.length.toLocaleString("id-ID")} item ditandai`
                : `${filteredItems.length.toLocaleString("id-ID")} item tersedia`}
            </span>
            <button
              type="button"
              onClick={() =>
                onToggleAllCategory(
                  currentPackId,
                  activeGroup,
                  activeTitle,
                  activeSub,
                  filteredItems[0].p,
                  filteredItems.length,
                )
              }
              className={`inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[11px] font-bold transition-transform active:scale-95 ${
                isAllGallerySelected
                  ? "bg-[var(--ink)] text-[var(--bg)]"
                  : "bg-[var(--lime)] text-[var(--lime-ink)]"
              }`}
            >
              <CheckCheck className="h-3.5 w-3.5" />
              <span>
                {isAllGallerySelected
                  ? "Semua Ditandai · Batal"
                  : `Tandai Semua (${filteredItems.length.toLocaleString("id-ID")})`}
              </span>
            </button>
          </div>
        )}

        {viewMode === "options" && service && filteredServiceItems.length > 0 && (
          <div className="flex items-center justify-between gap-2 rounded-2xl border border-[var(--border)] bg-[var(--bg-card)] px-3.5 py-2.5">
            <span className="tabular-nums text-[11.5px] font-semibold text-[var(--ink-muted)]">
              {markedServiceCount} / {serviceItems.length} ditandai
            </span>
            <button
              type="button"
              onClick={() => onToggleAllServiceItems(service)}
              className={`inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-[11px] font-bold transition-transform active:scale-95 ${
                allServiceSelected
                  ? "bg-[var(--ink)] text-[var(--bg)]"
                  : "bg-[var(--lime)] text-[var(--lime-ink)]"
              }`}
            >
              <CheckCheck className="h-3.5 w-3.5" />
              <span>
                {allServiceSelected
                  ? "Semua Ditandai · Batal"
                  : `Tandai Semua (${serviceItems.length})`}
              </span>
            </button>
          </div>
        )}
      </div>

      {/* Main Content Grid */}
      {viewMode === "gallery" ? (
        <div className="mt-4">
          {loadingAssets || !groupData ? (
            <div className="grid grid-cols-3 gap-2.5">
              {Array.from({ length: 9 }).map((_, idx) => (
                <div
                  key={idx}
                  className="aspect-square animate-pulse rounded-2xl bg-[var(--bg-muted)]"
                />
              ))}
            </div>
          ) : visibleItems.length === 0 ? (
            <div className="ed-card rounded-3xl p-8 text-center">
              <p className="text-sm font-bold text-[var(--ink)]">
                Item tidak ditemukan
              </p>
              <p className="mt-1 text-xs text-[var(--ink-muted)]">
                Coba kata kunci lain atau pilih tab &quot;Semua&quot;.
              </p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-3 gap-2.5">
                {visibleItems.map((item) => {
                  const selected = selectedMap.get(item.p);
                  const marked = Boolean(selected) || isAllGallerySelected;
                  return (
                    <button
                      key={item.p}
                      type="button"
                      onClick={() => openAssetFocus(item)}
                      className={`ed-card relative flex flex-col rounded-2xl p-1.5 text-left transition-transform active:scale-[0.97] ${
                        marked ? "ring-2 ring-[var(--cobalt)]" : ""
                      }`}
                    >
                      <span
                        className={`tabular-nums absolute right-2 top-2 z-10 flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-[10px] font-bold ${
                          marked
                            ? "bg-[var(--cobalt)] text-[var(--cobalt-ink)]"
                            : "bg-[var(--bg-card)]/90 border border-[var(--border)] text-[var(--ink-muted)]"
                        }`}
                      >
                        {selected ? (
                          `×${selected.quantity.toLocaleString("id-ID")}`
                        ) : isAllGallerySelected ? (
                          <Check className="h-3 w-3" />
                        ) : (
                          <Plus className="h-3 w-3" />
                        )}
                      </span>

                      <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-[var(--bg-muted)]">
                        <img
                          src={item.p}
                          alt={item.n}
                          loading="lazy"
                          className="absolute inset-0 m-auto max-h-[82%] max-w-[82%] object-contain"
                        />
                      </div>

                      <span className="mt-1.5 line-clamp-2 min-h-[28px] px-0.5 text-[10.5px] font-semibold leading-tight text-[var(--ink)]">
                        {item.n}
                      </span>
                    </button>
                  );
                })}
              </div>

              {hasMore && (
                <div className="mt-5 text-center">
                  <button
                    type="button"
                    onClick={() => setLimit((l) => l + BATCH_SIZE)}
                    className="h-10 rounded-full border border-[var(--border-strong)] bg-[var(--bg-card)] px-6 text-xs font-bold text-[var(--ink)] active:scale-95"
                  >
                    Tampilkan lebih banyak (
                    {(filteredItems.length - visibleItems.length).toLocaleString(
                      "id-ID",
                    )}{" "}
                    lagi)
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-2.5">
          {filteredServiceItems.map((label) => {
            const saved = service
              ? draftQtyById.get(`ts-${service.id}-${label}`)
              : undefined;
            return (
              <div
                key={label}
                className={`ed-card flex flex-col justify-between rounded-2xl p-3 ${
                  saved ? "ring-2 ring-[var(--cobalt)]" : ""
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => openServiceFocus(label)}
                    className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-[var(--bg-muted)]"
                    aria-label={`Atur qty ${label}`}
                  >
                    {service?.thumb && (
                      <img
                        src={service.thumb}
                        alt={label}
                        className="absolute inset-0 m-auto max-h-[78%] max-w-[78%] object-contain"
                      />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (!service) return;
                      if (saved) {
                        onRemoveDraftById(saved.id);
                      } else {
                        onSaveServiceItemQty(service, label, 1);
                      }
                    }}
                    aria-label={saved ? `Hapus ${label}` : `Tandai ${label}`}
                    className={`flex h-7 min-w-7 items-center justify-center rounded-full border px-1.5 text-[10px] font-bold transition-colors ${
                      saved
                        ? "border-[var(--cobalt)] bg-[var(--cobalt)] text-[var(--cobalt-ink)]"
                        : "border-[var(--border)] bg-[var(--bg)] text-[var(--ink-muted)]"
                    }`}
                  >
                    {saved ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      <Plus className="h-3.5 w-3.5" />
                    )}
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => openServiceFocus(label)}
                  className="mt-2.5 text-left"
                >
                  <span className="line-clamp-2 text-[13px] font-bold leading-snug text-[var(--ink)]">
                    {label}
                  </span>
                  <span className="mt-1 inline-block text-[11px] font-semibold text-[var(--cobalt)]">
                    {saved
                      ? `Qty: ${saved.quantity.toLocaleString("id-ID")} · Ketuk ubah`
                      : "Ketuk atur qty"}
                  </span>
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Floating Editorial Cart Pill Bar */}
      {cartTotalCount > 0 && !focusTarget && (
        <div className="fixed bottom-4 left-1/2 z-30 w-full max-w-[428px] -translate-x-1/2 px-2">
          <button
            type="button"
            onClick={onOpenCart}
            className="flex w-full items-center justify-between gap-3 rounded-full bg-[var(--midnight)] px-4 py-3 text-[var(--midnight-ink)] shadow-xl active:scale-[0.98] transition-transform"
          >
            <span className="inline-flex items-center gap-2 text-xs font-bold">
              <ShoppingBag className="h-4 w-4 text-[var(--lime)]" />
              <span>{cartTotalCount} item di keranjang</span>
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--lime)] px-3 py-1 text-[11px] font-bold text-[var(--lime-ink)]">
              <span>Lihat Keranjang</span>
              <ArrowRight className="h-3 w-3" />
            </span>
          </button>
        </div>
      )}

      {/* Frosted-Blur Item Quantity Focused Overlay (1, 5, 10, 100, 500, 1000 + Custom) */}
      {focusTarget && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-[rgba(27,32,52,0.45)] p-3 backdrop-blur-md"
          onClick={() => setFocusTarget(null)}
        >
          <motion.div
            initial={{ y: 24, opacity: 0.9 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ type: "spring", stiffness: 360, damping: 30 }}
            className="ed-card w-full max-w-[440px] rounded-3xl p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <span className="inline-block rounded-full bg-[var(--lime)] px-2.5 py-0.5 text-[10px] font-bold text-[var(--lime-ink)]">
                  {focusTarget.kind === "asset"
                    ? focusTarget.item.s === "Semua"
                      ? activeTitle
                      : focusTarget.item.s
                    : pageHeading}
                </span>
                <h3 className="display-font mt-1.5 text-base font-extrabold text-[var(--ink)]">
                  {focusTarget.kind === "asset"
                    ? focusTarget.item.n
                    : focusTarget.label}
                </h3>
                {focusTarget.kind === "asset" && (
                  <p className="mono-font mt-0.5 text-[10.5px] text-[var(--ink-muted)]">
                    Kode: {focusTarget.item.c}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => setFocusTarget(null)}
                aria-label="Tutup detail"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--bg-muted)] text-[var(--ink)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="relative mt-3 h-40 w-full overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--bg-muted)]">
              <img
                src={
                  focusTarget.kind === "asset"
                    ? focusTarget.item.p
                    : (service?.thumb ?? "")
                }
                alt={
                  focusTarget.kind === "asset"
                    ? focusTarget.item.n
                    : focusTarget.label
                }
                className="absolute inset-0 m-auto max-h-[82%] max-w-[82%] object-contain"
              />
            </div>

            <div className="mt-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-[var(--ink)]">
                  Jumlah Custom (Qty)
                </span>
                <div className="flex items-center rounded-full border border-[var(--border-strong)] bg-[var(--bg)] p-0.5">
                  <button
                    type="button"
                    onClick={() => setQtyInput((q) => Math.max(1, q - 1))}
                    aria-label="Kurangi jumlah"
                    className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--ink)] active:bg-[var(--bg-muted)]"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <input
                    type="number"
                    inputMode="numeric"
                    min={1}
                    value={qtyInput}
                    onChange={(e) => {
                      const val = parseInt(e.target.value, 10);
                      setQtyInput(Number.isFinite(val) && val > 0 ? val : 1);
                    }}
                    className="tabular-nums w-20 bg-transparent text-center text-xs font-extrabold text-[var(--ink)] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setQtyInput((q) => q + 1)}
                    aria-label="Tambah jumlah"
                    className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--ink)] active:bg-[var(--bg-muted)]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                {QTY_PRESETS.map((presetQty) => {
                  const active = qtyInput === presetQty;
                  return (
                    <button
                      key={presetQty}
                      type="button"
                      onClick={() => setQtyInput(presetQty)}
                      className={`tabular-nums h-9 rounded-full border text-xs font-semibold transition-colors ${
                        active
                          ? "border-[var(--cobalt)] bg-[var(--lime)] text-[var(--lime-ink)]"
                          : "border-[var(--border)] bg-[var(--bg)] text-[var(--ink-body)]"
                      }`}
                    >
                      {presetQty.toLocaleString("id-ID")}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-4 flex items-center gap-2">
              {focusIsSaved && (
                <button
                  type="button"
                  onClick={handleRemoveFocus}
                  aria-label="Hapus item"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-red-300 bg-red-50 text-red-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}

              <button
                type="button"
                onClick={handleSaveFocus}
                className="h-11 flex-1 rounded-full bg-[var(--cobalt)] px-4 text-xs font-bold text-[var(--cobalt-ink)] active:scale-[0.98]"
              >
                {focusIsSaved
                  ? `Perbarui (×${qtyInput.toLocaleString("id-ID")})`
                  : `+ Masuk Keranjang (×${qtyInput.toLocaleString("id-ID")})`}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </motion.div>
  );
}
