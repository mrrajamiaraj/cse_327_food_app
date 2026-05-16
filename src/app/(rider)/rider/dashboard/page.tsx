import { createClient } from '@/lib/supabase/server'
import { acceptOrder } from '@/lib/actions/rider'
import Link from 'next/link'
import type { Database } from '@/types/database.types'
import AdminWarningBanner from '@/components/shared/AdminWarningBanner'

type OrderStatus = Database['public']['Enums']['order_status']

const STATUS_STYLE: Record<OrderStatus, string> = {
  pending_payment: 'bg-gray-100 text-gray-600',
  paid:            'bg-blue-100 text-blue-700',
  accepted:        'bg-indigo-100 text-indigo-700',
  preparing:       'bg-yellow-100 text-yellow-700',
  ready_for_pickup:'bg-orange-100 text-orange-700',
  out_for_delivery:'bg-purple-100 text-purple-700',
  delivered:       'bg-green-100 text-green-700',
  cancelled:       'bg-red-100 text-red-600',
}

const STATUS_LABEL: Record<OrderStatus, string> = {
  pending_payment: 'Pending Payment',
  paid:            'Paid',
  accepted:        'Accepted',
  preparing:       'Preparing',
  ready_for_pickup:'Ready for Pickup',
  out_for_delivery:'Out for Delivery',
  delivered:       'Delivered',
  cancelled:       'Cancelled',
}

