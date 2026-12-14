import { Check, Images, X } from "lucide-react";
import { useEffect, useState } from "react";
import type { GalleryLink, OrderDraftItem, TownshipServiceCategory } from "../types/store";

interface TownshipOrderModalProps {
  service: TownshipServiceCategory | null;
  onClose: () => void;
  onAddItems: (items: OrderDraftItem[]) => void;
  onOpenGallery: (link: GalleryLink) => void;
}

export function TownshipOrderModal({
  service,
  onClose,
  onAddItems,
  onOpenGallery,
}: TownshipOrderModalProps) {
  const [checkedItems, setCheckedItems] = useState<string[]>([]);
  const [townInfo, setTownInfo] = useState("");
  const [extraNote, setExtraNote] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (service) {
      setCheckedItems(service.items.length > 0 ? [service.items[0]] : []);
      setTownInfo("");
      setExtraNote("");
      setErrorMsg("");
    }
  }, [service]);

  if (!service) return null;

  const toggleItem = (label: string) => {
    setCheckedItems((prev) =>
      prev.includes(label) ? prev.filter((i) => i !== label) : [...prev, label],
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (checkedItems.length === 0) {
      setErrorMsg("Pilih minimal 1 item dari daftar di atas.");
      return;
    }
    if (!townInfo.trim()) {
      setErrorMsg("Masukkan Nama Kota / Kode Invite / Akun tujuan.");
      return;
    }
    setErrorMsg("");

    const draft: OrderDraftItem = {
      id: `ts-${service.id}-${Date.now()}`,
      title: `Township · ${service.title}`,
      subtitle: checkedItems.join(", "),
      image: service.thumb,
      quantity: 1,
      targetInfo: extraNote.trim()
        ? `${townInfo.trim()} (${extraNote.trim()})`
        : townInfo.trim(),
    };

    onAddItems([draft]);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 overscroll-none"
      role="dialog"
      aria-modal="true"
      aria-label={`Order ${service.title}`}
    >
      <div className="max-h-[88dvh] w-full max-w-[460px] overflow-y-auto overscroll-contain rounded-t-3xl bg-white p-4 pb-6">
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#D8DBD1]" />

        <div className="flex items-center justify-between gap-3 border-b border-[#E5E6DF] pb-3">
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
                Layanan Township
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
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#F1F1EC] text-[#373D35]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {service.galleries && service.galleries.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {service.galleries.map((g) => (
              <button
                key={`${g.group}-${g.sub ?? ""}-${g.label}`}
                type="button"
                onClick={() => {
                  onClose();
                  onOpenGallery(g);
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#D4D7CE] bg-[#F6F6F2] px-3 py-1.5 text-[11px] font-semibold text-[#1B2019]"
              >
                <Images className="h-3.5 w-3.5 text-[#2F4F24]" />
                {g.label}
              </button>
            ))}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-3.5 space-y-3.5">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wide text-[#62685F]">
              1. Centang Item yang Diinginkan
            </label>
            <div className="mt-2 grid grid-cols-1 gap-1.5">
              {service.items.map((item) => {
                const active = checkedItems.includes(item);
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => toggleItem(item)}
                    className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs transition-colors ${
                      active
                        ? "border-[#2F4F24] bg-[#E4EDE0]/55 font-semibold text-[#1B2019]"
                        : "border-[#E5E6DF] bg-white text-[#4E544C]"
                    }`}
                  >
                    <span>{item}</span>
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                        active
                          ? "border-[#2F4F24] bg-[#2F4F24] text-white"
                          : "border-[#D4D7CE] bg-white"
                      }`}
                    >
                      {active && <Check className="h-3 w-3" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1B2019]">
              2. Nama Kota / Kode Invite / Login <span className="text-red-600">*</span>
            </label>
            <input
              type="text"
              value={townInfo}
              onChange={(e) => setTownInfo(e.target.value)}
              placeholder="Contoh: Kota Syiraa / #ABCDEF"
              className="mt-1 w-full rounded-xl border border-[#D4D7CE] bg-[#F6F6F2] px-3 py-2.5 text-xs text-[#1B2019] placeholder:text-[#888E84] focus:border-[#2F4F24] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#1B2019]">
              Jumlah / Catatan Tambahan (Opsional)
            </label>
            <input
              type="text"
              value={extraNote}
              onChange={(e) => setExtraNote(e.target.value)}
              placeholder="Contoh: minta 500k coin + buka semua frame"
              className="mt-1 w-full rounded-xl border border-[#D4D7CE] bg-[#F6F6F2] px-3 py-2.5 text-xs text-[#1B2019] placeholder:text-[#888E84] focus:border-[#2F4F24] focus:bg-white focus:outline-none"
            />
          </div>

          {errorMsg && (
            <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {errorMsg}
            </p>
          )}

          <button
            type="submit"
            className="h-11 w-full rounded-full bg-[#2F4F24] text-xs font-semibold text-white active:scale-[0.98]"
          >
            Tambahkan ke Daftar Order ({checkedItems.length} dipilih)
          </button>
        </form>
      </div>
    </div>
  );
}
