import useSWR from 'swr'
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { api } from '../../services/api'

export default function ActivityChart({ compact = false }) {
  const { data: trend = [], isLoading } = useSWR(
    'admin-analytics-trend',
    async () => {
      const res = await api.get('/api/admin/analytics')
      return res.data?.data?.analytics?.monthlyTrend || []
    },
    { shouldRetryOnError: false }
  )

  return (
    <div className="ws-panel">
      <div className="ws-panel-heading">
        <div>
          <h2>{compact ? 'Platform activity' : 'Marketplace activity'}</h2>
          <p>Live monthly application totals from MongoDB.</p>
        </div>
      </div>
      {isLoading ? (
        <div className="ws-chart" role="status">
          Loading platform activity...
        </div>
      ) : (
        <div
          className="ws-chart"
          role="img"
          aria-label={`Applications by month: ${trend.map(item => `${item.month} ${item.applications}`).join(', ')}`}
        >
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={trend} margin={{ top: 10, right: 12, left: -25, bottom: 0 }}>
              <defs>
                <linearGradient id="live-activity-fill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#2563eb" stopOpacity={0.16} />
                  <stop offset="100%" stopColor="#2563eb" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#64748b' }} />
              <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#64748b' }} allowDecimals={false} />
              <Tooltip />
              <Area
                type="monotone"
                dataKey="applications"
                stroke="#2563eb"
                fill="url(#live-activity-fill)"
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  )
}
