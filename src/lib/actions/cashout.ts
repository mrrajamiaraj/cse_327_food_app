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
  const recipientType = formData.get('recipient_type') as string

  if (!amount || amount < 100) return 'Minimum cashout is ৳100'
  if (cardNumber.length < 12) return 'Invalid card number'
  if (!cardHolder) return 'Card holder name required'
  if (!expiry) return 'Expiry date required'

  // Compute available balance
  const { data: payoutsData } = await supabase
    .from('payouts')
    .select('net_amount')
    .eq('recipient_id', user.id)
    .eq('recipient_type', recipientType === 'restaurant_owner' ? 'restaurant' : 'rider')

  const { data: cashoutsData } = await supabase
    .from('cashouts')
    .select('amount')
    .eq('recipient_id', user.id)
    .eq('status', 'completed')

  const totalEarned = (payoutsData ?? []).reduce((s, p) => s + p.net_amount, 0)
  const totalCashedOut = (cashoutsData ?? []).reduce((s, c) => s + Number(c.amount), 0)
  const available = totalEarned - totalCashedOut

  if (amount > available) return `Insufficient balance. Available: ৳${available.toFixed(0)}`

  const { error } = await supabase.from('cashouts').insert({
    recipient_id: user.id,
    recipient_type: recipientType,
    amount,
    card_last4: cardNumber.slice(-4),
    card_holder: cardHolder,
    status: 'completed',
  })

  if (error) return 'Cashout failed. Please try again.'

  revalidatePath('/vendor/dashboard')
  revalidatePath('/rider/earnings')
  return null
}
