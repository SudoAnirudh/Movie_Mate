import { useCallback, useEffect, useMemo, useState } from 'react'
import { Film, Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { fetchItems, updateItem } from '../api/client'
import FilterBar from '../components/FilterBar'
import MediaCard from '../components/MediaCard'

const DEFAULT_FILTERS = {
  search: '',
  status: '',
  platform: '',
  genre: '',
  sort: 'updated_at',
  order: 'desc',
}

export default function LibraryPage({ onToast }) {
  const [items, setItems] = useState([])
  const [allGenres, setAllGenres] = useState([])
  const [filters, setFilters] = useState(DEFAULT_FILTERS)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadItems = useCallback(async (activeFilters) => {
    setLoading(true)
    setError('')
    try {
      const data = await fetchItems(activeFilters)
      setItems(data)
      if (!activeFilters.genre) {
        const unique = Array.from(new Set(data.map((i) => i.genre).filter(Boolean))).sort()
        setAllGenres((prev) => Array.from(new Set([...prev, ...unique])).sort())
      }
    } catch (err) {
      setError(err.message || 'Failed to load collection.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadItems(filters)
  }, [filters, loadItems])

  const handleFilterChange = useCallback((patch) => {
    setFilters((prev) => ({ ...prev, ...patch }))
  }, [])

  const handleResetFilters = useCallback(() => {
    setFilters(DEFAULT_FILTERS)
  }, [])

  const handleIncrementEpisode = useCallback(
    async (item) => {
      const nextEpisodes = Math.min(item.episodes_watched + 1, item.total_episodes)
      const shouldComplete = nextEpisodes === item.total_episodes && item.status !== 'completed'
      const patch = {
        episodes_watched: nextEpisodes,
        ...(shouldComplete ? { status: 'completed' } : {}),
      }

      try {
        const updated = await updateItem(item.id, patch)
        setItems((prev) => prev.map((entry) => (entry.id === item.id ? updated : entry)))
        if (shouldComplete) {
          onToast?.(`"${item.title}" Marked Completed!`)
        } else {
          onToast?.(`Logged Ep ${nextEpisodes}/${item.total_episodes} for "${item.title}"`)
        }
      } catch (err) {
        setError(err.message || 'Failed to update episode progress.')
      }
    },
    [onToast],
  )

  const genresList = useMemo(() => allGenres, [allGenres])

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <h1 className="font-display text-2xl font-bold tracking-tight text-[#0F172A]">
            My Collection
          </h1>
          <span className="rounded-full bg-[#F1F5F9] px-3 py-0.5 text-xs font-semibold text-[#475569]">
            {items.length} {items.length === 1 ? 'title' : 'titles'}
          </span>
        </div>

        <Link
          to="/add"
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[#1D4ED8]"
        >
          <Plus className="h-4 w-4" />
          Add Title
        </Link>
      </div>

      <FilterBar
        filters={filters}
        genres={genresList}
        onChange={handleFilterChange}
        onReset={handleResetFilters}
      />

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-[#DC2626]">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-52 animate-pulse rounded-xl border border-[#E2E8F0] bg-white p-4"
            >
              <div className="flex gap-3.5">
                <div className="h-24 w-16 rounded-lg bg-slate-200" />
                <div className="flex-1 space-y-2.5">
                  <div className="h-4 w-3/4 rounded bg-slate-200" />
                  <div className="h-3 w-1/2 rounded bg-slate-200" />
                  <div className="h-5 w-2/3 rounded-full bg-slate-200" />
                </div>
              </div>
              <div className="mt-6 h-8 w-full rounded bg-slate-100" />
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-[#E2E8F0] bg-white px-6 py-16 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#F1F5F9] text-[#475569]">
            <Film className="h-6 w-6" />
          </div>
          <h2 className="font-display text-base font-semibold text-[#0F172A]">
            No titles match your filters
          </h2>
          <p className="mt-1 text-sm text-[#475569]">
            Try adjusting your search or add a new movie or TV show.
          </p>
          <button
            type="button"
            onClick={handleResetFilters}
            className="mt-4 rounded-lg border border-[#E2E8F0] bg-white px-4 py-2 text-sm font-medium text-[#0F172A] hover:bg-[#F1F5F9]"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <MediaCard
              key={item.id}
              item={item}
              onIncrementEpisode={handleIncrementEpisode}
            />
          ))}
        </div>
      )}
    </div>
  )
}
