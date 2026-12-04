import { useEffect, useState } from 'react'
import { Check, Plus, Sparkles } from 'lucide-react'
import { createItem, fetchAnalytics, fetchItems, getRecommendations } from '../api/client'
import WatchChart from '../components/WatchChart'

export default function AnalyticsPage({ onToast }) {
  const [analytics, setAnalytics] = useState(null)
  const [existingTitles, setExistingTitles] = useState(new Set())
  const [recommendations, setRecommendations] = useState([])
  const [recSource, setRecSource] = useState('')
  const [loading, setLoading] = useState(true)
  const [recLoading, setRecLoading] = useState(false)
  const [addingTitle, setAddingTitle] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    async function load() {
      setLoading(true)
      try {
        const [analyticsData, itemsData] = await Promise.all([fetchAnalytics(), fetchItems()])
        if (!active) return
        setAnalytics(analyticsData)
        setExistingTitles(new Set(itemsData.map((i) => i.title.trim().toLowerCase())))
      } catch (err) {
        if (active) setError(err.message || 'Failed to load analytics.')
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [])

  const handleGetRecommendations = async () => {
    setRecLoading(true)
    setError('')
    try {
      const data = await getRecommendations()
      setRecommendations(data.recommendations || [])
      setRecSource(data.source || '')
    } catch (err) {
      setError(err.message || 'Failed to fetch AI recommendations.')
    } finally {
      setRecLoading(false)
    }
  }

  const handleAddToWishlist = async (rec) => {
    const key = rec.title.trim().toLowerCase()
    if (existingTitles.has(key) || addingTitle === rec.title) return
    setAddingTitle(rec.title)
    try {
      await createItem({
        title: rec.title,
        director: rec.director,
        media_type: rec.media_type,
        genre: rec.genre,
        platform: rec.platform,
        status: 'wishlist',
        episodes_watched: 0,
        total_episodes: rec.media_type === 'movie' ? 1 : rec.total_episodes || 1,
        notes: rec.reason,
      })
      setExistingTitles((prev) => new Set([...prev, key]))
      onToast?.(`Added "${rec.title}" to Wishlist`)
    } catch (err) {
      setError(err.message || 'Failed to add to wishlist.')
    } finally {
      setAddingTitle('')
    }
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-28 animate-pulse rounded-xl border border-[#E2E8F0] bg-white" />
        <div className="h-80 animate-pulse rounded-xl border border-[#E2E8F0] bg-white" />
      </div>
    )
  }

  const totals = analytics?.totals || { total_items: 0, completed: 0, minutes_30d: 0 }
  const hours30d = (totals.minutes_30d / 60).toFixed(1)

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#0F172A]">
          Analytics &amp; AI Picks
        </h1>
        <p className="mt-1 text-sm text-[#475569]">
          Track your watch-time trend, active series pace, and personalized recommendations.
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-[#DC2626]">
          {error}
        </div>
      )}

      {/* Top KPI Strip */}
      <div className="grid grid-cols-1 divide-y divide-[#E2E8F0] rounded-xl border border-[#E2E8F0] bg-white shadow-sm sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        <div className="p-6">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#475569]">Total Titles</p>
          <p className="mt-2 font-display text-3xl font-bold text-[#0F172A]">{totals.total_items}</p>
        </div>
        <div className="p-6">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#475569]">Completed</p>
          <p className="mt-2 font-display text-3xl font-bold text-[#059669]">{totals.completed}</p>
        </div>
        <div className="p-6">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#475569]">
            Hours Watched (30d)
          </p>
          <p className="mt-2 font-display text-3xl font-bold text-[#2563EB]">{hours30d}h</p>
        </div>
      </div>

      {/* Weekly Chart + Platform Breakdown */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-sm lg:col-span-2">
          <h2 className="mb-4 font-display text-base font-semibold text-[#0F172A]">
            Weekly Watch Time (Last 6 Weeks)
          </h2>
          <WatchChart data={analytics?.weekly_watch_time || []} />
        </div>

        <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-sm">
          <h2 className="mb-4 font-display text-base font-semibold text-[#0F172A]">
            By Platform
          </h2>
          {(analytics?.by_platform || []).length === 0 ? (
            <p className="text-sm text-[#475569]">No titles logged yet.</p>
          ) : (
            <ul className="space-y-3">
              {analytics.by_platform.map((entry) => (
                <li key={entry.platform} className="flex items-center justify-between text-sm">
                  <span className="font-medium text-[#0F172A]">{entry.platform}</span>
                  <span className="rounded-full bg-[#F1F5F9] px-2.5 py-0.5 text-xs font-semibold text-[#475569]">
                    {entry.count}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Completion Estimates Table */}
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-sm">
        <h2 className="mb-4 font-display text-base font-semibold text-[#0F172A]">
          Completion Estimates (Watching TV Shows)
        </h2>
        {(analytics?.completion_estimates || []).length === 0 ? (
          <p className="text-sm text-[#475569]">
            No active TV shows with remaining episodes right now.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F1F5F9] text-xs font-semibold uppercase tracking-wide text-[#475569]">
                  <th className="px-4 py-2.5">Show</th>
                  <th className="px-4 py-2.5">Platform</th>
                  <th className="px-4 py-2.5">Episodes Left</th>
                  <th className="px-4 py-2.5">Your Pace</th>
                  <th className="px-4 py-2.5">Estimated Finish</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {analytics.completion_estimates.map((row) => (
                  <tr key={row.id}>
                    <td className="px-4 py-3 font-medium text-[#0F172A]">{row.title}</td>
                    <td className="px-4 py-3 text-[#475569]">{row.platform}</td>
                    <td className="px-4 py-3 text-[#475569]">
                      {row.episodes_left} ({row.episodes_watched}/{row.total_episodes})
                    </td>
                    <td className="px-4 py-3 text-[#475569]">{row.episodes_per_week} eps/week</td>
                    <td className="px-4 py-3 font-semibold text-[#2563EB]">
                      ~{row.estimated_days} days
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* AI Recommendations Panel */}
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold text-[#0F172A]">
              AI Recommendations
            </h2>
            <p className="mt-0.5 text-xs text-[#475569]">
              Grounded in your highest-rated and completed titles
              {recSource ? ` · Source: ${recSource}` : ''}.
            </p>
          </div>
          <button
            type="button"
            onClick={handleGetRecommendations}
            disabled={recLoading}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-[#1D4ED8] disabled:bg-slate-300"
          >
            <Sparkles className="h-4 w-4" />
            {recLoading ? 'Thinking...' : 'Get AI Recommendations'}
          </button>
        </div>

        {recommendations.length > 0 && (
          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
            {recommendations.map((rec) => {
              const alreadyAdded = existingTitles.has(rec.title.trim().toLowerCase())
              return (
                <div
                  key={rec.title}
                  className="flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4"
                >
                  <div>
                    <h3 className="font-display text-base font-semibold text-[#0F172A]">
                      {rec.title}
                    </h3>
                    <p className="mt-0.5 text-xs text-[#475569]">{rec.director}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-medium text-[#475569]">
                        {rec.genre}
                      </span>
                      <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-medium text-[#475569]">
                        {rec.platform}
                      </span>
                    </div>
                    <p className="mt-3 text-xs leading-relaxed text-[#475569]">{rec.reason}</p>
                  </div>

                  <button
                    type="button"
                    disabled={alreadyAdded || addingTitle === rec.title}
                    onClick={() => handleAddToWishlist(rec)}
                    className={`mt-4 inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                      alreadyAdded
                        ? 'cursor-default bg-[#D1FAE5] text-[#059669]'
                        : 'border border-[#2563EB] bg-white text-[#2563EB] hover:bg-[#2563EB] hover:text-white'
                    }`}
                  >
                    {alreadyAdded ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        Added
                      </>
                    ) : (
                      <>
                        <Plus className="h-3.5 w-3.5" />
                        {addingTitle === rec.title ? 'Adding...' : 'Add to Wishlist'}
                      </>
                    )}
                  </button>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
