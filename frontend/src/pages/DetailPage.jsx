import { useEffect, useState } from 'react'
import { ArrowLeft, Clock, Film, Minus, Plus, Sparkles, Trash2, Tv } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { deleteItem, draftAiReview, fetchAnalytics, fetchItem, updateItem } from '../api/client'
import StarRating from '../components/StarRating'

export default function DetailPage({ onToast }) {
  const { id } = useParams()
  const navigate = useNavigate()

  const [item, setItem] = useState(null)
  const [estimate, setEstimate] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [drafting, setDrafting] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [error, setError] = useState('')

  const [status, setStatus] = useState('wishlist')
  const [episodesWatched, setEpisodesWatched] = useState(0)
  const [rating, setRating] = useState(null)
  const [notes, setNotes] = useState('')
  const [review, setReview] = useState('')

  useEffect(() => {
    let active = true
    async function load() {
      setLoading(true)
      setError('')
      try {
        const data = await fetchItem(id)
        if (!active) return
        setItem(data)
        setStatus(data.status)
        setEpisodesWatched(data.episodes_watched)
        setRating(data.rating)
        setNotes(data.notes || '')
        setReview(data.review || '')

        if (data.media_type === 'tv_show' && data.status === 'watching') {
          const analytics = await fetchAnalytics()
          if (!active) return
          const match = analytics.completion_estimates.find((c) => c.id === data.id)
          setEstimate(match || null)
        }
      } catch (err) {
        if (active) setError(err.message || 'Failed to load title.')
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [id])

  const handleEpisodeStep = async (delta) => {
    if (!item || saving) return
    const next = Math.max(0, Math.min(episodesWatched + delta, item.total_episodes))
    if (next === episodesWatched) return
    const shouldComplete = next === item.total_episodes && status !== 'completed'
    const nextStatus = shouldComplete ? 'completed' : status

    setSaving(true)
    setError('')
    try {
      const updated = await updateItem(item.id, {
        episodes_watched: next,
        ...(shouldComplete ? { status: 'completed' } : {}),
      })
      setItem(updated)
      setEpisodesWatched(updated.episodes_watched)
      setStatus(nextStatus)
      onToast?.(shouldComplete ? `"${item.title}" Marked Completed!` : `Updated to Ep ${next}/${item.total_episodes}`)
    } catch (err) {
      setError(err.message || 'Failed to update episodes.')
    } finally {
      setSaving(false)
    }
  }

  const handleDraftReview = async () => {
    if (!item) return
    setDrafting(true)
    setError('')
    try {
      const data = await draftAiReview({
        title: item.title,
        media_type: item.media_type,
        rating,
        notes,
      })
      setReview(data.review)
      onToast?.(data.source === 'llm' ? 'AI review drafted' : 'Review drafted (local fallback)')
    } catch (err) {
      setError(err.message || 'Failed to draft review.')
    } finally {
      setDrafting(false)
    }
  }

  const handleSave = async (e) => {
    e.preventDefault()
    if (!item) return
    setSaving(true)
    setError('')
    try {
      const updated = await updateItem(item.id, {
        status,
        episodes_watched: episodesWatched,
        rating,
        notes: notes.trim() || null,
        review: review.trim() || null,
      })
      setItem(updated)
      onToast?.('Changes saved')
    } catch (err) {
      setError(err.message || 'Failed to save changes.')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!item) return
    try {
      await deleteItem(item.id)
      onToast?.(`Deleted "${item.title}"`)
      navigate('/')
    } catch (err) {
      setError(err.message || 'Failed to delete item.')
    }
  }

  if (loading) {
    return <div className="h-64 animate-pulse rounded-xl border border-[#E2E8F0] bg-white p-6" />
  }

  if (!item) {
    return (
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-8 text-center">
        <p className="text-sm text-[#DC2626]">{error || 'Item not found.'}</p>
        <Link to="/" className="mt-4 inline-block text-sm font-medium text-[#2563EB]">
          ← Back to Library
        </Link>
      </div>
    )
  }

  const isTv = item.media_type === 'tv_show'

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#475569] hover:text-[#0F172A]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Library
        </Link>

        {confirmDelete ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDelete}
              className="rounded-lg bg-[#DC2626] px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
            >
              Confirm Delete?
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-medium text-[#475569]"
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-[#DC2626] hover:bg-red-50"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete
          </button>
        )}
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-[#DC2626]">
          {error}
        </div>
      )}

      <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-sm">
        <div className="flex gap-4">
          {item.poster_url ? (
            <img
              src={item.poster_url}
              alt={item.title}
              className="h-28 w-20 shrink-0 rounded-lg border border-[#E2E8F0] object-cover"
            />
          ) : (
            <div className="flex h-28 w-20 shrink-0 items-center justify-center rounded-lg border border-[#E2E8F0] bg-[#F1F5F9] text-[#475569]">
              {isTv ? <Tv className="h-7 w-7" /> : <Film className="h-7 w-7" />}
            </div>
          )}
          <div>
            <h1 className="font-display text-2xl font-bold text-[#0F172A]">{item.title}</h1>
            <p className="mt-1 text-sm text-[#475569]">{item.director}</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <span className="rounded-full bg-[#F1F5F9] px-3 py-0.5 text-xs font-medium text-[#475569]">
                {isTv ? 'TV Show' : 'Movie'}
              </span>
              <span className="rounded-full bg-[#F1F5F9] px-3 py-0.5 text-xs font-medium text-[#475569]">
                {item.platform}
              </span>
              <span className="rounded-full bg-[#F1F5F9] px-3 py-0.5 text-xs font-medium text-[#475569]">
                {item.genre}
              </span>
            </div>
          </div>
        </div>
      </div>

      {estimate && (
        <div className="flex items-center justify-between rounded-xl border border-blue-200 bg-blue-50/70 px-5 py-4">
          <div className="flex items-center gap-3">
            <Clock className="h-5 w-5 text-[#2563EB]" />
            <div>
              <p className="text-sm font-semibold text-[#0F172A]">
                Estimated Finish: ~{estimate.estimated_days} days
              </p>
              <p className="text-xs text-[#475569]">
                {estimate.episodes_left} episodes left at your pace of {estimate.episodes_per_week} eps/week
              </p>
            </div>
          </div>
        </div>
      )}

      <form
        onSubmit={handleSave}
        className="space-y-5 rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-sm"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#475569]">
              Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0F172A] focus:border-[#2563EB] focus:bg-white focus:outline-none"
            >
              <option value="wishlist">Wishlist</option>
              <option value="watching">Watching</option>
              <option value="completed">Completed</option>
            </select>
          </div>

          {isTv && (
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#475569]">
                Episode Progress ({episodesWatched} / {item.total_episodes})
              </label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleEpisodeStep(-1)}
                  disabled={saving || episodesWatched <= 0}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm font-medium text-[#0F172A] hover:bg-[#F1F5F9] disabled:opacity-40"
                >
                  <Minus className="h-4 w-4" />1
                </button>
                <span className="min-w-[4rem] text-center text-sm font-semibold text-[#0F172A]">
                  Ep {episodesWatched}
                </span>
                <button
                  type="button"
                  onClick={() => handleEpisodeStep(1)}
                  disabled={saving || episodesWatched >= item.total_episodes}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#2563EB] px-3 py-2 text-sm font-medium text-white hover:bg-[#1D4ED8] disabled:bg-slate-300"
                >
                  <Plus className="h-4 w-4" />1
                </button>
              </div>
            </div>
          )}
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#475569]">
            Rating
          </label>
          <StarRating value={rating} onChange={setRating} />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-[#475569]">
            Rough Notes
          </label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Jot down quick impressions..."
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
            rows={4}
            value={review}
            onChange={(e) => setReview(e.target.value)}
            placeholder="Your review..."
            className="w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm text-[#0F172A] focus:border-[#2563EB] focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex justify-end border-t border-[#E2E8F0] pt-4">
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-[#2563EB] px-5 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#1D4ED8] disabled:bg-slate-300"
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  )
}
