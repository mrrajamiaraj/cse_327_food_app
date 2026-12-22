import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import ClearCartOnSuccess from './ClearCartOnSuccess'
import ReportModal from '@/components/shared/ReportModal'
import ReviewModal from '@/components/shared/ReviewModal'
import type { Database } from '@/types/database.types'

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

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ new?: string }>
}) {
  const { new: newOrderId } = await searchParams
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: orders } = await supabase
    .from('orders')
    .select(`
      id, status, subtotal, delivery_fee, total_amount, created_at,
      restaurant_id, rider_id,
      restaurants ( id, name, owner_id ),
      order_items ( name, price, quantity )
    `)
    .eq('customer_id', user!.id)
    .order('created_at', { ascending: false })

  // Fetch rider names separately
  const riderIds = [...new Set((orders ?? []).map(o => o.rider_id).filter((x): x is string => !!x))]
  const { data: riderProfiles } = riderIds.length
    ? await supabase.from('public_profiles').select('id, full_name').in('id', riderIds)
    : { data: [] }
  const riderMap: Record<string, string> = {}
  for (const p of riderProfiles ?? []) riderMap[p.id] = p.full_name

  // One report per order per target — track reported order+target combos
  const { data: myReports } = await supabase
    .from('reports')
    .select('order_id, target_id')
    .eq('reporter_id', user!.id)
  const reportedSet = new Set((myReports ?? []).map(r => `${r.order_id}:${r.target_id}`))

  // Track which delivered orders already have a review
  const { data: myReviews } = await supabase
    .from('reviews')
    .select('order_id')
    .eq('customer_id', user!.id)
  const reviewedOrderIds = new Set((myReviews ?? []).map(r => r.order_id))

  return (
    <div>
      {newOrderId && <ClearCartOnSuccess />}
      <h1 className="text-2xl font-bold text-gray-900 mb-6">My Orders</h1>

      {newOrderId && (
        <div className="mb-6 rounded-xl bg-green-50 border border-green-200 px-4 py-3 text-sm text-green-800">
          ✅ Order placed! We&apos;ve sent it to the restaurant.
        </div>
      )}

      {!orders || orders.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <p className="text-4xl mb-3">📋</p>
          <p className="text-sm mb-4">No orders yet.</p>
          <Link
            href="/home"
            className="px-6 py-2.5 rounded-lg text-white font-semibold text-sm hover:opacity-90 transition"
            style={{ backgroundColor: '#D70F64' }}
          >
            Order Now
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const status = order.status as OrderStatus
            const restaurant = order.restaurants as { id: string; name: string; owner_id: string } | null
            const canReport = status === 'delivered' || status === 'cancelled'
            const canReview = status === 'delivered' && !!restaurant && !reviewedOrderIds.has(order.id)

            return (
              <div
                key={order.id}
                className={`bg-white rounded-2xl border shadow-sm p-4 ${
                  order.id === newOrderId ? 'border-green-300' : 'border-gray-100'
                }`}
              >
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div>
                    <p className="font-semibold text-gray-800">
                      {restaurant?.name ?? 'Restaurant'}
                    </p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      #{order.id.slice(0, 8).toUpperCase()} ·{' '}
                      {new Date(order.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <span className={`text-xs px-2.5 py-1 rounded-full font-medium flex-shrink-0 ${STATUS_STYLE[status]}`}>
                    {STATUS_LABEL[status]}
                  </span>
                </div>

                <ul className="text-sm text-gray-600 space-y-0.5 mb-3">
                  {(order.order_items as { name: string; price: number; quantity: number }[]).map(
                    (item, i) => (
                      <li key={i} className="flex justify-between">
                        <span>{item.quantity}× {item.name}</span>
                        <span className="text-gray-400">৳{item.price * item.quantity}</span>
                      </li>
                    )
                  )}
                </ul>

                <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                  <span className="text-xs text-gray-400">
                    Subtotal ৳{order.subtotal} + delivery ৳{order.delivery_fee}
                  </span>
                  <span className="font-bold text-gray-900">৳{order.total_amount}</span>
                </div>

                {['paid', 'accepted', 'preparing', 'ready_for_pickup', 'out_for_delivery'].includes(status) && (
                  <Link
                    href={`/track/${order.id}`}
                    className="mt-3 block w-full text-center py-2 rounded-lg text-sm font-semibold text-white hover:opacity-90 transition"
                    style={{ backgroundColor: '#D70F64' }}
                  >
                    Track Order →
                  </Link>
                )}

                {/* Review button — delivered orders not yet reviewed */}
                {canReview && (
                  <div className="mt-3 pt-3 border-t border-gray-100">
                    <ReviewModal
                      orderId={order.id}
                      restaurantId={restaurant!.id}
                      restaurantName={restaurant!.name}
                    >
                      <span className="flex items-center justify-center gap-1.5 w-full py-2 rounded-xl text-sm font-semibold border-2 transition hover:bg-yellow-50 cursor-pointer"
                        style={{ borderColor: '#F59E0B', color: '#B45309' }}>
                        ⭐ Leave a Review
                      </span>
                    </ReviewModal>
                  </div>
                )}

                {/* Already reviewed badge */}
                {status === 'delivered' && !!restaurant && reviewedOrderIds.has(order.id) && (
                  <div className="mt-3 pt-3 border-t border-gray-100">
                    <p className="text-xs text-gray-400 text-center">✅ You reviewed this order</p>
                  </div>
                )}

                {/* Report buttons — one per target per order */}
                {canReport && (
                  <div className="mt-3 flex flex-wrap gap-2 pt-3 border-t border-gray-100">
                    {restaurant && !reportedSet.has(`${order.id}:${restaurant.owner_id}`) && (
                      <ReportModal
                        orderId={order.id}
                        targetId={restaurant.owner_id}
                        targetName={restaurant.name}
                        reporterType="customer"
                        targetType="restaurant"
                      >
                        <span className="text-xs px-3 py-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition cursor-pointer">
                          Report Restaurant
                        </span>
                      </ReportModal>
                    )}
                    {order.rider_id && !reportedSet.has(`${order.id}:${order.rider_id}`) && (
                      <ReportModal
                        orderId={order.id}
                        targetId={order.rider_id}
                        targetName={riderMap[order.rider_id] ?? 'Rider'}
                        reporterType="customer"
                        targetType="rider"
                      >
                        <span className="text-xs px-3 py-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition cursor-pointer">
                          Report Rider
                        </span>
                      </ReportModal>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
