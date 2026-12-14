import { motion } from "framer-motion";
import { Check, CheckCheck, Images, Minus, Plus, Trash2, X } from "lucide-react";
import { useEffect, useState } from "react";
import type { GalleryLink, OrderDraftItem, TownshipServiceCategory } from "../types/store";

interface TownshipOrderModalProps {
  service: TownshipServiceCategory | null;
  onClose: () => void;
  onAddItems: (items: OrderDraftItem[]) => void;
  onOpenGallery: (link: GalleryLink, allLinks?: GalleryLink[]) => void;
}

const QTY_PRESETS = [1, 5, 10, 100, 500, 1000] as const;

export function TownshipOrderModal({
  service,
  onClose,
  onAddItems,
  onOpenGallery,
}: TownshipOrderModalProps) {
  const [selectedMap, setSelectedMap] = useState<Record<string, number>>({});
  const [editingItem, setEditingItem] = useState<string | null>(null);
  const [qtyInput, setQtyInput] = useState<number>(1);

  useEffect(() => {
    if (service) {
      setSelectedMap({});
      setEditingItem(null);
      setQtyInput(1);
    }
  }, [service]);

  if (!service) return null;

  const openItemEditor = (label: string) => {
    setEditingItem(label);
    setQtyInput(selectedMap[label] ?? 1);
  };

  const quickToggleItem = (label: string) => {
    setSelectedMap((prev) => {
      if (prev[label]) {
        const next = { ...prev };
        delete next[label];
        return next;
      }
      return { ...prev, [label]: 1 };
    });
  };

  const saveEditingItem = () => {
    if (!editingItem) return;
    setSelectedMap((prev) => ({
      ...prev,
      [editingItem]: Math.max(1, qtyInput),
    }));
    setEditingItem(null);
  };

  const removeEditingItem = () => {
    if (!editingItem) return;
    setSelectedMap((prev) => {
      const next = { ...prev };
      delete next[editingItem];
      return next;
    });
    setEditingItem(null);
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
      next[label] =
        selectedMap[label] && selectedMap[label] > 0 ? selectedMap[label] : 1;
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
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/35 backdrop-blur-md overscroll-none"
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
        className="relative flex h-[85svh] w-full max-w-[460px] flex-col overflow-hidden rounded-t-3xl bg-white shadow-xl"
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
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => openItemEditor(item)}
                      className="relative h-10 w-10 shrink-0 overflow-hidden rounded-xl bg-[#F1F1EC]"
                      aria-label={`Atur jumlah ${item}`}
                    >
                      <img
                        src={service.thumb}
                        alt={item}
                        className="absolute inset-0 m-auto max-h-[75%] max-w-[75%] object-contain"
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() => quickToggleItem(item)}
                      aria-label={active ? `Hapus ${item}` : `Tandai ${item}`}
                      className={`flex h-7 min-w-7 items-center justify-center rounded-full border px-1.5 text-[10px] font-bold transition-colors ${
                        active
                          ? "border-[#2F4F24] bg-[#2F4F24] text-white"
                          : "border-[#D4D7CE] bg-white text-[#62685F]"
                      }`}
                    >
                      {active ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => openItemEditor(item)}
                    className="mt-2 text-left"
                  >
                    <span className="line-clamp-2 text-xs font-bold leading-snug text-[#1B2019]">
                      {item}
                    </span>
                    <span className="mt-1 inline-block text-[10.5px] font-semibold text-[#2F4F24]">
                      {active
                        ? `Qty: ${qty.toLocaleString("id-ID")} · Ketuk ubah`
                        : "Ketuk atur jumlah"}
                    </span>
                  </button>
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
              : "Ketuk Item atau Tandai Semua"}
          </button>
        </div>

        {editingItem && (
          <div
            className="absolute inset-0 z-20 flex items-end justify-center bg-black/35 backdrop-blur-md p-3"
            onClick={() => setEditingItem(null)}
          >
            <div
              className="w-full rounded-3xl border border-[#E5E6DF] bg-white p-4 shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-2xl border border-[#E5E6DF] bg-[#F1F1EC]">
                    <img
                      src={service.thumb}
                      alt={editingItem}
                      className="absolute inset-0 m-auto max-h-[80%] max-w-[80%] object-contain"
                    />
                  </div>
                  <div className="min-w-0">
                    <span className="inline-block rounded-full bg-[#E4EDE0] px-2 py-0.5 text-[10px] font-bold text-[#243F1B]">
                      {service.title}
                    </span>
                    <h3 className="mt-1 truncate text-sm font-extrabold text-[#1B2019]">
                      {editingItem}
                    </h3>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  aria-label="Tutup pengatur jumlah"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F1F1EC] text-[#373D35]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-[#1B2019]">
                    Jumlah Custom (Qty)
                  </span>
                  <div className="flex items-center rounded-full border border-[#D4D7CE] bg-[#F6F6F2] p-0.5">
                    <button
                      type="button"
                      onClick={() => setQtyInput((q) => Math.max(1, q - 1))}
                      aria-label="Kurangi jumlah"
                      className="flex h-9 w-9 items-center justify-center rounded-full text-[#1B2019] active:bg-[#E5E6DF]"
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
                      className="tabular-nums w-20 bg-transparent text-center text-xs font-extrabold text-[#1B2019] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setQtyInput((q) => q + 1)}
                      aria-label="Tambah jumlah"
                      className="flex h-9 w-9 items-center justify-center rounded-full text-[#1B2019] active:bg-[#E5E6DF]"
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
                            ? "border-[#2F4F24] bg-[#E4EDE0] text-[#243F1B]"
                            : "border-[#E5E6DF] bg-[#F6F6F2] text-[#4E544C]"
                        }`}
                      >
                        {presetQty.toLocaleString("id-ID")}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mt-4 flex items-center gap-2">
                {Boolean(selectedMap[editingItem]) && (
                  <button
                    type="button"
                    onClick={removeEditingItem}
                    aria-label="Hapus item"
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-red-200 bg-red-50 text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={saveEditingItem}
                  className="h-11 flex-1 rounded-full bg-[#2F4F24] px-4 text-xs font-semibold text-white active:scale-[0.98]"
                >
                  Simpan ({qtyInput.toLocaleString("id-ID")}×)
                </button>
              </div>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}
