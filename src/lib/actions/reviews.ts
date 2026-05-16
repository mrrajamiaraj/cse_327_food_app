'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

export async function submitReview(
  _prevState: string | null,
  formData: FormData
): Promise<string | null> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return 'Not authenticated'

  const orderId      = formData.get('order_id') as string
  const restaurantId = formData.get('restaurant_id') as string
  const ratingRaw    = formData.get('rating') as string
  const comment      = (formData.get('comment') as string)?.trim() || null

  const rating = parseInt(ratingRaw, 10)
  if (!orderId || !restaurantId) return 'Missing order or restaurant'
  if (!rating || rating < 1 || rating > 5) return 'Select a rating between 1 and 5'

  // Verify order belongs to this customer and is delivered
  const { data: order } = await supabase
    .from('orders')
    .select('id, status')
    .eq('id', orderId)
    .eq('customer_id', user.id)
    .eq('status', 'delivered')
    .single()

  if (!order) return 'Order not found or not yet delivered'

  const { error } = await supabase.from('reviews').insert({
    order_id:      orderId,
    customer_id:   user.id,
    restaurant_id: restaurantId,
    rating,
    comment,
  })

  if (error) {
    if (error.code === '23505') return 'already_reviewed'
    return error.message
  }

  revalidatePath('/orders')
  return 'ok'
}
