'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

// The rules for each step (who may do it, and from which status) live in schema.sql, section 9.

export async function acceptOrder(orderId: string): Promise<string | null> {
  const supabase = await createClient()
  const { error } = await supabase.rpc('accept_delivery', { p_order_id: orderId })
  if (error) return error.message

  revalidatePath('/rider/dashboard')
  return null
}

export async function markDelivered(orderId: string): Promise<string | null> {
  const supabase = await createClient()
  const { error } = await supabase.rpc('complete_delivery', { p_order_id: orderId })
  if (error) return error.message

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
  const { error } = await supabase.rpc('advance_order', { p_order_id: orderId, p_status: newStatus })
  if (error) return error.message

  revalidatePath('/vendor/orders')
  return null
}
