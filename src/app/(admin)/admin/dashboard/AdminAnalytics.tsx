'use client'

import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, CartesianGrid, Legend,
  AreaChart, Area,
} from 'recharts'

const PINK = '#D70F64'
const COLORS = ['#D70F64', '#4ade80', '#f87171', '#60a5fa', '#fb923c', '#facc15', '#a78bfa', '#f472b6']

interface Order { id: string; status: string; total_amount: number; created_at: string }
interface Profile { id: string; role: string; created_at: string }
interface PlatformEarning { total: number; created_at: string }

const STATUS_LABEL: Record<string, string> = {
  delivered: 'Delivered', cancelled: 'Cancelled', pending_payment: 'Pending',
  paid: 'Paid', accepted: 'Accepted', preparing: 'Preparing',
  ready_for_pickup: 'Ready', out_for_delivery: 'On the way',
}
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export default function AdminAnalytics({ orders, profiles, platformEarnings }: {
  orders: Order[]
  profiles: Profile[]
  platformEarnings: PlatformEarning[]
}) {
  // --- Revenue + orders last 30 days ---
  const now = new Date()
  const last30: Record<string, { revenue: number; orders: number }> = {}
  for (let i = 29; i >= 0; i--) {
    const d = new Date(now); d.setDate(d.getDate() - i)
    last30[d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })] = { revenue: 0, orders: 0 }
  }
  orders.filter(o => o.status === 'delivered').forEach(o => {
    const key = new Date(o.created_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })
    if (key in last30) { last30[key].revenue += o.total_amount; last30[key].orders++ }
  })
  const trendData = Object.entries(last30).map(([date, v]) => ({ date, ...v }))

  // --- Order status breakdown ---
  const statusMap: Record<string, number> = {}
  orders.forEach(o => { statusMap[o.status] = (statusMap[o.status] ?? 0) + 1 })
  const statusData = Object.entries(statusMap).map(([s, v]) => ({ name: STATUS_LABEL[s] ?? s, value: v }))

  // --- User growth last 30 days ---
  const userGrowth: Record<string, number> = {}
  for (let i = 29; i >= 0; i--) {
    const d = new Date(now); d.setDate(d.getDate() - i)
    userGrowth[d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })] = 0
  }
  profiles.forEach(p => {
    const key = new Date(p.created_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })
    if (key in userGrowth) userGrowth[key]++
  })
  const userGrowthData = Object.entries(userGrowth).map(([date, newUsers]) => ({ date, newUsers }))

  // --- User role breakdown ---
  const roleMap: Record<string, number> = {}
  profiles.forEach(p => { roleMap[p.role] = (roleMap[p.role] ?? 0) + 1 })
  const roleData = Object.entries(roleMap).map(([role, value]) => ({
    name: role === 'restaurant_owner' ? 'Vendor' : role.charAt(0).toUpperCase() + role.slice(1),
    value,
  }))

  // --- Peak order hours ---
  const hourMap = new Array(24).fill(0)
  orders.forEach(o => hourMap[new Date(o.created_at).getHours()]++)
  const peakHourData = hourMap
    .map((count, h) => ({ hour: `${h}:00`, orders: count }))
    .filter((_, h) => h >= 6)

  // --- Peak days ---
  const dayMap = new Array(7).fill(0)
  orders.forEach(o => dayMap[new Date(o.created_at).getDay()]++)
  const peakDayData = DAYS.map((day, i) => ({ day, orders: dayMap[i] }))

  // --- Platform earnings trend ---
  const earningsMap: Record<string, number> = {}
  for (let i = 29; i >= 0; i--) {
    const d = new Date(now); d.setDate(d.getDate() - i)
    earningsMap[d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })] = 0
  }
  platformEarnings.forEach(e => {
    const key = new Date(e.created_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })
    if (key in earningsMap) earningsMap[key] += Number(e.total)
  })
  const earningsTrend = Object.entries(earningsMap).map(([date, earnings]) => ({ date, earnings }))

  if (!orders.length && !profiles.length) return null

  return (
    <div className="space-y-4">
      <h2 className="text-lg font-bold text-gray-900">Platform Analytics</h2>

      {/* Row 1: Revenue trend + Platform earnings */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <p className="text-sm font-semibold text-gray-700 mb-4">GMV — Last 30 Days (৳)</p>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={trendData}>
              <defs>
                <linearGradient id="revenueGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={PINK} stopOpacity={0.15} />
                  <stop offset="95%" stopColor={PINK} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
              <XAxis dataKey="date" tick={{ fontSize: 10 }} interval={4} />
              <YAxis tick={{ fontSize: 10 }} width={50} tickFormatter={v => `৳${v}`} />
              <Tooltip formatter={(v: number) => [`৳${v}`, 'Revenue']} />
              <Area type="monotone" dataKey="revenue" stroke={PINK} strokeWidth={2} fill="url(#revenueGrad)" dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <p className="text-sm font-semibold text-gray-700 mb-4">Platform Earnings — Last 30 Days (৳)</p>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={earningsTrend}>
              <defs>
                <linearGradient id="earningsGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#4ade80" stopOpacity={0.2} />
                  <stop offset="95%" stopColor="#4ade80" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
              <XAxis dataKey="date" tick={{ fontSize: 10 }} interval={4} />
              <YAxis tick={{ fontSize: 10 }} width={50} tickFormatter={v => `৳${v}`} />
              <Tooltip formatter={(v: number) => [`৳${v}`, 'Earnings']} />
              <Area type="monotone" dataKey="earnings" stroke="#4ade80" strokeWidth={2} fill="url(#earningsGrad)" dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Row 2: Order status + User roles */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <p className="text-sm font-semibold text-gray-700 mb-2">Order Status Breakdown</p>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={statusData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={45} outerRadius={75} paddingAngle={2}>
                {statusData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Pie>
              <Tooltip />
              <Legend iconSize={10} iconType="circle" wrapperStyle={{ fontSize: 11 }} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <p className="text-sm font-semibold text-gray-700 mb-2">User Roles</p>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={roleData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={45} outerRadius={75} paddingAngle={2}>
                {roleData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Pie>
              <Tooltip />
              <Legend iconSize={10} iconType="circle" wrapperStyle={{ fontSize: 11 }} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <p className="text-sm font-semibold text-gray-700 mb-4">New Users — Last 30 Days</p>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={userGrowthData}>
              <XAxis dataKey="date" tick={{ fontSize: 9 }} interval={4} />
              <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="newUsers" name="New Users" fill="#60a5fa" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Row 3: Peak hours + Peak days */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <p className="text-sm font-semibold text-gray-700 mb-4">Platform Peak Hours</p>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={peakHourData}>
              <XAxis dataKey="hour" tick={{ fontSize: 10 }} interval={2} />
              <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="orders" fill={PINK} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <p className="text-sm font-semibold text-gray-700 mb-4">Platform Peak Days</p>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={peakDayData}>
              <XAxis dataKey="day" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 10 }} allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="orders" fill="#fb923c" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  )
}
