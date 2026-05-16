import { notFound, redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { markPickedUp, markDelivered } from '@/lib/actions/rider'
import NavigateClient from './NavigateClient'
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

export default async function RiderNavigatePage({
  params,
}: {
  params: Promise<{ orderId: string }>
}) {
  const { orderId } = await params
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { data: order } = await supabase
    .from('orders')
    .select(`
      id, status, subtotal, delivery_fee, total_amount,
      delivery_address_text, delivery_lat, delivery_lng,
      special_instructions, created_at, accepted_at, delivered_at,
      restaurants ( name, address, lat, lng ),
      order_items ( name, quantity, price )
    `)
    .eq('id', orderId)
    .eq('rider_id', user!.id)
    .single()

  if (!order) notFound()

  // Delivered orders → redirect to dashboard
  if (order.status === 'delivered' || order.status === 'cancelled') {
    redirect('/rider/dashboard')
  }

  const restaurant = order.restaurants as {
    name: string
    address: string
    lat: number
    lng: number
  } | null

  const status = order.status as OrderStatus
  const canMarkPickedUp = status === 'accepted'
  const canMarkDelivered = status === 'out_for_delivery'

  const PLATFORM_DELIVERY_CUT = 0.10
  const riderEarn = +(order.delivery_fee * (1 - PLATFORM_DELIVERY_CUT)).toFixed(2)

  const origin = restaurant?.lat && restaurant?.lng
    ? { lat: restaurant.lat, lng: restaurant.lng }
    : null
  const destination = (order as { delivery_lat?: number | null; delivery_lng?: number | null }).delivery_lat &&
    (order as { delivery_lat?: number | null; delivery_lng?: number | null }).delivery_lng
    ? {
        lat: (order as { delivery_lat: number }).delivery_lat,
        lng: (order as { delivery_lng: number }).delivery_lng,
      }
    : null

  return (
    <div className="max-w-lg mx-auto space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Navigate</h1>
        <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${STATUS_STYLE[status]}`}>
          {status.replace(/_/g, ' ')}
        </span>
      </div>

      <NavigateClient userId={user!.id} origin={origin} destination={destination} />

      {/* Addresses */}
      <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-4">
        <div className="flex gap-3">
          <div className="w-8 h-8 rounded-full bg-orange-100 flex items-center justify-center flex-shrink-0 text-sm">🏪</div>
          <div>
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Pickup from</p>
            <p className="font-semibold text-gray-800">{restaurant?.name}</p>
            <p className="text-sm text-gray-500">{restaurant?.address}</p>
          </div>
        </div>

        <div className="border-l-2 border-dashed border-gray-200 ml-4 h-4" />

        <div className="flex gap-3">
          <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center flex-shrink-0 text-sm">📦</div>
          <div>
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Deliver to</p>
            <p className="font-semibold text-gray-800">{order.delivery_address_text ?? 'Address not set'}</p>
          </div>
        </div>
      </div>

      {/* Order items */}
      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <h2 className="font-semibold text-gray-700 mb-3">Order Items</h2>
        <ul className="space-y-1.5">
          {(order.order_items as { name: string; quantity: number; price: number }[]).map(
            (item, i) => (
              <li key={i} className="flex justify-between text-sm text-gray-700">
                <span>{item.quantity}× {item.name}</span>
                <span className="text-gray-400">৳{item.price * item.quantity}</span>
              </li>
            )
          )}
        </ul>
        {order.special_instructions && (
          <p className="mt-3 text-xs text-gray-500 bg-gray-50 rounded-lg px-3 py-2">
            📝 {order.special_instructions}
          </p>
        )}
        <div className="mt-3 pt-3 border-t border-gray-100 flex items-center justify-between">
          <span className="text-xs text-gray-400">Your earnings</span>
          <span className="font-bold text-green-600">৳{riderEarn}</span>
        </div>
      </div>

      {/* Order status timeline */}
      <div className="bg-white rounded-xl border border-gray-200 p-5">
        <h2 className="font-semibold text-gray-700 mb-4">Order Timeline</h2>
        <OrderTimeline
          status={status}
          createdAt={order.created_at}
          acceptedAt={(order as { accepted_at?: string | null }).accepted_at ?? null}
          deliveredAt={order.delivered_at ?? null}
        />
      </div>

      {/* Action buttons */}
      <div className="space-y-3">
        {canMarkPickedUp && (
          <form
            action={async (fd: FormData) => {
              'use server'
              const err = await markPickedUp(fd.get('order_id') as string)
              if (err) console.error('[markPickedUp]', err)
            }}
          >
            <input type="hidden" name="order_id" value={orderId} />
            <button
              type="submit"
              className="w-full py-3 rounded-xl text-white font-semibold hover:opacity-90 transition"
              style={{ backgroundColor: '#D70F64' }}
            >
              ✅ Picked Up — Start Delivery
            </button>
          </form>
        )}

        {canMarkDelivered && (
          <form
            action={async (fd: FormData) => {
              'use server'
              const err = await markDelivered(fd.get('order_id') as string)
              if (err) console.error('[markDelivered]', err)
            }}
          >
            <input type="hidden" name="order_id" value={orderId} />
            <button
              type="submit"
              className="w-full py-3 rounded-xl text-white font-semibold hover:opacity-90 transition"
              style={{ backgroundColor: '#16a34a' }}
            >
              🎉 Mark as Delivered
            </button>
          </form>
        )}
      </div>
    </div>
  )
}

function OrderTimeline({
  status,
  createdAt,
  acceptedAt,
  deliveredAt,
}: {
  status: OrderStatus
  createdAt: string
  acceptedAt: string | null
  deliveredAt: string | null
}) {
  const ORDER_STEPS: { key: OrderStatus; label: string; icon: string }[] = [
    { key: 'paid',             label: 'Order Accepted',   icon: '✅' },
    { key: 'accepted',         label: 'Order Prepared',   icon: '🍳' },
    { key: 'ready_for_pickup', label: 'Ready for Pickup', icon: '📦' },
    { key: 'out_for_delivery', label: 'On the Way',       icon: '🛵' },
    { key: 'delivered',        label: 'Delivered',        icon: '🎉' },
  ]

  const STATUS_ORDER: OrderStatus[] = [
    'pending_payment', 'paid', 'accepted', 'preparing',
    'ready_for_pickup', 'out_for_delivery', 'delivered',
  ]
  const currentIdx = STATUS_ORDER.indexOf(status)

  function getTimestamp(stepKey: OrderStatus): string | null {
    if (stepKey === 'paid') return createdAt
    if (stepKey === 'out_for_delivery') return acceptedAt
    if (stepKey === 'delivered') return deliveredAt
    return null
  }

  return (
    <div className="space-y-0">
      {ORDER_STEPS.map((step, i) => {
        const stepIdx = STATUS_ORDER.indexOf(step.key)
        const done    = stepIdx <= currentIdx
        const active  = stepIdx === currentIdx
        const ts      = getTimestamp(step.key)
        const isLast  = i === ORDER_STEPS.length - 1

        return (
          <div key={step.key} className="flex gap-3">
            {/* Dot + line */}
            <div className="flex flex-col items-center">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm flex-shrink-0 border-2 transition-colors ${
                done
                  ? 'border-[#D70F64] bg-[#D70F64] text-white'
                  : 'border-gray-200 bg-white text-gray-300'
              } ${active ? 'ring-4 ring-[#D70F64]/20' : ''}`}>
                {done ? step.icon : <span className="w-2 h-2 rounded-full bg-gray-300 block" />}
              </div>
              {!isLast && (
                <div className={`w-0.5 flex-1 my-1 min-h-[20px] ${done ? 'bg-[#D70F64]' : 'bg-gray-200'}`} />
              )}
            </div>

            {/* Label */}
            <div className={`pb-4 ${isLast ? '' : ''}`}>
              <p className={`text-sm font-semibold leading-8 ${done ? 'text-gray-900' : 'text-gray-400'}`}>
                {step.label}
              </p>
              {ts && done && (
                <p className="text-xs text-gray-400 -mt-1 mb-1">
                  {new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </p>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}
