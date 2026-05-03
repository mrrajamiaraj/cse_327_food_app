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
      special_instructions, created_at, delivered_at,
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
