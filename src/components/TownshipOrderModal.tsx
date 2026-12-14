import { motion } from "framer-motion";
import { Check, CheckCheck, Images, Minus, Plus, X } from "lucide-react";
import { useEffect, useState } from "react";
import type { GalleryLink, OrderDraftItem, TownshipServiceCategory } from "../types/store";

interface TownshipOrderModalProps {
  service: TownshipServiceCategory | null;
  onClose: () => void;
  onAddItems: (items: OrderDraftItem[]) => void;
  onOpenGallery: (link: GalleryLink, allLinks?: GalleryLink[]) => void;
}

export function TownshipOrderModal({
  service,
  onClose,
  onAddItems,
  onOpenGallery,
}: TownshipOrderModalProps) {
  const [selectedMap, setSelectedMap] = useState<Record<string, number>>({});

  useEffect(() => {
    if (service) {
      setSelectedMap({});
    }
  }, [service]);

  if (!service) return null;

  const toggleItem = (label: string) => {
    setSelectedMap((prev) => {
      if (prev[label]) {
        const next = { ...prev };
        delete next[label];
        return next;
      }
      return { ...prev, [label]: 1 };
    });
  };

  const updateQty = (label: string, delta: number) => {
    setSelectedMap((prev) => {
      const nextQty = (prev[label] ?? 1) + delta;
      if (nextQty <= 0) {
        const next = { ...prev };
        delete next[label];
        return next;
      }
      return { ...prev, [label]: nextQty };
    });
  };

  const selectedEntries = Object.entries(selectedMap);
  const allSelected =
    service.items.length > 0 &&
    service.items.every((label) => (selectedMap[label] ?? 0) > 0);

  const handleToggleAll = () => {
    if (allSelected) {
      setSelectedMap({});
      return;
    }
    const next: Record<string, number> = {};
    for (const label of service.items) {
      next[label] = selectedMap[label] && selectedMap[label] > 0 ? selectedMap[label] : 1;
    }
    setSelectedMap(next);
  };

  const handleSaveToCart = () => {
    if (selectedEntries.length === 0) return;
    const drafts: OrderDraftItem[] = selectedEntries.map(([label, qty]) => ({
      id: `ts-${service.id}-${label}`,
      title: service.title,
      subtitle: label,
      image: service.thumb,
      quantity: qty,
    }));
    onAddItems(drafts);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 overscroll-none"
      role="dialog"
      aria-modal="true"
      aria-label={`Pilih ${service.title}`}
      onClick={onClose}
    >
      <motion.div
        initial={{ y: 32, opacity: 0.92 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: "spring", stiffness: 360, damping: 32 }}
        onClick={(e) => e.stopPropagation()}
        className="flex h-[86svh] w-full max-w-[460px] flex-col overflow-hidden rounded-t-3xl bg-white shadow-xl"
      >
        <div className="mx-auto mt-2.5 h-1 w-10 shrink-0 rounded-full bg-[#D8DBD1]" />

        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-[#E5E6DF] px-4 py-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-2xl border border-[#E5E6DF] bg-[#F1F1EC]">
              <img
                src={service.thumb}
                alt={service.title}
                className="absolute inset-0 m-auto max-h-[78%] max-w-[78%] object-contain"
              />
            </div>
            <div className="min-w-0">
              <span className="inline-block rounded-full bg-[#E4EDE0] px-2 py-0.5 text-[10px] font-bold text-[#243F1B]">
                Kategori Township
              </span>
              <h2 className="mt-0.5 truncate text-base font-extrabold text-[#1B2019]">
                {service.title}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F1F1EC] text-[#373D35] active:scale-95"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[#E5E6DF] bg-[#F6F6F2] px-4 py-2.5">
          <span className="tabular-nums text-[11px] font-semibold text-[#575D54]">
            {selectedEntries.length} dari {service.items.length} ditandai
          </span>

          <button
            type="button"
            onClick={handleToggleAll}
            className={`inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-[11px] font-bold transition-colors active:scale-[0.97] ${
              allSelected
                ? "border-[#2F4F24] bg-[#2F4F24] text-white"
                : "border-[#2F4F24]/25 bg-[#E4EDE0] text-[#243F1B]"
            }`}
          >
            <CheckCheck className="h-3.5 w-3.5" />
            {allSelected
              ? "Semua Ditandai · Batal"
              : `Tandai Semua (${service.items.length})`}
          </button>
        </div>

        {service.galleries && service.galleries.length > 0 && (
          <div className="shrink-0 border-b border-[#E5E6DF] bg-white px-4 py-2.5">
            <p className="mb-1.5 text-[10px] font-bold uppercase tracking-wide text-[#62685F]">
              Lihat Gambar Item Asli
            </p>
            <div className="no-scrollbar flex gap-1.5 overflow-x-auto pb-0.5">
              {service.galleries.map((g) => (
                <button
                  key={`${g.group}-${g.sub ?? ""}-${g.label}`}
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenGallery(g, service.galleries);
                  }}
                  className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-[#D4D7CE] bg-[#F6F6F2] px-3 text-[11px] font-semibold text-[#1B2019] active:scale-95"
                >
                  <Images className="h-3.5 w-3.5 text-[#2F4F24]" />
                  {g.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto overscroll-contain bg-[#F6F6F2] p-3">
          <div className="grid grid-cols-2 gap-2.5">
            {service.items.map((item) => {
              const qty = selectedMap[item];
              const active = Boolean(qty);
              return (
                <div
                  key={item}
                  className={`flex flex-col justify-between rounded-2xl border bg-white p-2.5 transition-all ${
                    active
                      ? "border-[#2F4F24] ring-1 ring-[#2F4F24]/20"
                      : "border-[#E5E6DF]"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => toggleItem(item)}
                    className="flex min-h-[44px] items-start justify-between gap-2 text-left active:scale-[0.98]"
                  >
                    <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-xl bg-[#F1F1EC]">
                      <img
                        src={service.thumb}
                        alt={item}
                        className="absolute inset-0 m-auto max-h-[75%] max-w-[75%] object-contain"
                      />
                    </div>
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-colors ${
                        active
                          ? "border-[#2F4F24] bg-[#2F4F24] text-white"
                          : "border-[#D4D7CE] bg-white"
                      }`}
                    >
                      {active ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        <Plus className="h-3.5 w-3.5 text-[#62685F]" />
                      )}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => toggleItem(item)}
                    className="mt-2 text-left"
                  >
                    <span className="line-clamp-2 text-xs font-bold leading-snug text-[#1B2019]">
                      {item}
                    </span>
                  </button>

                  {active && (
                    <div className="mt-2.5 flex items-center justify-between rounded-full border border-[#D4D7CE] bg-[#F6F6F2] px-1 py-0.5">
                      <button
                        type="button"
                        onClick={() => updateQty(item, -1)}
                        aria-label="Kurangi"
                        className="flex h-7 w-7 items-center justify-center rounded-full text-[#1B2019]"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="tabular-nums text-[11px] font-extrabold text-[#243F1B]">
                        ×{qty}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQty(item, 1)}
                        aria-label="Tambah"
                        className="flex h-7 w-7 items-center justify-center rounded-full text-[#1B2019]"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="shrink-0 border-t border-[#E5E6DF] bg-white px-4 pt-3 pb-[max(0.875rem,env(safe-area-inset-bottom))]">
          <button
            type="button"
            disabled={selectedEntries.length === 0}
            onClick={handleSaveToCart}
            className="h-11 w-full rounded-full bg-[#2F4F24] text-xs font-semibold text-white disabled:opacity-40 active:scale-[0.98] transition-transform"
          >
            {selectedEntries.length > 0
              ? `+ Masuk Keranjang (${selectedEntries.length} Item)`
              : "Ketuk Kartu Item atau Tandai Semua"}
          </button>
        </div>
      </motion.div>
    </div>
  );
}
