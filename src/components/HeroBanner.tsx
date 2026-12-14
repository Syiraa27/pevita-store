import { ArrowRight, CheckCircle2, Coins, Code2, ShieldCheck, Sparkles } from "lucide-react";

interface HeroBannerProps {
  onShopNow: () => void;
  onQuickCategory: (category: "workspace" | "script" | "token-coin") => void;
}

export function HeroBanner({ onShopNow, onQuickCategory }: HeroBannerProps) {
  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-[#EFEFE8] via-[#F6F6F2] to-[#E5ECE1] pb-16 pt-8 sm:pb-20 sm:pt-12">
      <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 sm:px-6 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E4EDE0] px-3 py-1 text-xs font-semibold tracking-wide text-[#243F1B]">
            <ShieldCheck className="h-3.5 w-3.5" />
            PEVITA WORKSPACE OFFICIAL STORE
          </span>

          <h1 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight text-[#1B2019] sm:text-4xl lg:text-[44px]">
            Sewa Aplikasi &amp; Top Up{" "}
            <span className="text-[#2F4F24]">Item Digital Pilihan</span>
          </h1>

          <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#575D54] sm:text-base">
            Temukan paket sewa Pevita Workspace, koleksi Script GG terawat, hingga top up
            token, coin, dan skin dengan proses rapi serta konfirmasi instan.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onShopNow}
              className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#2F4F24] px-6 py-2.5 text-sm font-semibold text-white transition-all hover:bg-[#243F1B] active:scale-[0.98]"
            >
              Belanja Sekarang
              <ArrowRight className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => onQuickCategory("workspace")}
              className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[#D4D7CE] bg-white px-5 py-2.5 text-sm font-semibold text-[#1B2019] transition-colors hover:bg-[#F1F1EC] active:scale-[0.98]"
            >
              Lihat Paket Sewa
            </button>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-[#575D54]">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#2F4F24]" />
              QRIS &amp; E-Wallet Ready
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#2F4F24]" />
              Invoice Otomatis
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-[#2F4F24]" />
              Support Terjadwal
            </span>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            <button
              type="button"
              onClick={() => onQuickCategory("workspace")}
              className="group col-span-2 flex items-center justify-between rounded-2xl border border-[#E5E6DF] bg-white p-4 text-left transition-all hover:border-[#2F4F24]/40 active:scale-[0.99] sm:p-5"
            >
              <div className="flex items-center gap-4 min-w-0">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[#F1F1EC] p-2">
                  <img
                    src="/images/workspace/pevita-pro.svg"
                    alt="Pevita Workspace"
                    className="h-full w-full object-contain"
                  />
                </div>
                <div className="min-w-0">
                  <span className="inline-block rounded-full bg-[#E4EDE0] px-2.5 py-0.5 text-[11px] font-semibold text-[#243F1B]">
                    Aplikasi Utama
                  </span>
                  <h2 className="mt-1 truncate text-base font-bold text-[#1B2019]">
                    Pevita Workspace Sewa
                  </h2>
                  <p className="truncate text-xs text-[#62685F]">
                    Harian, Mingguan &amp; Bulanan
                  </p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-[#62685F] transition-transform group-hover:translate-x-0.5 group-hover:text-[#2F4F24]" />
            </button>

            <button
              type="button"
              onClick={() => onQuickCategory("script")}
              className="group rounded-2xl border border-[#E5E6DF] bg-white p-4 text-left transition-all hover:border-[#2F4F24]/40 active:scale-[0.99]"
            >
              <div className="flex items-center justify-between">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F1F1EC] text-[#2F4F24]">
                  <Code2 className="h-5 w-5" />
                </span>
                <span className="text-[11px] font-semibold text-[#2F4F24]">Update v2.4</span>
              </div>
              <h3 className="mt-3 text-sm font-bold text-[#1B2019]">Script GG</h3>
              <p className="mt-0.5 text-xs text-[#62685F]">Auto Farm &amp; VIP Utility</p>
            </button>

            <button
              type="button"
              onClick={() => onQuickCategory("token-coin")}
              className="group rounded-2xl border border-[#E5E6DF] bg-white p-4 text-left transition-all hover:border-[#2F4F24]/40 active:scale-[0.99]"
            >
              <div className="flex items-center justify-between">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F1F1EC] text-[#2F4F24]">
                  <Coins className="h-5 w-5" />
                </span>
                <Sparkles className="h-4 w-4 text-[#62685F] group-hover:text-[#2F4F24]" />
              </div>
              <h3 className="mt-3 text-sm font-bold text-[#1B2019]">Token, Coin &amp; Skin</h3>
              <p className="mt-0.5 text-xs text-[#62685F]">Top up item &amp; bundle</p>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
