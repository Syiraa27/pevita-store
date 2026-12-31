import { motion } from "framer-motion";
import {
  ArrowLeft,
  Check,
  CheckCheck,
  Plus,
  Search,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import {
  formatShortRate,
  getAssetPricing,
  getGalleryPackAllPrice,
  getServiceOptionPricing,
  getServicePackHint,
} from "../data/pricing";
import { getServiceOptionThumb } from "../data/townshipServices";
import { formatRupiah } from "../utils/format";
import {
  UI_COPY,
  getAssetName,
  getAssetSearchText,
  getAssetSubLabel,
  getGalleryTabLabel,
  getServiceOptionLabel,
  getServiceTitle,
  type Lang,
} from "../i18n";
import type {
  AssetGroupId,
  AssetItem,
  OrderDraftItem,
  SelectedAssetEntry,
  TownshipAssetMap,
  TownshipServiceCategory,
} from "../types/store";
import {
  KineticChars,
  KineticSequenceItem,
  KineticWordStream,
} from "./KineticText";

interface CategoryDetailViewProps {
  service: TownshipServiceCategory | null;
  lang: Lang;
  directGalleryGroup?: AssetGroupId;
  directGalleryLabel?: string;
  directGallerySub?: string;
  assets: TownshipAssetMap | null;
  loadingAssets: boolean;
  selectedAssets: SelectedAssetEntry[];
  draftItems: OrderDraftItem[];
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
  onOpenAssetPage: (
    group: AssetGroupId,
    item: AssetItem,
    categoryTitle: string,
  ) => void;
  onOpenServiceOptionPage: (
    service: TownshipServiceCategory,
    optionLabel: string,
  ) => void;
}

const BATCH_SIZE = 60;

export function CategoryDetailView({
  service,
  lang,
  directGalleryGroup,
  directGalleryLabel,
  directGallerySub,
  assets,
  loadingAssets,
  selectedAssets,
  draftItems,
  onBack,
  onSaveAssetQty,
  onToggleAllCategory,
  onRemoveAsset,
  onSaveServiceItemQty,
  onRemoveDraftById,
  onToggleAllServiceItems,
  onOpenAssetPage,
  onOpenServiceOptionPage,
}: CategoryDetailViewProps) {
  const t = UI_COPY[lang];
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

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
    setQuery("");
    setLimit(BATCH_SIZE);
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
  const activeGalleryTab = galleries.find(
    (g) =>
      g.group === activeGroup &&
      (g.sub ?? "Semua") === activeSub &&
      g.label === activeTitle,
  );
  const activeTabHasPresetSub = Boolean(
    directGallerySub || activeGalleryTab?.sub,
  );

  const filteredItems = useMemo(() => {
    if (!groupData) return [];
    const q = query.trim().toLowerCase();
    return groupData.items.filter((item) => {
      if (activeSub !== "Semua" && item.s !== activeSub) return false;
      if (q) {
        return getAssetSearchText(item).includes(q);
      }
      return true;
    });
  }, [groupData, activeSub, query]);

  const visibleItems = filteredItems.slice(0, limit);
  const hasMore = visibleItems.length < filteredItems.length;

  const currentPackId = `all:${activeGroup}:${activeSub}`;
  const hasExplicitPack = useMemo(
    () => selectedAssets.some((e) => e.packId === currentPackId),
    [selectedAssets, currentPackId],
  );
  const selectedCountInGallery = useMemo(
    () => filteredItems.filter((item) => selectedMap.has(item.p)).length,
    [filteredItems, selectedMap],
  );
  const isAllGallerySelected =
    hasExplicitPack ||
    (filteredItems.length > 0 &&
      filteredItems.length <= 40 &&
      selectedCountInGallery === filteredItems.length);

  const serviceItems = service?.items ?? [];
  const filteredServiceItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return serviceItems;
    return serviceItems.filter(
      (label) =>
        label.toLowerCase().includes(q) ||
        getServiceOptionLabel(label, "en").toLowerCase().includes(q),
    );
  }, [serviceItems, query]);

  const allServiceSelected =
    Boolean(service) &&
    serviceItems.length > 0 &&
    serviceItems.every((label) => draftQtyById.has(`ts-${service!.id}-${label}`));

  const markedServiceCount = service
    ? serviceItems.filter((label) => draftQtyById.has(`ts-${service.id}-${label}`))
        .length
    : 0;

  const pageHeading = service
    ? getServiceTitle(service, lang)
    : directGalleryLabel
      ? getGalleryTabLabel(directGalleryLabel, lang)
      : getGalleryTabLabel(activeTitle, lang);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="px-4 pb-10 pt-3"
    >
      <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
        <span className="mono-font text-[11px] font-medium text-[var(--ink-muted)]">
          {viewMode === "gallery"
            ? t.catCrumbGal(filteredItems.length.toLocaleString("id-ID"))
            : t.catCrumbOpt(serviceItems.length)}
        </span>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-card)] px-3.5 text-xs font-bold text-[var(--ink)] active:scale-95"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>{t.backAllCatalog}</span>
        </button>
      </div>

      {/* Editorial Heading with Gradual Reveal */}
      <div className="mt-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <KineticChars
              as="h1"
              immediate
              delay={0.06}
              stagger={0.07}
              text={pageHeading}
              className="display-font text-[26px] font-extrabold leading-[1.08] tracking-tight text-[var(--ink)]"
              triggerKey={`cat-head-${pageHeading}`}
            />
            <KineticWordStream
              as="p"
              immediate
              delay={0.18}
              stagger={0.036}
              className="mt-1 text-xs leading-relaxed text-[var(--ink-muted)]"
              text={
                galleries.length > 0
                  ? t.catSubWithGallery
                  : t.catSubOptionsOnly
              }
              triggerKey={`cat-sub-${pageHeading}`}
            />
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

      {/* Sliding layoutId Tab Switcher */}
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
                className={`relative h-9 shrink-0 rounded-full px-3.5 text-xs font-semibold ${
                  active ? "text-[var(--bg)]" : "text-[var(--ink-body)]"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="categoryGalPillBg"
                    className="absolute inset-0 rounded-full bg-[var(--ink)]"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                  />
                )}
                {!active && (
                  <span className="absolute inset-0 rounded-full border border-[var(--border)] bg-[var(--bg-card)]" />
                )}
                <span className="relative z-10">
                  {getGalleryTabLabel(g.label, lang)}
                </span>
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
              className={`relative h-9 shrink-0 rounded-full px-3.5 text-xs font-semibold ${
                viewMode === "options"
                  ? "text-[var(--bg)]"
                  : "text-[var(--ink-body)]"
              }`}
            >
              {viewMode === "options" ? (
                <motion.span
                  layoutId="categoryGalPillBg"
                  className="absolute inset-0 rounded-full bg-[var(--ink)]"
                  transition={{ type: "spring", stiffness: 380, damping: 30 }}
                />
              ) : (
                <span className="absolute inset-0 rounded-full border border-[var(--border)] bg-[var(--bg-card)]" />
              )}
              <span className="relative z-10">
                {t.packageAllTab(serviceItems.length)}
              </span>
            </button>
          )}
        </div>
      )}

      {/* Search + Tandai Semua */}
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
                ? t.searchAssetPlaceholder
                : t.searchServicePlaceholder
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

        {viewMode === "gallery" && !activeTabHasPresetSub && groupData && groupData.subs.length > 0 && (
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
                  className={`relative h-8 shrink-0 rounded-full px-3 text-[11px] font-semibold ${
                    active ? "text-[var(--cobalt-ink)]" : "text-[var(--ink-body)]"
                  }`}
                >
                  {active ? (
                    <motion.span
                      layoutId="categorySubPillBg"
                      className="absolute inset-0 rounded-full bg-[var(--cobalt)]"
                      transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    />
                  ) : (
                    <span className="absolute inset-0 rounded-full bg-[var(--bg-muted)]" />
                  )}
                  <span className="relative z-10">
                    {getAssetSubLabel(sub, lang)}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {viewMode === "gallery" && !loadingAssets && filteredItems.length > 0 && (() => {
          const packAllPrice = getGalleryPackAllPrice(activeGroup, activeSub);
          const statIndivRaw =
            activeGroup === "statistic" ? selectedCountInGallery * 10000 : 0;
          const achIndivRaw =
            activeGroup === "achievements" ? selectedCountInGallery * 5000 : 0;
          const isStatBundleCapped =
            (activeGroup === "statistic" && (hasExplicitPack || statIndivRaw > 50000)) ||
            (activeGroup === "achievements" && (hasExplicitPack || achIndivRaw > 50000));
          return (
          <div
            className={`flex items-center justify-between gap-2.5 rounded-2xl border px-3.5 py-3 transition-colors ${
              packAllPrice > 0 && isAllGallerySelected
                ? "border-[var(--lime)] bg-[var(--lime)]/18"
                : "border-[var(--border)] bg-[var(--bg-card)]"
            }`}
          >
            <div className="min-w-0">
              <span className="tabular-nums block text-[11.5px] font-semibold text-[var(--ink-muted)]">
                {isAllGallerySelected
                  ? t.allMarkedGallery(filteredItems.length.toLocaleString("id-ID"))
                  : t.availableGallery(filteredItems.length.toLocaleString("id-ID"))}
              </span>
              {packAllPrice > 0 && (
                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                  <span className="tabular-nums inline-flex items-center gap-1.5 rounded-full bg-[var(--lime)] px-2.5 py-0.5 text-[11px] font-extrabold text-[var(--lime-ink)]">
                    <span>
                      {activeSub !== "Semua"
                        ? lang === "en"
                          ? "Category Bundle"
                          : "Paket Kategori"
                        : activeGroup === "barn"
                          ? lang === "en"
                            ? `Bundle All ${filteredItems.length.toLocaleString("id-ID")} (@250 pcs)`
                            : `Paket All ${filteredItems.length.toLocaleString("id-ID")} (@250 pcs)`
                        : lang === "en"
                          ? `Bundle All ${filteredItems.length.toLocaleString("id-ID")}`
                          : `Paket Bundle All ${filteredItems.length.toLocaleString("id-ID")}`}
                    </span>
                    <span>·</span>
                    <span>{formatRupiah(packAllPrice, lang)}</span>
                  </span>
                  {activeGroup === "statistic" && (
                    <span className="tabular-nums text-[10.5px] font-semibold text-[var(--ink-muted)] line-through">
                      {formatRupiah(filteredItems.length * 10000, lang)}
                    </span>
                  )}
                  {activeGroup === "achievements" && (
                    <span className="tabular-nums text-[10.5px] font-semibold text-[var(--ink-muted)] line-through">
                      {formatRupiah(filteredItems.length * 5000, lang)}
                    </span>
                  )}
                </div>
              )}
              {isStatBundleCapped && !hasExplicitPack && (
                <span className="mt-1 block text-[10.5px] font-bold text-[var(--ink)]">
                  {lang === "en"
                    ? "Auto-capped at Rp 50.000 Bundle in cart"
                    : "Otomatis kena harga Bundle Rp 50.000 di keranjang"}
                </span>
              )}
            </div>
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
              className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[11px] font-bold transition-transform active:scale-95 ${
                hasExplicitPack
                  ? "bg-[var(--ink)] text-[var(--bg)]"
                  : "bg-[var(--lime)] text-[var(--lime-ink)]"
              }`}
            >
              <CheckCheck className="h-3.5 w-3.5" />
              <span>
                {hasExplicitPack
                  ? t.markAllDone
                  : packAllPrice > 0
                    ? `${lang === "en" ? "All" : "Semua"} · ${formatRupiah(packAllPrice, lang)}`
                    : t.markAllBtn(filteredItems.length.toLocaleString("id-ID"))}
              </span>
            </button>
          </div>
          );
        })()}

        {viewMode === "options" && service && filteredServiceItems.length > 0 && (() => {
          const packHint = getServicePackHint(service.id, lang);
          const statOptBundleCapped =
            service.id === "statistik" && markedServiceCount >= 6;
          return (
          <div
            className={`flex items-center justify-between gap-2.5 rounded-2xl border px-3.5 py-3 transition-colors ${
              packHint && (allServiceSelected || statOptBundleCapped)
                ? "border-[var(--lime)] bg-[var(--lime)]/18"
                : "border-[var(--border)] bg-[var(--bg-card)]"
            }`}
          >
            <div className="min-w-0">
              <span className="tabular-nums block text-[11.5px] font-semibold text-[var(--ink-muted)]">
                {t.markedFraction(markedServiceCount, serviceItems.length)}
              </span>
              {packHint && (
                <span className="tabular-nums mt-1 inline-block rounded-full bg-[var(--lime)] px-2.5 py-0.5 text-[10.5px] font-extrabold text-[var(--lime-ink)]">
                  {packHint}
                </span>
              )}
              {statOptBundleCapped && (
                <span className="mt-1 block text-[10.5px] font-bold text-[var(--ink)]">
                  {lang === "en"
                    ? "Auto-capped at Rp 50.000 Bundle in cart"
                    : "Otomatis kena harga Bundle Rp 50.000 di keranjang"}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => onToggleAllServiceItems(service)}
              className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-[11px] font-bold transition-transform active:scale-95 ${
                allServiceSelected
                  ? "bg-[var(--ink)] text-[var(--bg)]"
                  : "bg-[var(--lime)] text-[var(--lime-ink)]"
              }`}
            >
              <CheckCheck className="h-3.5 w-3.5" />
              <span>
                {allServiceSelected
                  ? t.markAllDone
                  : service.id === "statistik"
                    ? `${lang === "en" ? "All" : "Semua"} · Rp 50.000`
                    : t.markAllBtn(String(serviceItems.length))}
              </span>
            </button>
          </div>
          );
        })()}
      </div>

      {/* Main Grid with Scroll Fade Reveal */}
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
                {t.assetNotFound}
              </p>
              <p className="mt-1 text-xs text-[var(--ink-muted)]">
                {t.assetNotFoundHint}
              </p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-3 gap-2.5">
                {visibleItems.map((item, idx) => {
                  const selected = selectedMap.get(item.p);
                  const marked = Boolean(selected) || hasExplicitPack;
                  const displayName = getAssetName(item, lang);
                  const assetSpec = getAssetPricing(activeGroup, item);
                  const isUnitItem = assetSpec.mode === "unit";
                  const quickQty =
                    assetSpec.mode === "qty" || assetSpec.mode === "tiered"
                      ? assetSpec.baseQty
                      : 1;
                  const shortRate = formatShortRate(assetSpec, lang);
                  return (
                    <KineticSequenceItem
                      key={item.p}
                      index={idx % 6}
                      immediate={idx < 9}
                      triggerKey={`gal-${item.p}`}
                      className="cv-grid-item"
                    >
                      <div
                        className={`ed-card relative flex h-full flex-col rounded-2xl p-1.5 transition-transform active:scale-[0.97] ${
                          marked ? "ring-2 ring-[var(--cobalt)]" : ""
                        }`}
                      >
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (selected) {
                              onRemoveAsset(item.p);
                            } else {
                              onSaveAssetQty(activeGroup, item, quickQty);
                            }
                          }}
                          aria-label={
                            selected
                              ? `Hapus cepat ${item.n}`
                              : `Tandai cepat ${item.n}`
                          }
                          className={`tabular-nums absolute right-2 top-2 z-10 flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-[10px] font-bold ${
                            marked
                              ? "bg-[var(--cobalt)] text-[var(--cobalt-ink)]"
                              : "border border-[var(--border)] bg-[var(--bg-card)]/90 text-[var(--ink-muted)]"
                          }`}
                        >
                          {selected ? (
                            isUnitItem ? (
                              <Check className="h-3 w-3" />
                            ) : (
                              `×${selected.quantity.toLocaleString("id-ID")}`
                            )
                          ) : hasExplicitPack ? (
                            <Check className="h-3 w-3" />
                          ) : (
                            <Plus className="h-3 w-3" />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            onOpenAssetPage(activeGroup, item, activeTitle)
                          }
                          className="flex flex-1 flex-col text-left"
                        >
                          <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-[var(--bg-muted)]" data-protect-media="true">
                            <img
                              src={item.p}
                              alt={displayName}
                              loading="lazy"
                              decoding="async"
                              className="absolute inset-0 m-auto max-h-[82%] max-w-[82%] object-contain"
                            />
                          </div>

                          <span className="mt-1.5 line-clamp-2 min-h-[26px] px-0.5 text-[10.5px] font-semibold leading-tight text-[var(--ink)]">
                            {displayName}
                          </span>
                          <span className="display-font tabular-nums mt-0.5 truncate px-0.5 text-[10.5px] font-bold text-[var(--ink)]">
                            {shortRate}
                          </span>
                        </button>
                      </div>
                    </KineticSequenceItem>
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
                    {t.loadMore(
                      (filteredItems.length - visibleItems.length).toLocaleString(
                        "id-ID",
                      ),
                    )}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-2.5">
          {filteredServiceItems.map((label, idx) => {
            const saved = service
              ? draftQtyById.get(`ts-${service.id}-${label}`)
              : undefined;
            const displayLabel = getServiceOptionLabel(label, lang);
            const optSpec = service
              ? getServiceOptionPricing(service.id, label)
              : { mode: "quote" as const, basePrice: 0, baseQty: 1 };
            const isUnitOpt = optSpec.mode === "unit";
            const quickQty =
              optSpec.mode === "qty" || optSpec.mode === "tiered"
                ? optSpec.baseQty
                : 1;
            const rateLabel = formatShortRate(optSpec, lang);
            return (
              <KineticSequenceItem
                key={label}
                index={idx % 6}
                immediate={idx < 6}
                triggerKey={`opt-${label}`}
              >
                <div
                  className={`ed-card flex h-full flex-col justify-between rounded-2xl p-3 ${
                    saved ? "ring-2 ring-[var(--cobalt)]" : ""
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        service && onOpenServiceOptionPage(service, label)
                      }
                      className="relative h-11 w-11 shrink-0 overflow-hidden rounded-xl bg-[var(--bg-muted)]"
                      aria-label={`Buka detail ${label}`}
                    >
                      {getServiceOptionThumb(service, label) && (
                        <img
                          src={getServiceOptionThumb(service, label)}
                          alt={label}
                          decoding="async"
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
                          onSaveServiceItemQty(service, label, quickQty);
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
                    onClick={() =>
                      service && onOpenServiceOptionPage(service, label)
                    }
                    className="mt-2.5 text-left"
                  >
                    <span className="line-clamp-2 text-[13px] font-bold leading-snug text-[var(--ink)]">
                      {displayLabel}
                    </span>
                    <span className="display-font tabular-nums mt-1 block text-[11.5px] font-bold text-[var(--ink)]">
                      {rateLabel}
                    </span>
                    <span
                      className={`mt-0.5 inline-block text-[10.5px] font-semibold ${
                        saved ? "text-[var(--ink-body)]" : "text-[var(--ink-muted)]"
                      }`}
                    >
                      {saved
                        ? isUnitOpt
                          ? t.unitSavedDetail
                          : t.qtySavedDetail(saved.quantity.toLocaleString("id-ID"))
                        : isUnitOpt
                          ? t.tapUnitLabel
                          : t.qtySetTap}
                    </span>
                  </button>
                </div>
              </KineticSequenceItem>
            );
          })}
        </div>
      )}
    </motion.div>
  );
}
