'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import TrackingMap from '@/components/maps/TrackingMap'

type OrderStatus =
  | 'pending_payment' | 'paid' | 'accepted' | 'preparing'
  | 'ready_for_pickup' | 'out_for_delivery' | 'delivered' | 'cancelled'

const TIMELINE: OrderStatus[] = ['paid', 'accepted', 'preparing', 'ready_for_pickup', 'out_for_delivery', 'delivered']

const STATUS_LABEL: Record<OrderStatus, string> = {
  pending_payment: 'Pending Payment',
  paid:            'Order Confirmed',
  accepted:        'Accepted by Restaurant',
  preparing:       'Preparing Your Food',
  ready_for_pickup:'Ready for Pickup',
  out_for_delivery:'Out for Delivery',
  delivered:       'Delivered',
  cancelled:       'Cancelled',
}

const STATUS_EMOJI: Record<OrderStatus, string> = {
  pending_payment: '⏳',
  paid:            '✅',
  accepted:        '👨‍🍳',
  preparing:       '🍳',
  ready_for_pickup:'📦',
  out_for_delivery:'🛵',
  delivered:       '🎉',
  cancelled:       '❌',
}

interface Props {
  orderId: string
  initialStatus: OrderStatus
  initialRiderId: string | null
  deliveryLat: number | null
  deliveryLng: number | null
  restaurantName: string
  deliveryAddressText: string | null
}

export default function TrackingClient({
  orderId,
  initialStatus,
  initialRiderId,
  deliveryLat,
  deliveryLng,
  restaurantName,
  deliveryAddressText,
}: Props) {
  const [status, setStatus] = useState<OrderStatus>(initialStatus)
  const [riderId, setRiderId] = useState<string | null>(initialRiderId)

  useEffect(() => {
    const supabase = createClient()

    const channel = supabase
      .channel(`order:${orderId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'orders',
          filter: `id=eq.${orderId}`,
        },
        (payload) => {
          const row = payload.new as { status: OrderStatus; rider_id: string | null }
          setStatus(row.status)
          if (row.rider_id) setRiderId(row.rider_id)
        }
      )
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [orderId])

  const currentIdx = TIMELINE.indexOf(status)
  const isCancelled = status === 'cancelled'
  const isDelivered = status === 'delivered'

  return (
    <div className="max-w-lg mx-auto space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Track Order</h1>
        <p className="text-sm text-gray-500 mt-0.5">
          {restaurantName} · #{orderId.slice(0, 8).toUpperCase()}
        </p>
      </div>

      {/* Current status banner */}
      <div
        className={`rounded-2xl p-4 flex items-center gap-3 ${
          isDelivered ? 'bg-green-50 border border-green-100' :
          isCancelled ? 'bg-red-50 border border-red-100' :
          'bg-[#D70F64]/5 border border-[#D70F64]/10'
        }`}
      >
        <span className="text-2xl">{STATUS_EMOJI[status]}</span>
        <div>
          <p className={`font-semibold text-sm ${isDelivered ? 'text-green-700' : isCancelled ? 'text-red-700' : 'text-[#D70F64]'}`}>
            {STATUS_LABEL[status]}
          </p>
          {status === 'out_for_delivery' && riderId && (
            <p className="text-xs text-gray-500 mt-0.5">Rider is on the way — watch the map below</p>
          )}
        </div>
        <span className="ml-auto flex h-2 w-2">
          {!isDelivered && !isCancelled && (
            <span className="animate-ping absolute inline-flex h-2 w-2 rounded-full bg-[#D70F64] opacity-75" />
          )}
          <span className={`relative inline-flex rounded-full h-2 w-2 ${isDelivered ? 'bg-green-500' : isCancelled ? 'bg-red-400' : 'bg-[#D70F64]'}`} />
        </span>
      </div>

      {/* Timeline */}
      {!isCancelled && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <ol className="space-y-3">
            {TIMELINE.map((s, i) => {
              const done = i <= currentIdx
              const active = i === currentIdx
              return (
                <li key={s} className="flex items-center gap-3">
                  <span
                    className={`w-6 h-6 rounded-full flex-shrink-0 flex items-center justify-center text-xs font-bold border-2 transition-colors ${
                      done
                        ? 'bg-[#D70F64] border-[#D70F64] text-white'
                        : 'bg-white border-gray-200 text-gray-300'
                    }`}
                  >
                    {done ? '✓' : i + 1}
                  </span>
                  <span className={`text-sm ${active ? 'font-semibold text-gray-900' : done ? 'text-gray-500' : 'text-gray-300'}`}>
                    {STATUS_LABEL[s]}
                  </span>
                  {active && (
                    <span className="ml-auto text-[10px] px-2 py-0.5 rounded-full bg-[#D70F64]/10 text-[#D70F64] font-medium animate-pulse">
                      Now
                    </span>
                  )}
                </li>
              )
            })}
          </ol>
        </div>
      )}

      {/* Map */}
      {deliveryLat && deliveryLng ? (
        <div>
          <TrackingMap
            orderId={orderId}
            deliveryLat={deliveryLat}
            deliveryLng={deliveryLng}
            riderId={riderId}
          />
          {status === 'out_for_delivery' && !riderId && (
            <p className="text-xs text-amber-600 text-center mt-2">Waiting for rider location…</p>
          )}
        </div>
      ) : (
        <div className="w-full h-64 bg-gray-50 rounded-2xl flex items-center justify-center border border-gray-100">
          <p className="text-sm text-gray-400">Map unavailable — no delivery coordinates</p>
        </div>
      )}

      {deliveryAddressText && (
        <p className="text-xs text-gray-400 text-center">📍 {deliveryAddressText}</p>
      )}
    </div>
  )
}