export default async function RiderDashboardPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { data: profile } = await supabase
    .from('profiles')
    .select('admin_warning')
    .eq('id', user!.id)
    .single()

  // Active order assigned to this rider
  const { data: activeOrder } = await supabase
    .from('orders')
    .select(`
      id, status, subtotal, delivery_fee, total_amount,
      delivery_address_text, created_at,
      restaurants ( name, address ),
      order_items ( name, quantity, price )
    `)
    .eq('rider_id', user!.id)
    .in('status', ['accepted', 'out_for_delivery'])
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  // Available orders: ready_for_pickup, no rider yet
  const { data: availableOrders } = await supabase
    .from('orders')
    .select(`
      id, status, subtotal, delivery_fee, total_amount,
      delivery_address_text, created_at,
      restaurants ( name, address )
    `)
    .eq('status', 'ready_for_pickup')
    .is('rider_id', null)
    .order('created_at', { ascending: true })

  // Today earnings
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const { data: todayPayouts } = await supabase
    .from('payouts')
    .select('net_amount')
    .eq('recipient_id', user!.id)
    .eq('recipient_type', 'rider')
    .gte('released_at', today.toISOString())

  const todayEarnings = (todayPayouts ?? []).reduce((s, p) => s + p.net_amount, 0)

  return (
    <div className="space-y-6">
      {profile?.admin_warning && (
        <AdminWarningBanner message={profile.admin_warning} />
      )}

      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Rider Dashboard</h1>
        <div className="text-sm font-semibold px-3 py-1.5 rounded-lg bg-green-50 text-green-700">
          Today: ৳{todayEarnings.toFixed(0)}
        </div>
      </div>

      {/* TODO: Replace with RiderNavigateMap once Google Maps API key configured — show nearby orders as pins */}
      <div className="w-full h-40 bg-gradient-to-r from-indigo-50 to-purple-50 rounded-2xl flex items-center justify-center border border-indigo-100">
        <div className="text-center">
          <p className="text-2xl mb-1">🗺️</p>
          <p className="text-sm text-gray-500">Live map coming soon</p>
          <p className="text-xs text-gray-400">Google Maps — Phase maps</p>
        </div>
      </div>

      {/* Active order */}
      <section>
        <h2 className="font-semibold text-gray-700 mb-3">Active Delivery</h2>
        {activeOrder ? (
          <ActiveOrderCard order={activeOrder} />
        ) : (
          <div className="bg-white rounded-xl border border-gray-200 px-5 py-8 text-center text-sm text-gray-400">
            No active delivery. Accept an order below.
          </div>
        )}
      </section>

      {/* Available orders */}
      <section>
        <h2 className="font-semibold text-gray-700 mb-3">
          Available Orders ({(availableOrders ?? []).length})
        </h2>
        {!availableOrders || availableOrders.length === 0 ? (
          <div className="bg-white rounded-xl border border-gray-200 px-5 py-8 text-center text-sm text-gray-400">
            No orders ready for pickup right now.
          </div>
        ) : (
          <div className="grid gap-4">
            {availableOrders.map((order) => (
              <div key={order.id} className="bg-white rounded-xl border border-gray-200 p-5">
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div>
                    <p className="font-semibold text-gray-800">
                      {(order.restaurants as { name: string; address: string } | null)?.name}
                    </p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      📍 {(order.restaurants as { name: string; address: string } | null)?.address}
                    </p>
                  </div>
                  <span className={`text-xs px-2.5 py-1 rounded-full font-medium flex-shrink-0 ${STATUS_STYLE.ready_for_pickup}`}>
                    {STATUS_LABEL.ready_for_pickup}
                  </span>
                </div>

                <div className="flex items-center justify-between mb-4">
                  <div className="text-sm text-gray-500">
                    <p>📦 Deliver to: {order.delivery_address_text ?? 'N/A'}</p>
                    <p className="mt-0.5">🛵 Earn: <strong className="text-green-600">৳{(order.delivery_fee * 0.9).toFixed(0)}</strong></p>
                  </div>
                  <span className="font-bold text-gray-900">৳{order.total_amount}</span>
                </div>

                {/* Accept button — disabled if already has active order */}
                <form
                  action={async () => {
                    'use server'
                    await acceptOrder(order.id)
                  }}
                >
                  <button
                    type="submit"
                    disabled={!!activeOrder}
                    className="w-full py-2 rounded-lg text-white font-semibold text-sm disabled:opacity-40 hover:opacity-90 transition"
                    style={{ backgroundColor: '#D70F64' }}
                  >
                    {activeOrder ? 'Complete active delivery first' : 'Accept Order'}
                  </button>
                </form>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

function ActiveOrderCard({ order }: {
  order: {
    id: string
    status: string
    subtotal: number
    delivery_fee: number
    total_amount: number
    delivery_address_text: string | null
    created_at: string
    restaurants: unknown
    order_items: { name: string; quantity: number; price: number }[]
  }
}) {
  const restaurant = order.restaurants as { name: string; address: string } | null
  const status = order.status as OrderStatus

  return (
    <div className="bg-white rounded-xl border-2 p-5" style={{ borderColor: '#D70F64' }}>
      <div className="flex items-start justify-between gap-3 mb-3">
        <div>
          <p className="font-semibold text-gray-800">{restaurant?.name}</p>
          <p className="text-xs text-gray-400 mt-0.5">📍 Pickup: {restaurant?.address}</p>
          <p className="text-xs text-gray-400 mt-0.5">📦 Deliver to: {order.delivery_address_text ?? 'N/A'}</p>
        </div>
        <span className={`text-xs px-2.5 py-1 rounded-full font-medium flex-shrink-0 ${STATUS_STYLE[status] ?? ''}`}>
          {STATUS_LABEL[status] ?? status}
        </span>
      </div>

      <ul className="text-xs text-gray-600 space-y-0.5 mb-4">
        {order.order_items.map((item, i) => (
          <li key={i}>{item.quantity}× {item.name}</li>
        ))}
      </ul>

      <div className="flex gap-2">
        <Link
          href={`/rider/navigate/${order.id}`}
          className="flex-1 py-2 rounded-lg text-center text-white font-semibold text-sm hover:opacity-90 transition"
          style={{ backgroundColor: '#D70F64' }}
        >
          Navigate →
        </Link>
      </div>
    </div>
  )
}
