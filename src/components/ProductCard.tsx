import { Heart, Star } from "lucide-react";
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
    <article className="group flex flex-col rounded-2xl border border-[#E5E6DF] bg-white p-3.5 transition-colors hover:border-[#C8CCC0]">
      <div className="relative overflow-hidden rounded-xl bg-[#F1F1EC] aspect-[4/3]">
        <button
          type="button"
          onClick={() => onOpenModal(product, "buy")}
          className="flex h-full w-full items-center justify-center p-5 focus:outline-none"
          aria-label={`Lihat detail ${product.name}`}
        >
          <img
            src={product.image}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-contain transition-transform duration-200 group-hover:scale-[1.03]"
          />
        </button>

        {product.badge && (
          <span className="absolute left-2.5 top-2.5 rounded-full bg-[#E4EDE0] px-2.5 py-0.5 text-[11px] font-semibold text-[#243F1B]">
            {product.badge}
          </span>
        )}

        <button
          type="button"
          onClick={() => onToggleWishlist(product.id)}
          aria-label={isWishlisted ? "Hapus dari favorit" : "Simpan ke favorit"}
          className="absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full bg-white/90 text-[#373D35] transition-colors hover:bg-white active:scale-[0.95]"
        >
          <Heart
            className={`h-4 w-4 ${
              isWishlisted ? "fill-[#2F4F24] text-[#2F4F24]" : "text-[#4E544C]"
            }`}
          />
        </button>
      </div>

      <div className="mt-3 flex flex-1 flex-col">
        <button
          type="button"
          onClick={() => onOpenModal(product, "buy")}
          className="text-left"
        >
          <h3 className="line-clamp-1 text-sm font-bold text-[#1B2019] group-hover:text-[#2F4F24] sm:text-[15px]">
            {product.name}
          </h3>
        </button>

        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#62685F]">
          {product.shortDesc}
        </p>

        <div className="mt-2 flex items-center gap-1.5 text-xs text-[#62685F] tabular-nums">
          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
          <span className="font-semibold text-[#1B2019]">{product.rating.toFixed(1)}</span>
          <span>({product.soldCount.toLocaleString("id-ID")} terjual)</span>
        </div>

        <div className="mt-3 flex items-baseline gap-2 tabular-nums">
          <span className="text-base font-extrabold text-[#1B2019]">
            {formatRupiah(product.price)}
          </span>
          {product.originalPrice && (
            <span className="text-xs text-[#888E84] line-through">
              {formatRupiah(product.originalPrice)}
            </span>
          )}
        </div>

        <div className="mt-3.5 grid grid-cols-2 gap-2 pt-1">
          <button
            type="button"
            onClick={() => onOpenModal(product, "cart")}
            className="min-h-10 rounded-full border border-[#D4D7CE] bg-white px-3 py-2 text-xs font-semibold text-[#1B2019] transition-colors hover:bg-[#F1F1EC] active:scale-[0.98]"
          >
            + Keranjang
          </button>
          <button
            type="button"
            onClick={() => onOpenModal(product, "buy")}
            className="min-h-10 rounded-full bg-[#2F4F24] px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#243F1B] active:scale-[0.98]"
          >
            Beli Sekarang
          </button>
        </div>
      </div>
    </article>
  );
}
