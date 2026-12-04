import { useState } from 'react'
import { Film, Search, Sparkles, Tv } from 'lucide-react'
import { searchTmdb } from '../api/client'

export default function TmdbSearch({ onSelect }) {
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(false)
  const [results, setResults] = useState([])
  const [helperNote, setHelperNote] = useState('')
  const [error, setError] = useState('')

  const handleSearch = async (e) => {
    e.preventDefault()
    if (!query.trim()) return

    setLoading(true)
    setError('')
    setHelperNote('')
    try {
      const data = await searchTmdb(query.trim())
      setResults(data.results || [])
      if (data.source === 'fallback' && (!data.results || data.results.length === 0)) {
        setHelperNote('TMDB API key not configured. Enter details manually below.')
      } else if (data.results.length === 0) {
        setHelperNote('No matching TMDB titles found. You can enter details manually below.')
      }
    } catch (err) {
      setError(err.message || 'TMDB search failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-sm">
      <div className="mb-3 flex items-center gap-2">
        <Sparkles className="h-4 w-4 text-[#2563EB]" />
        <h2 className="font-display text-sm font-semibold text-[#0F172A]">
          Quick-Fill Search (TMDB / iTunes)
        </h2>
      </div>

      <form onSubmit={handleSearch} className="flex flex-col gap-2.5 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#475569]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search movie or TV show on TMDB..."
            className="w-full rounded-lg border border-[#E2E8F0] bg-[#F1F5F9] py-2 pl-9 pr-3 text-sm text-[#0F172A] focus:border-[#2563EB] focus:bg-white focus:outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={loading || !query.trim()}
          className="rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          {loading ? 'Searching...' : 'Search'}
        </button>
      </form>

      {error && <p className="mt-2.5 text-xs font-medium text-[#DC2626]">{error}</p>}
      {helperNote && <p className="mt-2.5 text-xs text-[#475569]">{helperNote}</p>}

      {results.length > 0 && (
        <ul className="mt-4 divide-y divide-[#E2E8F0] rounded-lg border border-[#E2E8F0]">
          {results.map((item) => (
            <li key={`${item.media_type}-${item.tmdb_id}`} className="flex items-center justify-between gap-3 p-3">
              <div className="flex min-w-0 items-center gap-3">
                {item.poster_url ? (
                  <img
                    src={item.poster_url}
                    alt={item.title}
                    className="h-12 w-8 shrink-0 rounded object-cover"
                  />
                ) : (
                  <div className="flex h-12 w-8 shrink-0 items-center justify-center rounded bg-[#F1F5F9] text-[#475569]">
                    {item.media_type === 'tv_show' ? <Tv className="h-4 w-4" /> : <Film className="h-4 w-4" />}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[#0F172A]">{item.title}</p>
                  <p className="truncate text-xs text-[#475569]">
                    {item.director} · {item.media_type === 'tv_show' ? `${item.total_episodes} eps` : 'Movie'} · {item.genre}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  onSelect(item)
                  setResults([])
                }}
                className="shrink-0 rounded-lg border border-[#2563EB] px-3 py-1.5 text-xs font-semibold text-[#2563EB] transition-colors hover:bg-[#2563EB] hover:text-white"
              >
                Use This
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
