'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

export async function acceptOrder(orderId: string): Promise<string | null> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return 'Not authenticated'

  // Verify order is still unassigned + ready_for_pickup
  const { data: order } = await supabase
    .from('orders')
    .select('id, status, rider_id')
    .eq('id', orderId)
    .single()

  if (!order) return 'Order not found'
  if (order.rider_id) return 'Order already taken by another rider'
  if (order.status !== 'ready_for_pickup') return 'Order is not ready for pickup'

  const { error } = await supabase
    .from('orders')
    .update({ rider_id: user.id, status: 'out_for_delivery', accepted_at: new Date().toISOString() })
    .eq('id', orderId)
    .is('rider_id', null) // guard against race condition

  if (error) return error.message

  revalidatePath('/rider/dashboard')
  return null
}

export async function markPickedUp(orderId: string): Promise<string | null> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return 'Not authenticated'

  const { error } = await supabase
    .from('orders')
    .update({ status: 'out_for_delivery' })
    .eq('id', orderId)
    .eq('rider_id', user.id)
    .eq('status', 'accepted')

  if (error) return error.message

  revalidatePath('/rider/dashboard')
  revalidatePath(`/rider/navigate/${orderId}`)
  return null
}

export async function markDelivered(orderId: string): Promise<string | null> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return 'Not authenticated'

  // Fetch order + transaction
  const { data: order } = await supabase
    .from('orders')
    .select('id, status, rider_id, restaurant_id, subtotal, delivery_fee, total_amount')
    .eq('id', orderId)
    .eq('rider_id', user.id)
    .single()

  if (!order) return 'Order not found'
  if (order.status !== 'out_for_delivery') return 'Order is not out for delivery'

  const { data: transaction, error: txFetchErr } = await supabase
    .from('transactions')
    .select('id')
    .eq('order_id', orderId)
    .single()

  if (txFetchErr || !transaction) return 'Transaction not found'

  // Calculate payouts
  const PLATFORM_ORDER_CUT = 0.15
  const PLATFORM_DELIVERY_CUT = 0.10

  const orderCommission = +(order.subtotal * PLATFORM_ORDER_CUT).toFixed(2)
  const deliveryCommission = +(order.delivery_fee * PLATFORM_DELIVERY_CUT).toFixed(2)
  const restaurantNet = +(order.subtotal - orderCommission).toFixed(2)
  const riderNet = +(order.delivery_fee - deliveryCommission).toFixed(2)
  const platformTotal = +(orderCommission + deliveryCommission).toFixed(2)

  const { data: restaurant } = await supabase
    .from('restaurants')
    .select('owner_id')
    .eq('id', order.restaurant_id)
    .single()

  if (!restaurant) return 'Restaurant not found'

  console.log('[DEBUG]', {
    orderId,
    transactionId: transaction?.id,
    restaurantOwnerId: restaurant?.owner_id,
    riderId: user.id,
    subtotal: order.subtotal,
    deliveryFee: order.delivery_fee,
  })

  // 1. Mark order delivered
  const { error: orderErr } = await supabase
    .from('orders')
    .update({ status: 'delivered', delivered_at: new Date().toISOString() })
    .eq('id', orderId)
    .eq('rider_id', user.id)

  if (orderErr) return orderErr.message

  // 2. Restaurant payout
  const { error: restErr } = await supabase.from('payouts').insert({
    transaction_id: transaction.id,
    recipient_id: restaurant.owner_id,
    recipient_type: 'restaurant',
    gross_amount: order.subtotal,
    platform_cut: orderCommission,
    net_amount: restaurantNet,
  })

  if (restErr) {
    console.error('[PAYOUT ERROR]', restErr)
    await supabase.from('orders').update({ status: 'out_for_delivery', delivered_at: null }).eq('id', orderId)
    return restErr.message
  }

  // 3. Rider payout
  const { error: riderErr } = await supabase.from('payouts').insert({
    transaction_id: transaction.id,
    recipient_id: user.id,
    recipient_type: 'rider',
    gross_amount: order.delivery_fee,
    platform_cut: deliveryCommission,
    net_amount: riderNet,
  })

  if (riderErr) {
    console.error('[RIDER PAYOUT ERROR]', riderErr)
    await supabase.from('orders').update({ status: 'out_for_delivery', delivered_at: null }).eq('id', orderId)
    return riderErr.message
  }

  // 4. Platform earnings
  const { error: platformErr } = await supabase.from('platform_earnings').insert({
    transaction_id: transaction.id,
    order_commission: orderCommission,
    delivery_commission: deliveryCommission,
    total: platformTotal,
  })

  if (platformErr) {
    console.error('[PLATFORM ERROR]', platformErr)
    await supabase.from('orders').update({ status: 'out_for_delivery', delivered_at: null }).eq('id', orderId)
    return platformErr.message
  }

  // 5. Release transaction
  const { error: txErr } = await supabase
    .from('transactions')
    .update({ status: 'released', released_at: new Date().toISOString() })
    .eq('id', transaction.id)

  if (txErr) return txErr.message

  revalidatePath('/rider/dashboard')
  revalidatePath('/rider/earnings')
  revalidatePath(`/rider/navigate/${orderId}`)
  return null
}

export async function updateVendorOrderStatus(
  orderId: string,
  newStatus: 'accepted' | 'preparing' | 'ready_for_pickup'
): Promise<string | null> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return 'Not authenticated'

  // Verify ownership via restaurant
  const { data: restaurant } = await supabase
    .from('restaurants')
    .select('id')
    .eq('owner_id', user.id)
    .single()

  if (!restaurant) return 'Restaurant not found'

  const { error } = await supabase
    .from('orders')
    .update({ status: newStatus })
    .eq('id', orderId)
    .eq('restaurant_id', restaurant.id)

  if (error) return error.message

  revalidatePath('/vendor/orders')
  return null
}
