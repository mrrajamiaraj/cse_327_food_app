import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { updateVendorOrderStatus } from '@/lib/actions/rider'
import ReportModal from '@/components/shared/ReportModal'
import type { Database } from '@/types/database.types'

type OrderStatus = Database['public']['Enums']['order_status']

const STATUS_STYLES: Record<OrderStatus, string> = {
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

const ACTIVE_STATUSES: OrderStatus[] = ['paid', 'accepted', 'preparing', 'ready_for_pickup']

const VENDOR_NEXT: Partial<Record<OrderStatus, { label: string; next: 'accepted' | 'preparing' | 'ready_for_pickup' }>> = {
  paid:     { label: 'Accept Order',  next: 'accepted' },
  accepted: { label: 'Start Cooking', next: 'preparing' },
  preparing:{ label: 'Mark Ready',    next: 'ready_for_pickup' },
}

export default async function VendorOrdersPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: restaurant } = await supabase
    .from('restaurants')
    .select('id, name')
    .eq('owner_id', user!.id)
    .single()

  if (!restaurant) redirect('/vendor/profile')

  const { data: orders } = await supabase
    .from('orders')
    .select(`
      id, status, subtotal, total_amount, delivery_fee,
      created_at, accepted_at, special_instructions, delivery_address_text,
      customer_id, rider_id,
      order_items ( id, name, price, quantity )
    `)
    .eq('restaurant_id', restaurant.id)
    .order('created_at', { ascending: false })

  // Fetch customer + rider names separately
  const customerIds = [...new Set((orders ?? []).map(o => o.customer_id).filter((x): x is string => !!x))]
  const riderIds    = [...new Set((orders ?? []).map(o => o.rider_id).filter((x): x is string => !!x))]
  const { data: profiles } = await supabase
    .from('public_profiles').select('id, full_name').in('id', [...customerIds, ...riderIds])
  const profileMap: Record<string, string> = {}
  for (const p of profiles ?? []) profileMap[p.id] = p.full_name

  // One report per target per order
  const { data: myReports } = await supabase
    .from('reports').select('order_id, target_id').eq('reporter_id', user!.id)
  const reportedSet = new Set((myReports ?? []).map(r => `${r.order_id}:${r.target_id}`))

  const active = (orders ?? []).filter((o) => ACTIVE_STATUSES.includes(o.status as OrderStatus))
  const past   = (orders ?? []).filter((o) => !ACTIVE_STATUSES.includes(o.status as OrderStatus))

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Orders</h1>
        <p className="text-sm text-gray-500">{restaurant.name}</p>
      </div>

      {/* Active */}
      <section>
        <h2 className="font-semibold text-gray-700 mb-3">Active ({active.length})</h2>
        {active.length === 0 ? (
          <div className="bg-white rounded-xl border border-gray-200 px-5 py-10 text-center text-sm text-gray-400">
            No active orders right now.
          </div>
        ) : (
          <div className="grid gap-4">
            {active.map((order) => (
              <OrderCard
                key={order.id}
                order={order}
                profileMap={profileMap}
                reportedSet={reportedSet}
              />
            ))}
          </div>
        )}
      </section>

      {/* History */}
      <section>
        <h2 className="font-semibold text-gray-700 mb-3">History ({past.length})</h2>
        {past.length === 0 ? (
          <div className="bg-white rounded-xl border border-gray-200 px-5 py-10 text-center text-sm text-gray-400">
            No past orders.
          </div>
        ) : (
          <div className="grid gap-3">
            {past.map((order) => (
              <OrderCard
                key={order.id}
                order={order}
                profileMap={profileMap}
                reportedSet={reportedSet}
                compact
              />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

function OrderCard({
  order,
  profileMap,
  reportedSet,
  compact = false,
}: {
  order: {
    id: string
    status: string
    subtotal: number
    total_amount: number
    delivery_fee: number
    created_at: string
    accepted_at: string | null
    special_instructions: string | null
    delivery_address_text: string | null
    customer_id: string
    rider_id: string | null
    order_items: { id: string; name: string; price: number; quantity: number }[]
  }
  profileMap: Record<string, string>
  reportedSet: Set<string>
  compact?: boolean
}) {
  const status = order.status as OrderStatus
  const statusStyle = STATUS_STYLES[status] ?? 'bg-gray-100 text-gray-600'
  const statusLabel = STATUS_LABEL[status] ?? status
  const nextAction = VENDOR_NEXT[status]
  const canReport = status === 'delivered' || status === 'cancelled'

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5">
      <div className="flex items-start justify-between gap-4 mb-3">
        <div>
          <p className="font-semibold text-gray-800">#{order.id.slice(0, 8).toUpperCase()}</p>
          <p className="text-xs text-gray-400 mt-0.5">{new Date(order.created_at).toLocaleString()}</p>
          {order.customer_id && (
            <p className="text-xs text-gray-500 mt-0.5">Customer: {profileMap[order.customer_id] ?? '—'}</p>
          )}
        </div>
        <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${statusStyle}`}>
          {statusLabel}
        </span>
      </div>

      {!compact && (
        <>
          <ul className="mb-3 space-y-1">
            {order.order_items.map((item) => (
              <li key={item.id} className="flex justify-between text-sm text-gray-700">
                <span>{item.quantity}× {item.name}</span>
                <span className="text-gray-500">৳{item.price * item.quantity}</span>
              </li>
            ))}
          </ul>
          {order.delivery_address_text && (
            <p className="text-xs text-gray-400 mb-2">📍 {order.delivery_address_text}</p>
          )}
          {order.special_instructions && (
            <p className="text-xs text-gray-400 mb-2">📝 {order.special_instructions}</p>
          )}
        </>
      )}

      <div className="flex items-center justify-between pt-2 border-t border-gray-100">
        <span className="text-xs text-gray-400">
          Subtotal ৳{order.subtotal} + delivery ৳{order.delivery_fee}
        </span>
        <span className="font-bold text-gray-900">৳{order.total_amount}</span>
      </div>

      {/* Vendor action button */}
      {nextAction && !compact && (
        <form
          className="mt-3"
          action={async (fd: FormData) => {
            'use server'
            const err = await updateVendorOrderStatus(
              fd.get('order_id') as string,
              fd.get('next_status') as 'accepted' | 'preparing' | 'ready_for_pickup'
            )
            if (err) console.error('[updateVendorOrderStatus]', err)
          }}
        >
          <input type="hidden" name="order_id" value={order.id} />
          <input type="hidden" name="next_status" value={nextAction.next} />
          <button
            type="submit"
            className="w-full py-2 rounded-lg text-white text-sm font-semibold hover:opacity-90 transition"
            style={{ backgroundColor: '#D70F64' }}
          >
            {nextAction.label}
          </button>
        </form>
      )}

      {/* Report buttons — one per target per order */}
      {canReport && (
        <div className="mt-3 flex flex-wrap gap-2 pt-3 border-t border-gray-100">
          {order.rider_id && !reportedSet.has(`${order.id}:${order.rider_id}`) && (
            <ReportModal
              orderId={order.id}
              targetId={order.rider_id}
              targetName={profileMap[order.rider_id] ?? 'Rider'}
              reporterType="restaurant"
              targetType="rider"
            >
              <span className="text-xs px-3 py-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition cursor-pointer">
                Report Rider
              </span>
            </ReportModal>
          )}
          {order.customer_id && !reportedSet.has(`${order.id}:${order.customer_id}`) && (
            <ReportModal
              orderId={order.id}
              targetId={order.customer_id}
              targetName={profileMap[order.customer_id] ?? 'Customer'}
              reporterType="restaurant"
              targetType="customer"
            >
              <span className="text-xs px-3 py-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100 transition cursor-pointer">
                Report Customer
              </span>
            </ReportModal>
          )}
        </div>
      )}
    </div>
  )
}
