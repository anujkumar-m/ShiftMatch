import useSWR from 'swr'
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { api } from '../../services/api'

const colors = ['#2563eb', '#14b8a6', '#94a3b8', '#cbd5e1', '#f59e0b', '#6366f1']

function ChartCard({ title, data, dataKey = 'value', nameKey = 'name', pie = false }) {
  return (
    <section className="ws-panel">
      <div className="ws-panel-heading">
        <div>
          <h2>{title}</h2>
          <p>Live marketplace analytics</p>
        </div>
      </div>
      {!data.length ? (
        <div className="ws-empty">
          <strong>No data recorded yet</strong>
          <p>Chart data will populate as platform activity grows.</p>
        </div>
      ) : (
        <div
          className="ws-chart"
          role="img"
          aria-label={`${title}: ${data.map(item => `${item[nameKey]} ${item[dataKey]}`).join(', ')}`}
        >
          <ResponsiveContainer width="100%" height="100%">
            {pie ? (
              <PieChart>
                <Pie data={data} dataKey={dataKey} nameKey={nameKey} outerRadius={75} innerRadius={42}>
                  {data.map((item, i) => (
                    <Cell key={item[nameKey]} fill={colors[i % colors.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            ) : (
              <BarChart data={data} margin={{ top: 5, right: 5, left: -25, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="#e2e8f0" />
                <XAxis dataKey={nameKey} axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#64748b' }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#64748b' }} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey={dataKey} fill="#2563eb" radius={[4, 4, 0, 0]} />
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>
      )}
      {pie && data.length > 0 && (
        <div className="ws-chart-legend">
          {data.map((item, i) => (
            <span key={item[nameKey]}>
              <i style={{ background: colors[i % colors.length] }} />
              {item[nameKey]}: {item[dataKey]}
            </span>
          ))}
        </div>
      )}
    </section>
  )
}

export default function AnalyticsCharts() {
  const { data: analytics, isLoading } = useSWR(
    'admin-analytics-full',
    async () => {
      const res = await api.get('/api/admin/analytics')
      return res.data?.data?.analytics || {}
    },
    { shouldRetryOnError: false }
  )

  if (isLoading) {
    return (
      <div className="ws-panel" role="status">
        Loading analytics charts...
      </div>
    )
  }

  const trend = analytics?.monthlyTrend || []
  const categories = analytics?.jobsByCategory || []
  const locations = analytics?.jobsByLocation || []
  const verification = analytics?.verificationBreakdown || []

  return (
    <div className="ws-analytics-grid">
      <ChartCard title="User registrations" data={trend} dataKey="registrations" nameKey="month" />
      <ChartCard title="Jobs by category" data={categories} />
      <ChartCard title="Scheduled shifts" data={trend} dataKey="shifts" nameKey="month" />
      <ChartCard title="Jobs by location" data={locations} />
      <ChartCard title="Verification status" data={verification} pie />
    </div>
  )
}
