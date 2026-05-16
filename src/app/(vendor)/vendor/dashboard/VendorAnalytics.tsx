'use client'

import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, LineChart, Line, CartesianGrid, Legend,
} from 'recharts'

const PINK = '#D70F64'
const COLORS = ['#D70F64', '#f472b6', '#fb923c', '#facc15', '#4ade80', '#60a5fa', '#a78bfa', '#f87171']

interface Order {
  id: string
  status: string
  total_amount: number
  subtotal: number
  created_at: string
}

interface OrderItem {
  name: string
  quantity: number
  price: number
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const STATUS_LABEL: Record<string, string> = {
  delivered: 'Delivered',
  cancelled: 'Cancelled',
  pending_payment: 'Pending',
  paid: 'Paid',
  accepted: 'Accepted',
  preparing: 'Preparing',
  ready_for_pickup: 'Ready',
  out_for_delivery: 'Out for delivery',
}

export default function VendorAnalytics({ orders, orderItems }: { orders: Order[]; orderItems: OrderItem[] }) {
  if (!orders.length) return null

  // --- Peak hours (0-23) ---
  const hourMap = new Array(24).fill(0)
  orders.forEach(o => hourMap[new Date(o.created_at).getHours()]++)
  const peakHourData = hourMap.map((count, h) => ({
    hour: `${h}:00`,
    orders: count,
  })).filter((_, h) => h >= 6 && h <= 23) // show 6am–midnight

  // --- Peak days ---
  const dayMap = new Array(7).fill(0)
  orders.forEach(o => dayMap[new Date(o.created_at).getDay()]++)
  const peakDayData = DAYS.map((day, i) => ({ day, orders: dayMap[i] }))

  // --- Order status breakdown ---
  const statusMap: Record<string, number> = {}
  orders.forEach(o => { statusMap[o.status] = (statusMap[o.status] ?? 0) + 1 })
  const statusData = Object.entries(statusMap).map(([status, value]) => ({
    name: STATUS_LABEL[status] ?? status,
    value,
  }))

  // --- Revenue trend (last 30 days) ---
  const now = new Date()
  const revenueMap: Record<string, number> = {}
  for (let i = 29; i >= 0; i--) {
    const d = new Date(now)
    d.setDate(d.getDate() - i)
    revenueMap[d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })] = 0
  }
  orders
    .filter(o => o.status === 'delivered')
    .forEach(o => {
      const key = new Date(o.created_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })
      if (key in revenueMap) revenueMap[key] = (revenueMap[key] ?? 0) + o.total_amount
    })
  const revenueData = Object.entries(revenueMap).map(([date, revenue]) => ({ date, revenue }))

  // --- Top menu items ---
  const itemMap: Record<string, number> = {}
  orderItems.forEach(item => {
    itemMap[item.name] = (itemMap[item.name] ?? 0) + item.quantity
  })
  const topItems = Object.entries(itemMap)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([name, qty]) => ({ name, qty }))

  return (
    <div className="space-y-6">
      <h2 className="text-lg font-bold text-gray-900">Analytics</h2>

      {/* Revenue trend + Status breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Revenue trend — takes 2/3 */}
        <div className="lg:col-span-2 bg-white rounded-xl border border-gray-200 p-5">
          <p className="text-sm font-semibold text-gray-700 mb-4">Revenue — Last 30 Days (৳)</p>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={revenueData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" />
              <XAxis dataKey="date" tick={{ fontSize: 10 }} interval={4} />
              <YAxis tick={{ fontSize: 10 }} width={45} tickFormatter={v => `৳${v}`} />
              <Tooltip formatter={(v: number) => [`৳${v}`, 'Revenue']} />
              <Line type="monotone" dataKey="revenue" stroke={PINK} strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Order status donut — takes 1/3 */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <p className="text-sm font-semibold text-gray-700 mb-4">Order Status</p>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={statusData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={2}>
                {statusData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Pie>
              <Tooltip />
              <Legend iconSize={10} iconType="circle" wrapperStyle={{ fontSize: 11 }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Peak hours + Peak days */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <p className="text-sm font-semibold text-gray-700 mb-4">Peak Hours</p>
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
          <p className="text-sm font-semibold text-gray-700 mb-4">Peak Days</p>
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

      {/* Top menu items */}
      {topItems.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <p className="text-sm font-semibold text-gray-700 mb-4">Top Menu Items (by qty sold)</p>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={topItems} layout="vertical">
              <XAxis type="number" tick={{ fontSize: 10 }} allowDecimals={false} />
              <YAxis dataKey="name" type="category" tick={{ fontSize: 11 }} width={130} />
              <Tooltip />
              <Bar dataKey="qty" fill="#4ade80" radius={[0, 4, 4, 0]} label={{ position: 'right', fontSize: 11 }} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  )
}
