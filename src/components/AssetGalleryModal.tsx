import { motion } from "framer-motion";
import { Check, CheckCheck, ListChecks, Minus, Plus, Search, Trash2, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type {
  AssetGroupId,
  AssetItem,
  GalleryLink,
  SelectedAssetEntry,
  TownshipAssetMap,
} from "../types/store";

interface AssetGalleryModalProps {
  isOpen: boolean;
  title: string;
  initialGroup: AssetGroupId;
  initialSub?: string;
  relatedGalleries?: GalleryLink[];
  assets: TownshipAssetMap | null;
  loadingAssets: boolean;
  selectedAssets: SelectedAssetEntry[];
  onClose: () => void;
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
  onOpenOptions?: () => void;
  onRemoveAsset: (pathOrPackId: string) => void;
  onOpenCart: () => void;
}

const BATCH_SIZE = 60;

const UNLOCK_GROUPS = new Set<AssetGroupId>([
  "profile",
  "skin",
  "decoration",
  "stickers",
  "achievements",
  "buildings",
  "statistic",
  "perks",
  "market",
]);

function getPresets(group: AssetGroupId): Array<{ label: string; qty: number; modeLabel?: string }> {
  if (group === "currency") {
    return [
      { label: "10rb", qty: 10000 },
      { label: "100rb", qty: 100000 },
      { label: "500rb", qty: 500000 },
      { label: "1 Jt", qty: 1000000 },
    ];
  }
  if (UNLOCK_GROUPS.has(group)) {
    return [
      { label: "×1", qty: 1 },
      { label: "×5", qty: 5 },
      { label: "×10", qty: 10 },
      { label: "All Unlock", qty: 1, modeLabel: "All Unlock" },
    ];
  }
  return [
    { label: "×1", qty: 1 },
    { label: "×10", qty: 10 },
    { label: "×50", qty: 50 },
    { label: "×100", qty: 100 },
  ];
}

function formatShortQty(qty: number, modeLabel?: string): string {
  if (modeLabel) return "All";
  if (qty >= 1000000) return `${Math.round(qty / 100000) / 10}Jt`;
  if (qty >= 1000) return `${Math.round(qty / 100) / 10}rb`;
  return `×${qty}`;
}

export function AssetGalleryModal({
  isOpen,
  title,
  initialGroup,
  initialSub,
  relatedGalleries,
  assets,
  loadingAssets,
  selectedAssets,
  onClose,
  onSaveAssetQty,
  onToggleAllCategory,
  onOpenOptions,
  onRemoveAsset,
  onOpenCart,
}: AssetGalleryModalProps) {
  const [activeGroup, setActiveGroup] = useState<AssetGroupId>(initialGroup);
  const [activeTitle, setActiveTitle] = useState<string>(title);
  const [activeSub, setActiveSub] = useState<string>(initialSub ?? "Semua");
  const [query, setQuery] = useState<string>("");
  const [limit, setLimit] = useState<number>(BATCH_SIZE);
  const [previewItem, setPreviewItem] = useState<AssetItem | null>(null);
  const [qtyInput, setQtyInput] = useState<number>(1);
  const [modeLabel, setModeLabel] = useState<string | undefined>(undefined);

  useEffect(() => {
    if (isOpen) {
      setActiveGroup(initialGroup);
      setActiveTitle(title);
      setActiveSub(initialSub ?? "Semua");
      setQuery("");
      setLimit(BATCH_SIZE);
      setPreviewItem(null);
    }
  }, [isOpen, initialGroup, initialSub, title]);

  const selectedMap = useMemo(() => {
    const m = new Map<string, SelectedAssetEntry>();
    for (const entry of selectedAssets) {
      if (!entry.packId) {
        m.set(entry.item.p, entry);
      }
    }
    return m;
  }, [selectedAssets]);

  const currentPackId = `all:${activeGroup}:${activeSub}`;
  const isAllCategorySelected = useMemo(
    () => selectedAssets.some((e) => e.packId === currentPackId),
    [selectedAssets, currentPackId],
  );

  const openDetail = (item: AssetItem) => {
    const existing = selectedMap.get(item.p);
    setPreviewItem(item);
    setQtyInput(existing ? existing.quantity : activeGroup === "currency" ? 100000 : 1);
    setModeLabel(existing?.modeLabel);
  };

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

  if (!isOpen) return null;

  const visibleItems = filteredItems.slice(0, limit);
  const hasMore = visibleItems.length < filteredItems.length;
  const presets = getPresets(activeGroup);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 overscroll-none"
      role="dialog"
      aria-modal="true"
      aria-label={`Galeri ${activeTitle}`}
      onClick={onClose}
    >
      <motion.div
        initial={{ y: 32, opacity: 0.92 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 360, damping: 32 }}
        onClick={(e) => e.stopPropagation()}
        className="relative flex h-[86svh] w-full max-w-[460px] flex-col overflow-hidden rounded-t-3xl bg-white shadow-xl"
      >
        <div className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-[#D8DBD1]" />

        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#E5E6DF] px-4 py-3">
          <div className="min-w-0">
            <h2 className="truncate text-base font-extrabold text-[#1B2019]">
              {activeTitle}
            </h2>
            <p className="tabular-nums text-[11px] text-[#62685F]">
              {loadingAssets
                ? "Memuat daftar gambar..."
                : `${filteredItems.length.toLocaleString("id-ID")} item. Ketuk gambar untuk atur jumlah.`}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            {onOpenOptions && (
              <button
                type="button"
                onClick={onOpenOptions}
                className="inline-flex h-9 items-center gap-1 rounded-full border border-[#D4D7CE] bg-[#F6F6F2] px-3 text-[11px] font-semibold text-[#1B2019] active:scale-95"
              >
                <ListChecks className="h-3.5 w-3.5 text-[#2F4F24]" />
                Opsi Lain
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup galeri"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F1F1EC] text-[#373D35] active:scale-95"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="shrink-0 space-y-2 border-b border-[#E5E6DF] px-4 py-2.5">
          {relatedGalleries && relatedGalleries.length > 1 && (
            <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5">
              {relatedGalleries.map((g) => {
                const active =
                  g.group === activeGroup && (g.sub ?? "Semua") === activeSub;
                return (
                  <button
                    key={`${g.group}-${g.sub ?? ""}-${g.label}`}
                    type="button"
                    onClick={() => {
                      setActiveGroup(g.group);
                      setActiveTitle(g.label);
                      setActiveSub(g.sub ?? "Semua");
                      setLimit(BATCH_SIZE);
                      setPreviewItem(null);
                    }}
                    className={`shrink-0 rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors ${
                      active
                        ? "border-[#2F4F24] bg-[#E4EDE0] text-[#243F1B]"
                        : "border-[#E5E6DF] bg-white text-[#4E544C]"
                    }`}
                  >
                    {g.label}
                  </button>
                );
              })}
            </div>
          )}

          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#888E84]" />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setLimit(BATCH_SIZE);
              }}
              placeholder="Cari nama atau kode item..."
              className="h-10 w-full rounded-full border border-[#D4D7CE] bg-[#F6F6F2] pl-9 pr-4 text-xs text-[#1B2019] placeholder:text-[#888E84] focus:border-[#2F4F24] focus:bg-white focus:outline-none"
            />
          </div>

          {groupData && groupData.subs.length > 0 && (
            <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5">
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
                    className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-semibold transition-colors ${
                      active
                        ? "bg-[#2F4F24] text-white"
                        : "bg-[#F1F1EC] text-[#4E544C]"
                    }`}
                  >
                    {sub}
                  </button>
                );
              })}
            </div>
          )}

          {!loadingAssets && filteredItems.length > 0 && (
            <div className="flex items-center justify-between gap-2 pt-0.5">
              <span className="tabular-nums text-[11px] font-semibold text-[#575D54]">
                {isAllCategorySelected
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
                className={`inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-[11px] font-bold transition-colors active:scale-[0.97] ${
                  isAllCategorySelected
                    ? "border-[#2F4F24] bg-[#2F4F24] text-white"
                    : "border-[#2F4F24]/25 bg-[#E4EDE0] text-[#243F1B]"
                }`}
              >
                <CheckCheck className="h-3.5 w-3.5" />
                {isAllCategorySelected
                  ? "Semua Ditandai · Batal"
                  : `Tandai Semua (${filteredItems.length.toLocaleString("id-ID")})`}
              </button>
            </div>
          )}
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain bg-[#F6F6F2] p-3">
          {loadingAssets || !groupData ? (
            <div className="grid grid-cols-3 gap-2">
              {Array.from({ length: 9 }).map((_, idx) => (
                <div
                  key={idx}
                  className="aspect-square animate-pulse rounded-2xl bg-[#E8EAE3]"
                />
              ))}
            </div>
          ) : visibleItems.length === 0 ? (
            <div className="rounded-2xl border border-[#E5E6DF] bg-white p-8 text-center">
              <p className="text-xs font-bold text-[#1B2019]">Item tidak ditemukan</p>
              <p className="mt-1 text-[11px] text-[#62685F]">
                Coba kata kunci lain atau pilih tab &quot;Semua&quot;.
              </p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-3 gap-2">
                {visibleItems.map((item) => {
                  const selected = selectedMap.get(item.p);
                  const marked = Boolean(selected) || isAllCategorySelected;
                  return (
                    <div
                      key={item.p}
                      className={`relative flex min-w-0 flex-col rounded-2xl border bg-white p-1.5 transition-colors ${
                        marked
                          ? "border-[#2F4F24] ring-1 ring-[#2F4F24]/25"
                          : "border-[#E5E6DF]"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => openDetail(item)}
                        className="relative block aspect-square w-full overflow-hidden rounded-xl bg-[#F1F1EC]"
                      >
                        <img
                          src={item.p}
                          alt={item.n}
                          loading="lazy"
                          className="absolute inset-0 m-auto max-h-[80%] max-w-[80%] object-contain"
                        />
                      </button>

                      <button
                        type="button"
                        onClick={() => openDetail(item)}
                        aria-label={`Atur jumlah ${item.n}`}
                        className={`tabular-nums absolute right-2 top-2 z-10 flex h-6 min-w-6 items-center justify-center rounded-full border px-1.5 text-[10px] font-bold ${
                          marked
                            ? "border-[#2F4F24] bg-[#2F4F24] text-white"
                            : "border-[#D4D7CE] bg-white/95 text-[#4E544C]"
                        }`}
                      >
                        {selected ? (
                          formatShortQty(selected.quantity, selected.modeLabel)
                        ) : isAllCategorySelected ? (
                          <Check className="h-3 w-3" />
                        ) : (
                          <Plus className="h-3.5 w-3.5" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => openDetail(item)}
                        className="mt-1.5 flex h-7 w-full items-start px-0.5 text-left"
                      >
                        <span className="line-clamp-2 text-[10px] font-semibold leading-tight text-[#1B2019]">
                          {item.n}
                        </span>
                      </button>
                    </div>
                  );
                })}
              </div>

              {hasMore && (
                <div className="mt-4 text-center">
                  <button
                    type="button"
                    onClick={() => setLimit((l) => l + BATCH_SIZE)}
                    className="rounded-full border border-[#D4D7CE] bg-white px-5 py-2 text-xs font-semibold text-[#1B2019]"
                  >
                    Tampilkan lebih banyak ({filteredItems.length - visibleItems.length} lagi)
                  </button>
                </div>
              )}
            </>
          )}
        </div>

        {selectedAssets.length > 0 && !previewItem && (
          <div className="flex shrink-0 items-center justify-between gap-3 border-t border-[#E5E6DF] bg-white px-4 pt-3 pb-[max(0.875rem,env(safe-area-inset-bottom))]">
            <div className="min-w-0">
              <p className="tabular-nums text-xs font-bold text-[#1B2019]">
                {selectedAssets.length} item/paket di keranjang
              </p>
              <p className="truncate text-[10px] text-[#62685F]">
                Belum ada tagihan. Atur dulu di keranjang.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenCart();
              }}
              className="h-10 shrink-0 rounded-full bg-[#2F4F24] px-4 text-xs font-semibold text-white active:scale-[0.98]"
            >
              Lihat Keranjang
            </button>
          </div>
        )}

        {previewItem && (
          <div
            className="absolute inset-0 z-10 flex items-end justify-center bg-black/45 p-3"
            onClick={() => setPreviewItem(null)}
          >
            <div
              className="w-full rounded-3xl border border-[#E5E6DF] bg-white p-4 shadow-lg"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <span className="inline-block rounded-full bg-[#E4EDE0] px-2.5 py-0.5 text-[10px] font-bold text-[#243F1B]">
                    {previewItem.s === "Semua" ? activeTitle : previewItem.s}
                  </span>
                  <h3 className="mt-1.5 text-base font-extrabold text-[#1B2019]">
                    {previewItem.n}
                  </h3>
                  <p className="mt-0.5 text-[11px] text-[#62685F]">
                    Kode: <code className="text-[#1B2019]">{previewItem.c}</code>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewItem(null)}
                  aria-label="Tutup detail"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F1F1EC] text-[#373D35]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="relative mt-3 h-44 w-full overflow-hidden rounded-2xl border border-[#E5E6DF] bg-[#F1F1EC]">
                <img
                  src={previewItem.p}
                  alt={previewItem.n}
                  className="absolute inset-0 m-auto max-h-[84%] max-w-[84%] object-contain"
                />
              </div>

              <div className="mt-3 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#1B2019]">Jumlah (Qty)</span>
                  <div className="flex items-center rounded-full border border-[#D4D7CE] bg-[#F6F6F2] p-0.5">
                    <button
                      type="button"
                      onClick={() => {
                        setModeLabel(undefined);
                        setQtyInput((q) => Math.max(1, q - (activeGroup === "currency" ? 10000 : 1)));
                      }}
                      aria-label="Kurangi jumlah"
                      className="flex h-8 w-8 items-center justify-center rounded-full text-[#1B2019] active:bg-[#E5E6DF]"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={1}
                      value={qtyInput}
                      onChange={(e) => {
                        setModeLabel(undefined);
                        const val = parseInt(e.target.value, 10);
                        setQtyInput(Number.isFinite(val) && val > 0 ? val : 1);
                      }}
                      className="tabular-nums w-20 bg-transparent text-center text-xs font-extrabold text-[#1B2019] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setModeLabel(undefined);
                        setQtyInput((q) => q + (activeGroup === "currency" ? 10000 : 1));
                      }}
                      aria-label="Tambah jumlah"
                      className="flex h-8 w-8 items-center justify-center rounded-full text-[#1B2019] active:bg-[#E5E6DF]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {presets.map((preset) => {
                    const active =
                      preset.modeLabel
                        ? modeLabel === preset.modeLabel
                        : !modeLabel && qtyInput === preset.qty;
                    return (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => {
                          setQtyInput(preset.qty);
                          setModeLabel(preset.modeLabel);
                        }}
                        className={`rounded-full border px-3 py-1 text-[11px] font-semibold transition-colors ${
                          active
                            ? "border-[#2F4F24] bg-[#E4EDE0] text-[#243F1B]"
                            : "border-[#E5E6DF] bg-[#F6F6F2] text-[#4E544C]"
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mt-3.5 flex items-center gap-2">
                {selectedMap.has(previewItem.p) && (
                  <button
                    type="button"
                    onClick={() => {
                      onRemoveAsset(previewItem.p);
                      setPreviewItem(null);
                    }}
                    aria-label="Hapus dari keranjang"
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-red-200 bg-red-50 text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    onSaveAssetQty(activeGroup, previewItem, qtyInput, modeLabel);
                    setPreviewItem(null);
                  }}
                  className="h-11 flex-1 rounded-full bg-[#2F4F24] px-4 text-xs font-semibold text-white active:scale-[0.98]"
                >
                  {selectedMap.has(previewItem.p)
                    ? `Perbarui di Keranjang (${modeLabel ?? `×${qtyInput.toLocaleString("id-ID")}`})`
                    : `+ Masuk Keranjang (${modeLabel ?? `×${qtyInput.toLocaleString("id-ID")}`})`}
                </button>
              </div>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}
