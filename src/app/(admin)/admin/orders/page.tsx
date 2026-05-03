import { createClient } from '@/lib/supabase/server'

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

const VALID_STATUSES = [
  'pending_payment', 'paid', 'accepted', 'preparing',
  'ready_for_pickup', 'out_for_delivery', 'delivered', 'cancelled',
] as const
type OrderStatus = typeof VALID_STATUSES[number]

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>
}) {
  const { status } = await searchParams
  const supabase = await createClient()

  const validStatus = VALID_STATUSES.includes(status as OrderStatus)
    ? (status as OrderStatus)
    : undefined

  let query = supabase
    .from('orders')
    .select('id, status, total_amount, created_at, customer_id, restaurant_id, rider_id')
    .order('created_at', { ascending: false })
    .limit(100)

  if (validStatus) query = query.eq('status', validStatus)

  const { data: orders } = await query

  // Fetch names separately to avoid ambiguous FK joins
  const customerIds = (orders ?? []).map(o => o.customer_id).filter((x): x is string => !!x)
  const riderIds = (orders ?? []).map(o => o.rider_id).filter((x): x is string => !!x)
  const restaurantIds = (orders ?? []).map(o => o.restaurant_id).filter((x): x is string => !!x)

  const [{ data: profiles }, { data: restaurants }] = await Promise.all([
    supabase.from('profiles').select('id, full_name').in('id', [...new Set([...customerIds, ...riderIds])]),
    supabase.from('restaurants').select('id, name').in('id', [...new Set(restaurantIds)]),
  ])

  const profileMap: Record<string, string> = {}
  for (const p of profiles ?? []) profileMap[p.id] = p.full_name
  const restaurantMap: Record<string, string> = {}
  for (const r of restaurants ?? []) restaurantMap[r.id] = r.name

  const filterStatuses = [
    'paid', 'accepted', 'preparing', 'ready_for_pickup',
    'out_for_delivery', 'delivered', 'cancelled',
  ]

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-gray-900">Orders</h1>

      {/* Status filter */}
      <div className="flex flex-wrap gap-2">
        <a
          href="/admin/orders"
          className={`text-xs px-3 py-1.5 rounded-lg border transition ${!validStatus ? 'bg-[#D70F64] text-white border-[#D70F64]' : 'bg-white text-gray-600 border-gray-200 hover:border-[#D70F64]'}`}
        >
          All
        </a>
        {filterStatuses.map((s) => (
          <a
            key={s}
            href={`/admin/orders?status=${s}`}
            className={`text-xs px-3 py-1.5 rounded-lg border transition ${validStatus === s ? 'bg-[#D70F64] text-white border-[#D70F64]' : 'bg-white text-gray-600 border-gray-200 hover:border-[#D70F64]'}`}
          >
            {s.replace(/_/g, ' ')}
          </a>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100 text-left text-xs text-gray-500 uppercase tracking-wide">
              <th className="px-4 py-3">Order ID</th>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Restaurant</th>
              <th className="px-4 py-3">Rider</th>
              <th className="px-4 py-3">Total</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {(orders ?? []).map((o) => (
              <tr key={o.id} className="hover:bg-gray-50 transition-colors">
                <td className="px-4 py-3 text-gray-400 font-mono text-xs">{o.id.slice(0, 8).toUpperCase()}</td>
                <td className="px-4 py-3 text-gray-700">{profileMap[o.customer_id] ?? '—'}</td>
                <td className="px-4 py-3 text-gray-700">{restaurantMap[o.restaurant_id] ?? '—'}</td>
                <td className="px-4 py-3 text-gray-500">{o.rider_id ? (profileMap[o.rider_id] ?? '—') : '—'}</td>
                <td className="px-4 py-3 font-medium text-gray-800">৳{Number(o.total_amount).toFixed(0)}</td>
                <td className="px-4 py-3">
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLOR[o.status] ?? 'bg-gray-100 text-gray-600'}`}>
                    {o.status.replace(/_/g, ' ')}
                  </span>
                </td>
                <td className="px-4 py-3 text-gray-400">{new Date(o.created_at).toLocaleDateString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {(orders ?? []).length === 0 && (
          <p className="text-sm text-gray-400 text-center py-8">No orders found</p>
        )}
      </div>
    </div>
  )
}
