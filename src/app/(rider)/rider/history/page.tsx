import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'

export default async function RiderHistoryPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: orders } = await supabase
    .from('orders')
    .select(`
      id, status, subtotal, delivery_fee, total_amount,
      delivery_address_text, created_at, delivered_at,
      restaurants ( name, address ),
      order_items ( name, quantity )
    `)
    .eq('rider_id', user!.id)
    .in('status', ['delivered', 'cancelled'])
    .order('created_at', { ascending: false })

  const fulfilled  = (orders ?? []).filter(o => o.status === 'delivered')
  const cancelled  = (orders ?? []).filter(o => o.status === 'cancelled')

  const PLATFORM_DELIVERY_CUT = 0.10

  return (
    <div className="space-y-6 max-w-2xl">
      <h1 className="text-2xl font-bold text-gray-900">Order History</h1>

      {/* Summary */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Fulfilled',  value: fulfilled.length,  color: 'text-green-600' },
          { label: 'Cancelled',  value: cancelled.length,  color: 'text-red-500' },
          { label: 'Total Earned', value: `৳${fulfilled.reduce((s, o) => s + o.delivery_fee * (1 - PLATFORM_DELIVERY_CUT), 0).toFixed(0)}`, color: 'text-gray-900' },
        ].map(stat => (
          <div key={stat.label} className="bg-white rounded-xl border border-gray-200 p-4 text-center">
            <p className="text-xs text-gray-500 mb-1">{stat.label}</p>
            <p className={`text-xl font-bold ${stat.color}`}>{stat.value}</p>
          </div>
        ))}
      </div>

      {/* Tabs rendered as two sections */}
      {[
        { label: 'Fulfilled', list: fulfilled, color: 'text-green-600', badge: 'bg-green-100 text-green-700' },
        { label: 'Cancelled', list: cancelled, color: 'text-red-500',   badge: 'bg-red-100 text-red-600' },
      ].map(({ label, list, badge }) => (
        <section key={label}>
          <h2 className="font-semibold text-gray-700 mb-3">{label} ({list.length})</h2>
          {list.length === 0 ? (
            <div className="bg-white rounded-xl border border-gray-100 px-5 py-8 text-center text-sm text-gray-400">
              No {label.toLowerCase()} orders.
            </div>
          ) : (
            <div className="space-y-3">
              {list.map(order => {
                const restaurant = order.restaurants as { name: string; address: string } | null
                const earned = label === 'Fulfilled' ? `+৳${(order.delivery_fee * (1 - PLATFORM_DELIVERY_CUT)).toFixed(0)}` : '—'
                const duration = order.delivered_at && order.created_at
                  ? Math.round((new Date(order.delivered_at).getTime() - new Date(order.created_at).getTime()) / 60000)
                  : null

                return (
                  <div key={order.id} className="bg-white rounded-xl border border-gray-100 shadow-sm p-4">
                    <div className="flex items-start justify-between gap-3 mb-2">
                      <div>
                        <p className="font-semibold text-gray-800 text-sm">{restaurant?.name}</p>
                        <p className="text-xs text-gray-400 mt-0.5">
                          #{order.id.slice(0, 8).toUpperCase()} · {new Date(order.created_at).toLocaleDateString()}
                        </p>
                      </div>
                      <span className={`text-xs px-2.5 py-1 rounded-full font-medium flex-shrink-0 ${badge}`}>
                        {label}
                      </span>
                    </div>

                    <div className="flex items-center gap-4 text-xs text-gray-500 mb-2">
                      <span>📍 {order.delivery_address_text ?? 'N/A'}</span>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                      <div className="flex gap-3 text-xs text-gray-400">
                        {duration !== null && <span>⏱ {duration} min</span>}
                        <span>🛒 {(order.order_items as { name: string; quantity: number }[]).length} items</span>
                      </div>
                      <span className={`font-bold text-sm ${label === 'Fulfilled' ? 'text-green-600' : 'text-gray-400'}`}>
                        {earned}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </section>
      ))}
    </div>
  )
}
