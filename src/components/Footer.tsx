import { MessageCircle, Send } from "lucide-react";
import { STORE_CONFIG } from "../config/store";
import type { CategoryId } from "../types/store";

interface FooterProps {
  onSelectCategory: (category: CategoryId) => void;
  onOpenOrders: () => void;
}

export function Footer({ onSelectCategory, onOpenOrders }: FooterProps) {
  return (
    <footer className="mt-12 border-t border-[#E5E6DF] bg-[#F1F1EC]">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#2F4F24] text-sm font-bold text-white">
                P
              </span>
              <span className="text-base font-bold text-[#1B2019]">
                {STORE_CONFIG.brandName}
              </span>
            </div>
            <p className="mt-3 max-w-xs text-xs leading-relaxed text-[#62685F]">
              {STORE_CONFIG.tagline}
            </p>
            <p className="mt-2 text-[11px] font-medium text-[#4E544C]">
              Jam layanan: {STORE_CONFIG.supportHours}
            </p>
          </div>

          <div className="lg:col-span-2">
            <h3 className="text-xs font-bold uppercase tracking-wide text-[#1B2019]">
              Produk
            </h3>
            <ul className="mt-3 space-y-2 text-xs text-[#575D54]">
              <li>
                <button
                  type="button"
                  onClick={() => onSelectCategory("all")}
                  className="hover:text-[#2F4F24]"
                >
                  Semua Produk
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onSelectCategory("workspace")}
                  className="hover:text-[#2F4F24]"
                >
                  Sewa Pevita Workspace
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onSelectCategory("script")}
                  className="hover:text-[#2F4F24]"
                >
                  Script GG
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onSelectCategory("token-coin")}
                  className="hover:text-[#2F4F24]"
                >
                  Token &amp; Coin
                </button>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-3">
            <h3 className="text-xs font-bold uppercase tracking-wide text-[#1B2019]">
              Bantuan
            </h3>
            <ul className="mt-3 space-y-2 text-xs text-[#575D54]">
              <li>
                <button type="button" onClick={onOpenOrders} className="hover:text-[#2F4F24]">
                  Cek Status Pesanan
                </button>
              </li>
              <li>
                <a
                  href={`https://wa.me/${STORE_CONFIG.whatsappNumber}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#2F4F24]"
                >
                  Cara Pembayaran &amp; QRIS
                </a>
              </li>
              <li>
                <a
                  href={`https://pevitaworkspace.my.id`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[#2F4F24]"
                >
                  Portal Utama Pevita Workspace
                </a>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-3">
            <h3 className="text-xs font-bold uppercase tracking-wide text-[#1B2019]">
              Hubungi Kami
            </h3>
            <div className="mt-3 flex items-center gap-2.5">
              <a
                href={`https://wa.me/${STORE_CONFIG.whatsappNumber}`}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="WhatsApp Admin"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-[#2F4F24] text-white transition-colors hover:bg-[#243F1B]"
              >
                <MessageCircle className="h-4 w-4" />
              </a>
              <a
                href={`https://t.me/${STORE_CONFIG.telegramUsername}`}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Telegram Admin"
                className="flex h-9 w-9 items-center justify-center rounded-full bg-[#2F4F24] text-white transition-colors hover:bg-[#243F1B]"
              >
                <Send className="h-4 w-4" />
              </a>
            </div>
            <p className="mt-3 text-[11px] text-[#62685F]">
              Domain resmi: <span className="font-semibold text-[#1B2019]">{STORE_CONFIG.domain}</span>
            </p>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-start justify-between gap-2 border-t border-[#DFDFD6] pt-5 text-[11px] text-[#62685F] sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} {STORE_CONFIG.brandName}. All rights reserved.</p>
          <p>Dikelola oleh {STORE_CONFIG.parentBrand}</p>
        </div>
      </div>
    </footer>
  );
}
