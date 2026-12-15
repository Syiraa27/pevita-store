import { RotateCw } from "lucide-react";
import React, { useRef, useState } from "react";
import { UI_COPY, type Lang } from "../i18n";

interface PullToRefreshScrollProps {
  scrollRef: React.RefObject<HTMLDivElement | null>;
  lang?: Lang;
  className?: string;
  children: React.ReactNode;
}

const TRIGGER_THRESHOLD = 58;
const MAX_PULL = 84;

export function PullToRefreshScroll({
  scrollRef,
  lang = "id",
  className = "",
  children,
}: PullToRefreshScrollProps) {
  const t = UI_COPY[lang];
  const [pullY, setPullY] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const startYRef = useRef<number | null>(null);
  const canPullRef = useRef(false);

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (refreshing || e.touches.length !== 1) return;
    const el = scrollRef.current;
    if (el && el.scrollTop <= 1) {
      startYRef.current = e.touches[0].clientY;
      canPullRef.current = true;
    } else {
      startYRef.current = null;
      canPullRef.current = false;
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!canPullRef.current || startYRef.current === null || refreshing) return;
    const el = scrollRef.current;
    if (!el || el.scrollTop > 1) {
      canPullRef.current = false;
      setPullY(0);
      return;
    }
    const delta = e.touches[0].clientY - startYRef.current;
    if (delta > 6) {
      const damped = Math.min(MAX_PULL, (delta - 6) * 0.48);
      setPullY(damped);
    } else {
      setPullY(0);
    }
  };

  const handleTouchEnd = () => {
    if (!canPullRef.current || refreshing) {
      setPullY(0);
      startYRef.current = null;
      return;
    }
    if (pullY >= TRIGGER_THRESHOLD) {
      setRefreshing(true);
      setPullY(52);
      window.setTimeout(() => {
        window.location.reload();
      }, 220);
    } else {
      setPullY(0);
    }
    startYRef.current = null;
    canPullRef.current = false;
  };

  const readyToTrigger = pullY >= TRIGGER_THRESHOLD;

  return (
    <div
      ref={scrollRef}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchEnd}
      className={`relative flex-1 overflow-y-auto overflow-x-clip overscroll-y-contain ${className}`}
    >
      {(pullY > 0 || refreshing) && (
        <div
          className="flex items-center justify-center overflow-hidden transition-[height] duration-150"
          style={{ height: `${Math.round(pullY)}px` }}
          aria-live="polite"
        >
          <div
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-bold shadow-sm transition-colors ${
              readyToTrigger || refreshing
                ? "border-[var(--cobalt)] bg-[var(--lime)] text-[var(--lime-ink)]"
                : "border-[var(--border)] bg-[var(--bg-card)] text-[var(--ink-muted)]"
            }`}
          >
            <RotateCw
              className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
              style={{
                transform: refreshing
                  ? undefined
                  : `rotate(${Math.round(pullY * 3.2)}deg)`,
              }}
            />
            <span>
              {refreshing
                ? t.refreshing
                : readyToTrigger
                  ? t.releaseToRefresh
                  : t.pullToRefresh}
            </span>
          </div>
        </div>
      )}

      {children}
    </div>
  );
}
