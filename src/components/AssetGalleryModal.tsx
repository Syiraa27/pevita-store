import { Check, Plus, Search, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { AssetGroupId, AssetItem, TownshipAssetMap } from "../types/store";

interface AssetGalleryModalProps {
  isOpen: boolean;
  title: string;
  initialGroup: AssetGroupId;
  initialSub?: string;
  assets: TownshipAssetMap | null;
  loadingAssets: boolean;
  selectedPaths: Set<string>;
  onClose: () => void;
  onToggleSelect: (group: AssetGroupId, item: AssetItem) => void;
  onOpenOrderDrawer: () => void;
}

const BATCH_SIZE = 60;

export function AssetGalleryModal({
  isOpen,
  title,
  initialGroup,
  initialSub,
  assets,
  loadingAssets,
  selectedPaths,
  onClose,
  onToggleSelect,
  onOpenOrderDrawer,
}: AssetGalleryModalProps) {
  const [activeGroup, setActiveGroup] = useState<AssetGroupId>(initialGroup);
  const [activeSub, setActiveSub] = useState<string>(initialSub ?? "Semua");
  const [query, setQuery] = useState<string>("");
  const [limit, setLimit] = useState<number>(BATCH_SIZE);
  const [previewItem, setPreviewItem] = useState<AssetItem | null>(null);

  useEffect(() => {
    if (isOpen) {
      setActiveGroup(initialGroup);
      setActiveSub(initialSub ?? "Semua");
      setQuery("");
      setLimit(BATCH_SIZE);
      setPreviewItem(null);
    }
  }, [isOpen, initialGroup, initialSub]);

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
  const selectedCount = selectedPaths.size;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 overscroll-none"
      role="dialog"
      aria-modal="true"
      aria-label={`Galeri ${title}`}
    >
      <div className="relative flex h-[88dvh] w-full max-w-[460px] flex-col overflow-hidden rounded-t-3xl bg-white">
        <div className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-[#D8DBD1]" />

        <div className="flex items-center justify-between gap-2 border-b border-[#E5E6DF] px-4 py-3">
          <div className="min-w-0">
            <h2 className="truncate text-base font-extrabold text-[#1B2019]">{title}</h2>
            <p className="tabular-nums text-[11px] text-[#62685F]">
              {loadingAssets
                ? "Memuat daftar gambar..."
                : `${filteredItems.length.toLocaleString("id-ID")} item. Ketuk gambar untuk detail.`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup galeri"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F1F1EC] text-[#373D35]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-2 border-b border-[#E5E6DF] px-4 py-2.5">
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
                    className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-semibold transition-colors ${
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
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain bg-[#F6F6F2] p-3">
          {loadingAssets || !groupData ? (
            <div className="grid grid-cols-3 gap-2">
              {Array.from({ length: 9 }).map((_, idx) => (
                <div
                  key={idx}
                  className="aspect-square animate-pulse rounded-2xl bg-[#EFECEF]"
                />
              ))}
            </div>
          ) : visibleItems.length === 0 ? (
            <div className="rounded-2xl border border-[#ECEAEF] bg-white p-8 text-center">
              <p className="text-xs font-bold text-[#1E1D24]">Item tidak ditemukan</p>
              <p className="mt-1 text-[11px] text-[#6B6973]">
                Coba kata kunci lain atau pilih tab &quot;Semua&quot;.
              </p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-3 gap-2">
                {visibleItems.map((item) => {
                  const isSelected = selectedPaths.has(item.p);
                  return (
                    <div
                      key={item.p}
                      className={`relative flex min-w-0 flex-col rounded-2xl border bg-white p-1.5 transition-colors ${
                        isSelected
                          ? "border-[#2F4F24] ring-1 ring-[#2F4F24]/25"
                          : "border-[#E5E6DF]"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setPreviewItem(item)}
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
                        onClick={() => onToggleSelect(activeGroup, item)}
                        aria-label={isSelected ? `Batalkan ${item.n}` : `Pilih ${item.n}`}
                        className={`absolute right-2 top-2 z-10 flex h-6 w-6 items-center justify-center rounded-full border text-xs ${
                          isSelected
                            ? "border-[#2F4F24] bg-[#2F4F24] text-white"
                            : "border-[#D4D7CE] bg-white/95 text-[#4E544C]"
                        }`}
                      >
                        {isSelected ? (
                          <Check className="h-3.5 w-3.5" />
                        ) : (
                          <Plus className="h-3.5 w-3.5" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => setPreviewItem(item)}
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
                    className="rounded-full border border-[#E2DCE7] bg-white px-5 py-2 text-xs font-semibold text-[#1E1D24]"
                  >
                    Tampilkan lebih banyak ({filteredItems.length - visibleItems.length} lagi)
                  </button>
                </div>
              )}
            </>
          )}
        </div>

        {selectedCount > 0 && (
          <div className="flex items-center justify-between gap-3 border-t border-[#E5E6DF] bg-white px-4 py-3">
            <div className="min-w-0">
              <p className="tabular-nums text-xs font-bold text-[#1B2019]">
                {selectedCount} item dipilih
              </p>
              <p className="truncate text-[10px] text-[#62685F]">
                Siap dimasukkan ke daftar pesanan WA
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenOrderDrawer();
              }}
              className="shrink-0 rounded-full bg-[#2F4F24] px-4 py-2 text-xs font-semibold text-white active:scale-[0.98]"
            >
              Lanjut Order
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
                    {previewItem.s === "Semua" ? activeGroup : previewItem.s}
                  </span>
                  <h3 className="mt-1.5 text-base font-extrabold text-[#1B2019]">
                    {previewItem.n}
                  </h3>
                  <p className="mt-0.5 text-[11px] text-[#62685F]">
                    Kode aset: <code className="text-[#1B2019]">{previewItem.c}</code>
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

              <div className="relative mt-3 h-52 w-full overflow-hidden rounded-2xl border border-[#E5E6DF] bg-[#F1F1EC]">
                <img
                  src={previewItem.p}
                  alt={previewItem.n}
                  className="absolute inset-0 m-auto max-h-[84%] max-w-[84%] object-contain"
                />
              </div>

              <div className="mt-3.5 flex gap-2">
                <button
                  type="button"
                  onClick={() => onToggleSelect(activeGroup, previewItem)}
                  className={`flex-1 rounded-full py-2.5 text-xs font-semibold transition-colors ${
                    selectedPaths.has(previewItem.p)
                      ? "border border-[#2F4F24] bg-[#E4EDE0] text-[#243F1B]"
                      : "bg-[#2F4F24] text-white"
                  }`}
                >
                  {selectedPaths.has(previewItem.p)
                    ? "Sudah Dipilih (Batalkan)"
                    : "+ Pilih Item Ini ke Order"}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
