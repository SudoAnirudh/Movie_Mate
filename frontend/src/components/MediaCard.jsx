import { useState } from 'react'
import { Film, Plus, Tv } from 'lucide-react'
import { Link } from 'react-router-dom'
import StarRating from './StarRating'

const STATUS_STYLES = {
  watching: 'bg-[#FEF3C7] text-[#D97706]',
  completed: 'bg-[#D1FAE5] text-[#059669]',
  wishlist: 'bg-[#E0E7FF] text-[#4F46E5]',
}

const STATUS_LABELS = {
  watching: 'Watching',
  completed: 'Completed',
  wishlist: 'Wishlist',
}

export default function MediaCard({ item, onIncrementEpisode }) {
  const [updating, setUpdating] = useState(false)
  const isTv = item.media_type === 'tv_show'
  const progressPct = isTv && item.total_episodes > 0
    ? Math.min(Math.round((item.episodes_watched / item.total_episodes) * 100), 100)
    : 0
  const atMax = isTv && item.episodes_watched >= item.total_episodes

  const handlePlusOne = async () => {
    if (updating || atMax) return
    setUpdating(true)
    try {
      await onIncrementEpisode(item)
    } finally {
      setUpdating(false)
    }
  }

  return (
    <article className="flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-sm transition-shadow hover:shadow-md">
      <div>
        <div className="flex gap-3.5">
          {item.poster_url ? (
            <img
              src={item.poster_url}
              alt={item.title}
              className="h-24 w-16 shrink-0 rounded-lg border border-[#E2E8F0] object-cover"
            />
          ) : (
            <div className="flex h-24 w-16 shrink-0 items-center justify-center rounded-lg border border-[#E2E8F0] bg-[#F1F5F9] text-[#475569]">
              {isTv ? <Tv className="h-6 w-6" /> : <Film className="h-6 w-6" />}
            </div>
          )}

          <div className="min-w-0 flex-1">
            <div className="flex items-start justify-between gap-2">
              <Link
                to={`/item/${item.id}`}
                className="truncate font-display text-base font-semibold text-[#0F172A] hover:text-[#2563EB]"
                title={item.title}
              >
                {item.title}
              </Link>
              <span
                className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                  STATUS_STYLES[item.status] || STATUS_STYLES.wishlist
                }`}
              >
                {STATUS_LABELS[item.status] || item.status}
              </span>
            </div>

            <p className="mt-0.5 truncate text-sm text-[#475569]">{item.director}</p>

            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <span className="rounded-full bg-[#F1F5F9] px-2.5 py-0.5 text-xs font-medium text-[#475569]">
                {isTv ? 'TV Show' : 'Movie'}
              </span>
              <span className="rounded-full bg-[#F1F5F9] px-2.5 py-0.5 text-xs font-medium text-[#475569]">
                {item.platform}
              </span>
              <span className="rounded-full bg-[#F1F5F9] px-2.5 py-0.5 text-xs font-medium text-[#475569]">
                {item.genre}
              </span>
            </div>
          </div>
        </div>

        {isTv && (
          <div className="mt-4 rounded-lg bg-[#F8FAFC] p-2.5">
            <div className="mb-1.5 flex items-center justify-between text-xs font-medium">
              <span className="text-[#475569]">
                Ep {item.episodes_watched} / {item.total_episodes}
              </span>
              <button
                type="button"
                onClick={handlePlusOne}
                disabled={updating || atMax}
                className="inline-flex items-center gap-1 rounded-md bg-[#2563EB] px-2 py-1 text-xs font-medium text-white transition-colors hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                <Plus className="h-3 w-3" />
                {updating ? 'Saving...' : '1 Ep'}
              </button>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200">
              <div
                className="h-full rounded-full bg-[#2563EB] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between gap-3 border-t border-[#E2E8F0] pt-3">
        <div className="min-w-0 flex-1">
          <StarRating value={item.rating} readOnly size="sm" />
          {item.review && (
            <p className="mt-1 truncate text-xs text-[#475569]" title={item.review}>
              {item.review}
            </p>
          )}
        </div>
        <Link
          to={`/item/${item.id}`}
          className="shrink-0 text-xs font-semibold text-[#2563EB] hover:text-[#1D4ED8]"
        >
          Edit / Details
        </Link>
      </div>
    </article>
  )
}
