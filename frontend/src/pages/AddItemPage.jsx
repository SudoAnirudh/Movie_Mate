import { useState } from 'react'
import { Sparkles } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { createItem, draftAiReview } from '../api/client'
import StarRating from '../components/StarRating'
import TmdbSearch from '../components/TmdbSearch'

const GENRES = ['Sci-Fi', 'Drama', 'Thriller', 'Comedy', 'Action', 'Documentary', 'Animation']
const PLATFORMS = ['Netflix', 'Prime Video', 'Apple TV+', 'JioHotstar', 'MUBI', 'Other']

export default function AddItemPage({ onToast }) {
  const navigate = useNavigate()
  const [form, setForm] = useState({
    title: '',
    director: '',
    media_type: 'movie',
    genre: 'Sci-Fi',
    platform: 'Netflix',
    status: 'wishlist',
    episodes_watched: 0,
    total_episodes: 1,
    rating: null,
    notes: '',
    review: '',
    poster_url: '',
    tmdb_id: null,
  })
  const [saving, setSaving] = useState(false)
  const [drafting, setDrafting] = useState(false)
  const [error, setError] = useState('')

  const handleTmdbSelect = (item) => {
    setForm((prev) => ({
      ...prev,
      title: item.title,
      director: item.director,
      media_type: item.media_type,
      genre: item.genre || prev.genre,
      total_episodes: item.media_type === 'tv_show' ? item.total_episodes : 1,
      episodes_watched: 0,
      poster_url: item.poster_url || '',
      tmdb_id: item.tmdb_id,
    }))
    onToast?.(`Autofilled "${item.title}" from TMDB`)
  }

  const handleDraftReview = async () => {
    if (!form.title.trim()) {
      setError('Enter a title before drafting a review with AI.')
      return
    }
    setDrafting(true)
    setError('')
    try {
      const data = await draftAiReview({
        title: form.title.trim(),
        media_type: form.media_type,
        rating: form.rating,
        notes: form.notes,
      })
      setForm((prev) => ({ ...prev, review: data.review }))
      onToast?.(data.source === 'llm' ? 'AI review drafted' : 'Review drafted (local fallback)')
    } catch (err) {
      setError(err.message || 'Failed to draft review.')
    } finally {
      setDrafting(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const title = form.title.trim()
    const director = form.director.trim()
    const genre = form.genre.trim()
    const platform = form.platform.trim()

    if (!title || !director || !genre || !platform) {
      setError('Title, director/creator, genre, and platform are required.')
      return
    }

    const totalEpisodes = form.media_type === 'movie' ? 1 : Number(form.total_episodes) || 1
    const episodesWatched =
      form.media_type === 'movie'
        ? form.status === 'completed'
          ? 1
          : 0
        : Number(form.episodes_watched) || 0

    if (episodesWatched > totalEpisodes) {
      setError('Episodes watched cannot exceed total episodes.')
      return
    }

    setSaving(true)
    setError('')
    try {
      await createItem({
        title,
        director,
        media_type: form.media_type,
        genre,
        platform,
        status: form.status,
        episodes_watched: episodesWatched,
        total_episodes: totalEpisodes,
        rating: form.rating,
        notes: form.notes.trim() || null,
        review: form.review.trim() || null,
        poster_url: form.poster_url.trim() || null,
        tmdb_id: form.tmdb_id,
      })
      onToast?.(`Added "${title}" to your library`)
      navigate('/')
    } catch (err) {
      setError(err.message || 'Failed to save title.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#0F172A]">
          Add Title
        </h1>
        <p className="mt-1 text-sm text-[#475569]">
          Search TMDB to auto-fill metadata, or enter details manually below.
        </p>
      </div>

      <TmdbSearch onSelect={handleTmdbSelect} />

      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-sm"
      >
        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-[#DC2626]">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#475569]">
              Title *
            </label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
              placeholder="e.g., Severance"
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0F172A] focus:border-[#2563EB] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#475569]">
              Director / Creator *
            </label>
            <input
              type="text"
              required
              value={form.director}
              onChange={(e) => setForm((prev) => ({ ...prev, director: e.target.value }))}
              placeholder="e.g., Dan Erickson"
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0F172A] focus:border-[#2563EB] focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#475569]">
              Media Type
            </label>
            <div className="grid grid-cols-2 rounded-lg border border-[#E2E8F0] bg-[#F1F5F9] p-1">
              {['movie', 'tv_show'].map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      media_type: type,
                      total_episodes: type === 'movie' ? 1 : Math.max(prev.total_episodes, 8),
                      episodes_watched: type === 'movie' ? 0 : prev.episodes_watched,
                    }))
                  }
                  className={`rounded-md py-1.5 text-xs font-semibold transition-colors ${
                    form.media_type === type
                      ? 'bg-white text-[#2563EB] shadow-sm'
                      : 'text-[#475569] hover:text-[#0F172A]'
                  }`}
                >
                  {type === 'movie' ? 'Movie' : 'TV Show'}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#475569]">
              Genre *
            </label>
            <input
              list="genre-options"
              required
              value={form.genre}
              onChange={(e) => setForm((prev) => ({ ...prev, genre: e.target.value }))}
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0F172A] focus:border-[#2563EB] focus:bg-white focus:outline-none"
            />
            <datalist id="genre-options">
              {GENRES.map((g) => (
                <option key={g} value={g} />
              ))}
            </datalist>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#475569]">
              Platform *
            </label>
            <select
              value={form.platform}
              onChange={(e) => setForm((prev) => ({ ...prev, platform: e.target.value }))}
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0F172A] focus:border-[#2563EB] focus:bg-white focus:outline-none"
            >
              {PLATFORMS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#475569]">
              Watch Status
            </label>
            <select
              value={form.status}
              onChange={(e) => setForm((prev) => ({ ...prev, status: e.target.value }))}
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0F172A] focus:border-[#2563EB] focus:bg-white focus:outline-none"
            >
              <option value="wishlist">Wishlist</option>
              <option value="watching">Watching</option>
              <option value="completed">Completed</option>
            </select>
          </div>

          {form.media_type === 'tv_show' && (
            <>
              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#475569]">
                  Episodes Watched
                </label>
                <input
                  type="number"
                  min={0}
                  max={form.total_episodes}
                  value={form.episodes_watched}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, episodes_watched: Number(e.target.value) }))
                  }
                  className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0F172A] focus:border-[#2563EB] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#475569]">
                  Total Episodes
                </label>
                <input
                  type="number"
                  min={1}
                  value={form.total_episodes}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, total_episodes: Number(e.target.value) }))
                  }
                  className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0F172A] focus:border-[#2563EB] focus:bg-white focus:outline-none"
                />
              </div>
            </>
          )}
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#475569]">
            Rating (Optional)
          </label>
          <StarRating
            value={form.rating}
            onChange={(rating) => setForm((prev) => ({ ...prev, rating }))}
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#475569]">
            Rough Notes
          </label>
          <textarea
            rows={2}
            value={form.notes}
            onChange={(e) => setForm((prev) => ({ ...prev, notes: e.target.value }))}
            placeholder="Quick bullet notes (used by AI to draft a review)..."
            className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0F172A] focus:border-[#2563EB] focus:bg-white focus:outline-none"
          />
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label className="text-xs font-semibold uppercase tracking-wide text-[#475569]">
              Review
            </label>
            <button
              type="button"
              onClick={handleDraftReview}
              disabled={drafting}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#2563EB] px-3 py-1 text-xs font-semibold text-[#2563EB] transition-colors hover:bg-[#2563EB] hover:text-white disabled:opacity-50"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {drafting ? 'Drafting...' : 'Draft Review with AI'}
            </button>
          </div>
          <textarea
            rows={3}
            value={form.review}
            onChange={(e) => setForm((prev) => ({ ...prev, review: e.target.value }))}
            placeholder="Write your thoughts or click Draft Review with AI..."
            className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0F172A] focus:border-[#2563EB] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex items-center justify-end gap-3 border-t border-[#E2E8F0] pt-4">
          <Link
            to="/"
            className="rounded-lg px-4 py-2 text-sm font-medium text-[#475569] hover:text-[#0F172A]"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-[#2563EB] px-5 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            {saving ? 'Saving...' : 'Save Title'}
          </button>
        </div>
      </form>
    </div>
  )
}
