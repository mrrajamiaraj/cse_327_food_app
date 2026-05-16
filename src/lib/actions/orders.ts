'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

interface OrderItemInput {
  menuItemId: string
  name: string
  price: number
  quantity: number
}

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

  const restaurantId        = formData.get('restaurant_id') as string
  const deliveryAddressText = formData.get('delivery_address_text') as string
  const itemsJson           = formData.get('items') as string
  const deliveryLatRaw      = formData.get('delivery_lat') as string
  const deliveryLngRaw      = formData.get('delivery_lng') as string
  const deliveryLat         = deliveryLatRaw ? parseFloat(deliveryLatRaw) : null
  const deliveryLng         = deliveryLngRaw ? parseFloat(deliveryLngRaw) : null
  const specialInstructions = (formData.get('special_instructions') as string)?.trim() || null

  if (!restaurantId) return 'Missing restaurant'
  if (!deliveryAddressText?.trim()) return 'Enter delivery address'
  if (!itemsJson) return 'Cart is empty'

  let items: OrderItemInput[]
  try {
    items = JSON.parse(itemsJson)
  } catch {
    return 'Invalid cart data'
  }

  if (!items.length) return 'Cart is empty'

  const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0)
  if (subtotal < 100) return 'Minimum order is ৳100'

  const DELIVERY_FEE = 40
  const totalAmount = subtotal + DELIVERY_FEE

  // Check wallet balance
  const { data: wallet } = await supabase
    .from('wallets')
    .select('id, balance')
    .eq('user_id', user.id)
    .single()

  if (!wallet) return 'Wallet not found'
  if (wallet.balance < totalAmount) {
    return `Insufficient balance. Need ৳${totalAmount}, have ৳${wallet.balance.toFixed(0)}`
  }

  // Deduct wallet
  const { error: walletErr } = await supabase
    .from('wallets')
    .update({ balance: wallet.balance - totalAmount })
    .eq('id', wallet.id)

  if (walletErr) return walletErr.message

  // Create order
  const { data: order, error: orderErr } = await supabase
    .from('orders')
    .insert({
      customer_id: user.id,
      restaurant_id: restaurantId,
      subtotal,
      delivery_fee: DELIVERY_FEE,
      total_amount: totalAmount,
      delivery_address_text: deliveryAddressText,
      delivery_lat: deliveryLat,
      delivery_lng: deliveryLng,
      special_instructions: specialInstructions,
      status: 'paid',
    })
    .select('id')
    .single()

  if (orderErr || !order) {
    // Rollback wallet deduction
    await supabase
      .from('wallets')
      .update({ balance: wallet.balance })
      .eq('id', wallet.id)
    return orderErr?.message ?? 'Failed to create order'
  }

  // Insert order items
  const { error: itemsErr } = await supabase.from('order_items').insert(
    items.map((i) => ({
      order_id: order.id,
      menu_item_id: i.menuItemId,
      name: i.name,
      price: i.price,
      quantity: i.quantity,
    }))
  )

  if (itemsErr) {
    await supabase.from('orders').delete().eq('id', order.id)
    await supabase.from('wallets').update({ balance: wallet.balance }).eq('id', wallet.id)
    return itemsErr.message
  }

  // Create transaction record
  const { error: txErr } = await supabase.from('transactions').insert({
    order_id: order.id,
    amount: totalAmount,
    payment_method: 'wallet',
    status: 'held',
  })

  if (txErr) {
    await supabase.from('order_items').delete().eq('order_id', order.id)
    await supabase.from('orders').delete().eq('id', order.id)
    await supabase.from('wallets').update({ balance: wallet.balance }).eq('id', wallet.id)
    return txErr.message
  }

  revalidatePath('/orders')
  revalidatePath('/wallet')
  return `ok:${order.id}`
}
