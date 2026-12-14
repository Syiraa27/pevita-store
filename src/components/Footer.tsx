import { MessageCircle, Send } from "lucide-react";
import { STORE_CONFIG } from "../config/store";
import type { CategoryId } from "../types/store";

interface FooterProps {
  onSelectCategory: (category: CategoryId) => void;
  onOpenOrders: () => void;
}

export function Footer({ onSelectCategory, onOpenOrders }: FooterProps) {
  return (
    <footer className="mt-8 border-t border-[#E5E6DF] bg-[#F1F1EC] px-4 py-6">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#2F4F24] text-xs font-bold text-white">
            P
          </span>
          <span className="text-sm font-bold text-[#1B2019]">{STORE_CONFIG.brandName}</span>
        </div>

        <div className="flex items-center gap-2">
          <a
            href={`https://wa.me/${STORE_CONFIG.whatsappNumber}`}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="WhatsApp Admin"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[#2F4F24] text-white"
          >
            <MessageCircle className="h-4 w-4" />
          </a>
          <a
            href={`https://t.me/${STORE_CONFIG.telegramUsername}`}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Telegram Admin"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[#2F4F24] text-white"
          >
            <Send className="h-4 w-4" />
          </a>
        </div>
      </div>

      <p className="mt-2.5 text-[11px] leading-relaxed text-[#62685F]">
        {STORE_CONFIG.tagline} Layanan: {STORE_CONFIG.supportHours}.
      </p>

      <div className="mt-4 grid grid-cols-2 gap-4 border-t border-[#DFDFD6] pt-4 text-xs">
        <div>
          <h3 className="text-[11px] font-bold uppercase tracking-wide text-[#1B2019]">
            Kategori
          </h3>
          <ul className="mt-2 space-y-1.5 text-[#575D54]">
            <li>
              <button type="button" onClick={() => onSelectCategory("workspace")}>
                Sewa Pevita Workspace
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onSelectCategory("script")}>
                Script GG
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onSelectCategory("token-coin")}>
                Token &amp; Coin
              </button>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-[11px] font-bold uppercase tracking-wide text-[#1B2019]">
            Bantuan
          </h3>
          <ul className="mt-2 space-y-1.5 text-[#575D54]">
            <li>
              <button type="button" onClick={onOpenOrders}>
                Cek Status Pesanan
              </button>
            </li>
            <li>
              <a
                href={`https://wa.me/${STORE_CONFIG.whatsappNumber}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                Hubungi WhatsApp
              </a>
            </li>
            <li>
              <a
                href="https://pevitaworkspace.my.id"
                target="_blank"
                rel="noopener noreferrer"
              >
                Portal Utama
              </a>
            </li>
          </ul>
        </div>
      </div>

      <p className="mt-4 border-t border-[#DFDFD6] pt-3 text-[10px] text-[#62685F]">
        © {new Date().getFullYear()} {STORE_CONFIG.brandName} · {STORE_CONFIG.domain}
      </p>
    </footer>
  );
}
