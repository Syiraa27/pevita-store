import type { PastelTone } from "../types/store";

export const PASTEL_STYLES: Record<
  PastelTone,
  {
    bg: string;
    border: string;
    pillBg: string;
    pillText: string;
    accentText: string;
  }
> = {
  rose: {
    bg: "bg-[#FFF8FA]",
    border: "border-[#F4DCE3]",
    pillBg: "bg-[#FCE8EE]",
    pillText: "text-[#9A2F4E]",
    accentText: "text-[#B63D60]",
  },
  mint: {
    bg: "bg-[#F7FCF9]",
    border: "border-[#D7EDE2]",
    pillBg: "bg-[#E4F4EC]",
    pillText: "text-[#1D6347]",
    accentText: "text-[#227553]",
  },
  butter: {
    bg: "bg-[#FFFDF6]",
    border: "border-[#F1E6CC]",
    pillBg: "bg-[#FCF0D4]",
    pillText: "text-[#804E11]",
    accentText: "text-[#965B13]",
  },
  lavender: {
    bg: "bg-[#F8F9FE]",
    border: "border-[#DFE3F4]",
    pillBg: "bg-[#EAEFFC]",
    pillText: "text-[#324782]",
    accentText: "text-[#3E58A1]",
  },
};
