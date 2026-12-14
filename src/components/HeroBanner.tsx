import { ArrowRight, Code2, Coins, MonitorSmartphone, ShieldCheck } from "lucide-react";

interface HeroBannerProps {
  onShopNow: () => void;
  onQuickCategory: (category: "workspace" | "script" | "token-coin") => void;
}

export function HeroBanner({ onShopNow, onQuickCategory }: HeroBannerProps) {
  return (
    <section className="bg-gradient-to-b from-[#ECEEE6] to-[#F6F6F2] px-4 pb-5 pt-4">
      <div className="rounded-3xl border border-[#E0E4D8] bg-white/80 p-4">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E4EDE0] px-2.5 py-1 text-[10px] font-bold tracking-wide text-[#243F1B]">
          <ShieldCheck className="h-3 w-3" />
          PEVITA WORKSPACE OFFICIAL
        </span>

        <h1 className="mt-2.5 text-2xl font-extrabold leading-tight tracking-tight text-[#1B2019]">
          Sewa Workspace &amp; <span className="text-[#2F4F24]">Top Up Item</span>
        </h1>

        <p className="mt-1.5 text-xs leading-relaxed text-[#575D54]">
          Penyewaan aplikasi Pevita Workspace, Script GG, token, coin, dan skin dengan
          checkout cepat langsung dari HP.
        </p>

        <div className="mt-3.5 flex items-center gap-2">
          <button
            type="button"
            onClick={onShopNow}
            className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#2F4F24] px-4 py-2 text-xs font-semibold text-white active:scale-[0.98]"
          >
            Belanja Sekarang
            <ArrowRight className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => onQuickCategory("workspace")}
            className="inline-flex min-h-10 items-center justify-center rounded-full border border-[#D4D7CE] bg-white px-4 py-2 text-xs font-semibold text-[#1B2019] active:scale-[0.98]"
          >
            Paket Sewa
          </button>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => onQuickCategory("workspace")}
          className="flex flex-col items-start rounded-2xl border border-[#E5E6DF] bg-white p-3 text-left active:scale-[0.98]"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#E4EDE0] text-[#243F1B]">
            <MonitorSmartphone className="h-4 w-4" />
          </span>
          <span className="mt-2 text-xs font-bold text-[#1B2019] leading-tight">
            Sewa App
          </span>
          <span className="text-[10px] text-[#62685F]">Harian / Bln</span>
        </button>

        <button
          type="button"
          onClick={() => onQuickCategory("script")}
          className="flex flex-col items-start rounded-2xl border border-[#E5E6DF] bg-white p-3 text-left active:scale-[0.98]"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#E4EDE0] text-[#243F1B]">
            <Code2 className="h-4 w-4" />
          </span>
          <span className="mt-2 text-xs font-bold text-[#1B2019] leading-tight">
            Script GG
          </span>
          <span className="text-[10px] text-[#62685F]">VIP &amp; Farm</span>
        </button>

        <button
          type="button"
          onClick={() => onQuickCategory("token-coin")}
          className="flex flex-col items-start rounded-2xl border border-[#E5E6DF] bg-white p-3 text-left active:scale-[0.98]"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#E4EDE0] text-[#243F1B]">
            <Coins className="h-4 w-4" />
          </span>
          <span className="mt-2 text-xs font-bold text-[#1B2019] leading-tight">
            Token &amp; Coin
          </span>
          <span className="text-[10px] text-[#62685F]">Top Up Item</span>
        </button>
      </div>
    </section>
  );
}
