import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import TrackingClient from './TrackingClient'
import type { Database } from '@/types/database.types'

type OrderStatus = Database['public']['Enums']['order_status']

export default async function TrackOrderPage({
  params,
}: {
  params: Promise<{ orderId: string }>
}) {
  const { orderId } = await params
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: order } = await supabase
    .from('orders')
    .select('id, status, rider_id, delivery_lat, delivery_lng, delivery_address_text, restaurants(name)')
    .eq('id', orderId)
    .eq('customer_id', user!.id)
    .single()

  if (!order) notFound()

  const restaurant = order.restaurants as { name: string } | null

  return (
    <TrackingClient
      orderId={orderId}
      initialStatus={order.status as OrderStatus}
      initialRiderId={order.rider_id}
      deliveryLat={order.delivery_lat}
      deliveryLng={order.delivery_lng}
      restaurantName={restaurant?.name ?? 'Restaurant'}
      deliveryAddressText={order.delivery_address_text}
    />
  )
}
