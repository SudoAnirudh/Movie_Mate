import { useEffect, useState } from 'react'
import { Search, X } from 'lucide-react'

const PLATFORMS = ['Netflix', 'Prime Video', 'Apple TV+', 'JioHotstar', 'MUBI', 'Other']

export default function FilterBar({ filters, genres, onChange, onReset }) {
  const [searchInput, setSearchInput] = useState(filters.search || '')

  useEffect(() => {
    setSearchInput(filters.search || '')
  }, [filters.search])

  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchInput !== (filters.search || '')) {
        onChange({ search: searchInput })
      }
    }, 250)
    return () => clearTimeout(timer)
  }, [searchInput, filters.search, onChange])

  const hasActiveFilters = Boolean(
    filters.search || filters.status || filters.platform || filters.genre || filters.sort !== 'updated_at',
  )

  return (
    <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-sm">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#475569]" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search title or director..."
            className="w-full rounded-lg border border-[#E2E8F0] bg-[#F1F5F9] py-2 pl-9 pr-3 text-sm text-[#0F172A] placeholder:text-[#475569] focus:border-[#2563EB] focus:bg-white focus:outline-none"
          />
        </div>

        <select
          aria-label="Filter by status"
          value={filters.status || ''}
          onChange={(e) => onChange({ status: e.target.value })}
          className="rounded-lg border border-[#E2E8F0] bg-[#F1F5F9] px-3 py-2 text-sm text-[#0F172A] focus:border-[#2563EB] focus:bg-white focus:outline-none"
        >
          <option value="">All Statuses</option>
          <option value="watching">Watching</option>
          <option value="completed">Completed</option>
          <option value="wishlist">Wishlist</option>
        </select>

        <select
          aria-label="Filter by platform"
          value={filters.platform || ''}
          onChange={(e) => onChange({ platform: e.target.value })}
          className="rounded-lg border border-[#E2E8F0] bg-[#F1F5F9] px-3 py-2 text-sm text-[#0F172A] focus:border-[#2563EB] focus:bg-white focus:outline-none"
        >
          <option value="">All Platforms</option>
          {PLATFORMS.map((platform) => (
            <option key={platform} value={platform}>
              {platform}
            </option>
          ))}
        </select>

        <div className="flex gap-2">
          <select
            aria-label="Filter by genre"
            value={filters.genre || ''}
            onChange={(e) => onChange({ genre: e.target.value })}
            className="w-1/2 rounded-lg border border-[#E2E8F0] bg-[#F1F5F9] px-2.5 py-2 text-sm text-[#0F172A] focus:border-[#2563EB] focus:bg-white focus:outline-none"
          >
            <option value="">All Genres</option>
            {genres.map((genre) => (
              <option key={genre} value={genre}>
                {genre}
              </option>
            ))}
          </select>

          <select
            aria-label="Sort items"
            value={filters.sort || 'updated_at'}
            onChange={(e) => {
              const sort = e.target.value
              onChange({ sort, order: sort === 'title' ? 'asc' : 'desc' })
            }}
            className="w-1/2 rounded-lg border border-[#E2E8F0] bg-[#F1F5F9] px-2.5 py-2 text-sm text-[#0F172A] focus:border-[#2563EB] focus:bg-white focus:outline-none"
          >
            <option value="updated_at">Recently Updated</option>
            <option value="rating">Highest Rated</option>
            <option value="title">Title A-Z</option>
          </select>
        </div>
      </div>

      {hasActiveFilters && (
        <div className="mt-3 flex justify-end">
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#2563EB] hover:text-[#1D4ED8]"
          >
            <X className="h-3.5 w-3.5" />
            Clear Filters
          </button>
        </div>
      )}
    </div>
  )
}
