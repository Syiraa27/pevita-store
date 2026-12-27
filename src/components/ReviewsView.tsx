import { motion } from "framer-motion";
import { ArrowLeft, Loader2, ShieldCheck, Star } from "lucide-react";
import { useMemo, useState } from "react";
import { UI_COPY, type Lang } from "../i18n";
import type { ReviewItem } from "../types/store";

interface ReviewsViewProps {
  lang: Lang;
  avgStars: number;
  totalCount: number;
  reviews: ReviewItem[];
  hasMore: boolean;
  loadingMore: boolean;
  onLoadMore: () => void;
  onBack: () => void;
}

function formatReviewDate(iso: string, lang: Lang): string {
  const ts = Date.parse(iso);
  if (!Number.isFinite(ts)) return "";
  return new Intl.DateTimeFormat(lang === "en" ? "en-US" : "id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(ts));
}

export function ReviewsView({
  lang,
  avgStars,
  totalCount,
  reviews,
  hasMore,
  loadingMore,
  onLoadMore,
  onBack,
}: ReviewsViewProps) {
  const t = UI_COPY[lang];
  const [starFilter, setStarFilter] = useState<number>(0);

  const filteredReviews = useMemo(() => {
    if (starFilter <= 0) return reviews;
    return reviews.filter((r) => r.stars === starFilter);
  }, [reviews, starFilter]);

  const starCounts = useMemo(() => {
    const counts: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    for (const r of reviews) {
      if (r.stars >= 1 && r.stars <= 5) {
        counts[r.stars] = (counts[r.stars] || 0) + 1;
      }
    }
    return counts;
  }, [reviews]);

  const availableStarTabs = useMemo(
    () => [5, 4, 3, 2, 1].filter((s) => starCounts[s] > 0),
    [starCounts],
  );

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.16 }}
      className="px-4 pb-12 pt-3"
    >
      {/* Top Breadcrumb Row */}
      <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] pb-3">
        <span className="mono-font text-[11px] font-medium text-[var(--ink-muted)]">
          {t.reviewsCrumb}
        </span>
        <button
          type="button"
          onClick={onBack}
          className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--border-strong)] bg-[var(--bg-card)] px-3.5 text-xs font-bold text-[var(--ink)] active:scale-95"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>{t.continueShopping}</span>
        </button>
      </div>

      {/* Rating Summary Card */}
      <div className="ed-card mt-4 rounded-3xl p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="display-font text-lg font-extrabold tracking-tight text-[var(--ink)]">
              {t.reviewSectionTitle}
            </h1>
            <p className="mt-0.5 text-xs font-medium text-[var(--ink-muted)]">
              {totalCount > 0
                ? t.reviewAvgSummary(avgStars, totalCount)
                : t.reviewEmpty}
            </p>
          </div>
          {totalCount > 0 && (
            <div className="flex items-center gap-2 rounded-2xl border border-[var(--border)] bg-[var(--bg-muted)] px-3.5 py-2">
              <Star className="h-5 w-5 fill-amber-400 text-amber-400" />
              <div className="leading-none">
                <p className="mono-font text-base font-extrabold text-[var(--ink)]">
                  {avgStars.toFixed(1)}
                </p>
                <p className="mt-0.5 text-[10px] font-semibold text-[var(--ink-muted)]">
                  / 5.0
                </p>
              </div>
            </div>
          )}
        </div>

        {availableStarTabs.length > 1 && (
          <div className="mt-3.5 flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setStarFilter(0)}
              className={`rounded-full px-3 py-1.5 text-[11px] font-bold transition-colors ${
                starFilter === 0
                  ? "bg-[var(--ink)] text-[var(--bg)]"
                  : "border border-[var(--border)] bg-[var(--bg)] text-[var(--ink-muted)]"
              }`}
            >
              {t.reviewFilterAll(reviews.length)}
            </button>
            {availableStarTabs.map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setStarFilter(star)}
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-bold transition-colors ${
                  starFilter === star
                    ? "bg-[var(--ink)] text-[var(--bg)]"
                    : "border border-[var(--border)] bg-[var(--bg)] text-[var(--ink-muted)]"
                }`}
              >
                <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                <span>
                  {star} ({starCounts[star]})
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* All Reviews Grid */}
      {filteredReviews.length === 0 ? (
        <div className="ed-card mt-4 rounded-3xl p-6 text-center">
          <p className="text-xs font-medium text-[var(--ink-muted)]">
            {totalCount > 0 ? t.reviewFilterEmpty : t.reviewEmpty}
          </p>
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {filteredReviews.map((rev) => {
            const dateLabel = formatReviewDate(rev.created_at, lang);
            return (
              <article
                key={rev.id}
                className="ed-card flex flex-col justify-between gap-2 rounded-2xl p-3.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-extrabold text-[var(--ink)]">
                      {rev.display_name}
                    </p>
                    <p className="truncate text-[10.5px] text-[var(--ink-muted)]">
                      {rev.item_summary}
                    </p>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-500/12 px-2 py-0.5 text-[10px] font-bold text-emerald-600">
                    <ShieldCheck className="h-3 w-3" />
                    {t.reviewVerifiedBadge}
                  </span>
                </div>
                <p className="text-[11.5px] leading-relaxed text-[var(--ink-body)]">
                  "{rev.comment}"
                </p>
                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star
                        key={n}
                        className={`h-3 w-3 ${
                          n <= rev.stars
                            ? "fill-amber-400 text-amber-400"
                            : "text-[var(--border-strong)]"
                        }`}
                      />
                    ))}
                  </div>
                  <span className="mono-font truncate text-[10px] text-[var(--ink-muted)]">
                    {dateLabel ? `${dateLabel} · ` : ""}
                    {rev.order_id}
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Pagination Load More if > 100 reviews */}
      {hasMore && (
        <button
          type="button"
          disabled={loadingMore}
          onClick={onLoadMore}
          className="ed-card mt-4 flex h-11 w-full items-center justify-center gap-2 rounded-full text-xs font-bold text-[var(--ink)] active:scale-[0.98] disabled:opacity-60"
        >
          {loadingMore && <Loader2 className="h-4 w-4 animate-spin" />}
          <span>{loadingMore ? t.loadingLabel : t.loadMoreReviewsBtn}</span>
        </button>
      )}
    </motion.div>
  );
}
