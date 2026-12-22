'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

export async function placeOrder(
  _prevState: string | null,
  formData: FormData
): Promise<string | null> {
  // Return value convention:
  //   null          = no result yet (initial state)
  //   "ok:<id>"     = success — client reads id and redirects
  //   any other str = error message
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return 'Not authenticated'

  const restaurantId = formData.get('restaurant_id') as string
  const address      = (formData.get('delivery_address_text') as string)?.trim()
  const itemsJson    = formData.get('items') as string
  const lat          = parseFloat(formData.get('delivery_lat') as string)
  const lng          = parseFloat(formData.get('delivery_lng') as string)

  if (!restaurantId) return 'Missing restaurant'
  if (!address) return 'Enter delivery address'

  // Only ids and quantities leave this function. place_order() reads names and prices from the
  // menu, checks the balance and saves everything in one transaction.
  let items: { menu_item_id: string; quantity: number }[]
  try {
    const cart: { menuItemId: string; quantity: number }[] = JSON.parse(itemsJson)
    items = cart.map((i) => ({ menu_item_id: i.menuItemId, quantity: i.quantity }))
  } catch {
    return 'Invalid cart data'
  }

  const { data: orderId, error } = await supabase.rpc('place_order', {
    p_restaurant_id: restaurantId,
    p_items: items,
    p_address: address,
    p_lat: Number.isFinite(lat) ? lat : undefined,
    p_lng: Number.isFinite(lng) ? lng : undefined,
    p_instructions: (formData.get('special_instructions') as string) || undefined,
  })
  if (error) return error.message

  revalidatePath('/orders')
  revalidatePath('/wallet')
  return `ok:${orderId}`
}
