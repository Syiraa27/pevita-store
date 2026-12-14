import { Heart, Plus, Star } from "lucide-react";
import type { Product } from "../types/store";
import { formatRupiah } from "../utils/format";

interface ProductCardProps {
  product: Product;
  isWishlisted: boolean;
  onToggleWishlist: (productId: string) => void;
  onOpenModal: (product: Product, mode: "buy" | "cart") => void;
}

export function ProductCard({
  product,
  isWishlisted,
  onToggleWishlist,
  onOpenModal,
}: ProductCardProps) {
  return (
    <article className="flex min-w-0 flex-col rounded-2xl border border-[#E5E6DF] bg-white p-2.5">
      <div className="relative overflow-hidden rounded-xl bg-[#F1F1EC] aspect-square">
        <button
          type="button"
          onClick={() => onOpenModal(product, "buy")}
          className="flex h-full w-full items-center justify-center p-3.5 focus:outline-none"
          aria-label={`Lihat detail ${product.name}`}
        >
          <img
            src={product.image}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-contain"
          />
        </button>

        {product.badge && (
          <span className="absolute left-1.5 top-1.5 rounded-full bg-[#E4EDE0] px-2 py-0.5 text-[10px] font-bold text-[#243F1B]">
            {product.badge}
          </span>
        )}

        <button
          type="button"
          onClick={() => onToggleWishlist(product.id)}
          aria-label={isWishlisted ? "Hapus dari favorit" : "Simpan ke favorit"}
          className="absolute right-1.5 top-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-[#373D35] active:scale-[0.92]"
        >
          <Heart
            className={`h-3.5 w-3.5 ${
              isWishlisted ? "fill-[#2F4F24] text-[#2F4F24]" : "text-[#4E544C]"
            }`}
          />
        </button>
      </div>

      <div className="mt-2.5 flex flex-1 flex-col min-w-0">
        <button
          type="button"
          onClick={() => onOpenModal(product, "buy")}
          className="text-left"
        >
          <h3 className="line-clamp-2 min-h-[2.25rem] text-xs font-bold leading-snug text-[#1B2019]">
            {product.name}
          </h3>
        </button>

        <div className="mt-1 flex items-center gap-1 text-[10px] text-[#62685F] tabular-nums">
          <Star className="h-3 w-3 shrink-0 fill-amber-400 text-amber-400" />
          <span className="font-semibold text-[#1B2019]">{product.rating.toFixed(1)}</span>
          <span className="truncate">({product.soldCount.toLocaleString("id-ID")})</span>
        </div>

        <div className="mt-1.5 flex flex-wrap items-baseline gap-1.5 tabular-nums">
          <span className="text-sm font-extrabold text-[#1B2019]">
            {formatRupiah(product.price)}
          </span>
          {product.originalPrice && (
            <span className="text-[10px] text-[#888E84] line-through">
              {formatRupiah(product.originalPrice)}
            </span>
          )}
        </div>

        <div className="mt-2.5 flex items-center gap-1.5 pt-0.5">
          <button
            type="button"
            onClick={() => onOpenModal(product, "cart")}
            aria-label={`Tambah ${product.name} ke keranjang`}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#D4D7CE] bg-white text-[#1B2019] active:bg-[#F1F1EC]"
          >
            <Plus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => onOpenModal(product, "buy")}
            className="h-9 flex-1 rounded-full bg-[#2F4F24] px-3 text-xs font-semibold text-white active:scale-[0.98]"
          >
            Beli
          </button>
        </div>
      </div>
    </article>
  );
}
