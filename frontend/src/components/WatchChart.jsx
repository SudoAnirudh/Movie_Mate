import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

export default function WatchChart({ data = [] }) {
  const hasWatchTime = data.some((point) => point.minutes > 0)

  if (!hasWatchTime) {
    return (
      <div className="flex h-[280px] items-center justify-center rounded-lg border border-dashed border-[#E2E8F0] bg-[#F8FAFC] px-6 text-center text-sm text-[#475569]">
        Log an episode or complete a movie to see your weekly watch-time trend.
      </div>
    )
  }

  return (
    <div className="h-[280px] w-full">
      <ResponsiveContainer width="100%" height={280}>
        <BarChart data={data} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
          <XAxis dataKey="week" tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} />
          <YAxis tick={{ fontSize: 12, fill: '#475569' }} axisLine={false} tickLine={false} unit="m" />
          <Tooltip
            cursor={{ fill: '#F1F5F9' }}
            contentStyle={{
              borderRadius: '8px',
              border: '1px solid #E2E8F0',
              fontSize: '12px',
            }}
            formatter={(value, _name, props) => [`${value} mins (${props.payload.episodes} eps)`, 'Watch Time']}
          />
          <Bar dataKey="minutes" fill="#2563EB" radius={[6, 6, 0, 0]} maxBarSize={44} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
