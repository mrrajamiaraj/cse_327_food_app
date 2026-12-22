'use server'

import { createClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

export async function requestCashout(formData: FormData): Promise<string | null> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return 'Unauthorized'

  const amount = parseFloat(formData.get('amount') as string)
  const cardNumber = (formData.get('card_number') as string).replace(/\s/g, '')
  const cardHolder = (formData.get('card_holder') as string).trim()
  const expiry = (formData.get('expiry') as string).trim()

  if (!Number.isFinite(amount) || amount < 100) return 'Minimum cashout is ৳100'
  if (cardNumber.length < 12) return 'Invalid card number'
  if (!cardHolder) return 'Card holder name required'
  if (!expiry) return 'Expiry date required'

  // The database works out who is asking and how much they have left.
  const { error } = await supabase.rpc('request_cashout', {
    p_amount: amount,
    p_card_last4: cardNumber.slice(-4),
    p_card_holder: cardHolder,
  })
  if (error) return error.message

  revalidatePath('/vendor/dashboard')
  revalidatePath('/rider/earnings')
  return null
}
