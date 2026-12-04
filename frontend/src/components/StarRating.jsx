import { Star } from 'lucide-react'

export default function StarRating({ value, onChange, readOnly = false, size = 'md' }) {
  const iconSize = size === 'sm' ? 'h-4 w-4' : 'h-5 w-5'

  if (readOnly) {
    if (!value) {
      return <span className="text-xs font-medium text-[#475569]">Unrated</span>
    }
    return (
      <div className="inline-flex items-center gap-1 text-amber-500" aria-label={`Rated ${value} of 5`}>
        <Star className={`${iconSize} fill-amber-400 text-amber-500`} />
        <span className="text-xs font-semibold text-[#0F172A]">{value}/5</span>
      </div>
    )
  }

  return (
    <div className="inline-flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = value !== null && value !== undefined && star <= value
        return (
          <button
            key={star}
            type="button"
            onClick={() => onChange?.(value === star ? null : star)}
            className="rounded p-0.5 transition-transform hover:scale-110 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
            aria-label={`Rate ${star} star${star > 1 ? 's' : ''}`}
          >
            <Star
              className={`${iconSize} ${
                filled ? 'fill-amber-400 text-amber-500' : 'text-slate-300 hover:text-amber-400'
              }`}
            />
          </button>
        )
      })}
      {value ? (
        <span className="ml-1.5 text-xs font-medium text-[#475569]">{value}/5</span>
      ) : (
        <span className="ml-1.5 text-xs text-[#475569]">Click to rate</span>
      )}
    </div>
  )
}
