import { createClient } from '@/lib/supabase/server'
import AdminAnalytics from './AdminAnalytics'

export default async function AdminDashboardPage() {
  const supabase = await createClient()

  const [
    { count: totalRestaurants },
    { count: totalRiders },
    { count: totalCustomers },
    { count: totalOrders },
    { data: earnings },
    { data: recentReports },
    { data: recentOrders },
  ] = await Promise.all([
    supabase.from('restaurants').select('*', { count: 'exact', head: true }),
    supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'rider'),
    supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'customer'),
    supabase.from('orders').select('*', { count: 'exact', head: true }),
    supabase.from('platform_earnings').select('total'),
    supabase.from('reports')
      .select('id, reason, status, created_at, reporter_id, target_id')
      .eq('status', 'pending')
      .order('created_at', { ascending: false })
      .limit(5),
    supabase.from('orders')
      .select('id, status, total_amount, created_at, customer_id, restaurant_id')
      .order('created_at', { ascending: false })
      .limit(5),
  ])

  // Analytics data
  const [{ data: allOrders }, { data: allProfiles }, { data: platformEarningsRows }] = await Promise.all([
    supabase.from('orders').select('id, status, total_amount, created_at'),
    supabase.from('profiles').select('id, role, created_at'),
    supabase.from('platform_earnings').select('total, created_at'),
  ])

  // Fetch names separately to avoid ambiguous FK joins
  const reporterIds = [...new Set([...(recentReports ?? []).map(r => r.reporter_id), ...(recentReports ?? []).map(r => r.target_id)])]
  const orderRestaurantIds = (recentOrders ?? []).map(o => o.restaurant_id)
  const orderCustomerIds = (recentOrders ?? []).map(o => o.customer_id)

  const [{ data: profileNames }, { data: restaurantNames }] = await Promise.all([
    supabase.from('profiles').select('id, full_name').in('id', [...reporterIds, ...orderCustomerIds].filter(Boolean)),
    supabase.from('restaurants').select('id, name').in('id', orderRestaurantIds.filter(Boolean)),
  ])

  const nameMap: Record<string, string> = {}
  for (const p of profileNames ?? []) nameMap[p.id] = p.full_name
  const restaurantMap: Record<string, string> = {}
  for (const r of restaurantNames ?? []) restaurantMap[r.id] = r.name

  const totalEarnings = (earnings ?? []).reduce((s, r) => s + Number(r.total), 0)

  const STATUS_COLOR: Record<string, string> = {
    pending_payment: 'bg-gray-100 text-gray-600',
    paid:            'bg-blue-100 text-blue-700',
    accepted:        'bg-indigo-100 text-indigo-700',
    preparing:       'bg-yellow-100 text-yellow-700',
    ready_for_pickup:'bg-orange-100 text-orange-700',
    out_for_delivery:'bg-purple-100 text-purple-700',
    delivered:       'bg-green-100 text-green-700',
    cancelled:       'bg-red-100 text-red-600',
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Admin Dashboard</h1>

      {/* Stat cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: 'Restaurants', value: totalRestaurants ?? 0, icon: '🏪' },
          { label: 'Riders', value: totalRiders ?? 0, icon: '🛵' },
          { label: 'Customers', value: totalCustomers ?? 0, icon: '👥' },
          { label: 'Orders', value: totalOrders ?? 0, icon: '📦' },
          { label: 'Platform Earnings', value: `৳${totalEarnings.toFixed(0)}`, icon: '💰' },
        ].map((s) => (
          <div key={s.label} className="bg-white rounded-xl border border-gray-200 p-4">
            <p className="text-2xl mb-1">{s.icon}</p>
            <p className="text-2xl font-bold text-gray-900">{s.value}</p>
            <p className="text-xs text-gray-500 mt-0.5">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Analytics charts */}
      <AdminAnalytics
        orders={allOrders ?? []}
        profiles={allProfiles ?? []}
        platformEarnings={platformEarningsRows ?? []}
      />

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Recent pending reports */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-800">Pending Reports</h2>
            <a href="/admin/reports" className="text-xs text-[#D70F64] hover:underline">View all →</a>
          </div>
          {(recentReports ?? []).length === 0 ? (
            <p className="text-sm text-gray-400">No pending reports</p>
          ) : (
            <ul className="space-y-3">
              {(recentReports ?? []).map((r) => (
                <li key={r.id} className="flex items-start justify-between gap-2 text-sm">
                  <div>
                    <p className="font-medium text-gray-700 capitalize">{String(r.reason).replace(/_/g, ' ')}</p>
                    <p className="text-xs text-gray-400">
                      by {nameMap[r.reporter_id] ?? '—'} → {nameMap[r.target_id] ?? '—'}
                    </p>
                  </div>
                  <span className="text-xs text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full whitespace-nowrap">pending</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Recent orders */}
        <div className="bg-white rounded-xl border border-gray-200 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-800">Recent Orders</h2>
            <a href="/admin/orders" className="text-xs text-[#D70F64] hover:underline">View all →</a>
          </div>
          {(recentOrders ?? []).length === 0 ? (
            <p className="text-sm text-gray-400">No orders yet</p>
          ) : (
            <ul className="space-y-3">
              {(recentOrders ?? []).map((o) => (
                <li key={o.id} className="flex items-center justify-between gap-2 text-sm">
                  <div>
                    <p className="font-medium text-gray-700">{restaurantMap[o.restaurant_id] ?? '—'}</p>
                    <p className="text-xs text-gray-400">
                      {nameMap[o.customer_id] ?? '—'} · ৳{Number(o.total_amount).toFixed(0)}
                    </p>
                  </div>
                  <span className={`text-xs px-2 py-0.5 rounded-full whitespace-nowrap font-medium ${STATUS_COLOR[o.status] ?? 'bg-gray-100 text-gray-600'}`}>
                    {o.status.replace(/_/g, ' ')}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}
