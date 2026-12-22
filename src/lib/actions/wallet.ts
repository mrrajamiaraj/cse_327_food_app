'use server'

import { revalidatePath } from 'next/cache'
import { isCardExpired } from '@/lib/card'
import { createClient } from '@/lib/supabase/server'

export async function topUpWallet(
  _prevState: string | null,
  formData: FormData
): Promise<string | null> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return 'Not authenticated'

  const amount = parseFloat(formData.get('amount') as string)
  const cardNumber = (formData.get('card_number') as string).replace(/\s/g, '')
  const expiry = formData.get('expiry') as string
  const cvv = formData.get('cvv') as string

  if (!Number.isFinite(amount) || amount < 100) return 'Minimum top-up is ৳100'

  // Validate dummy card format
  if (!/^\d{16}$/.test(cardNumber)) return 'Card number must be 16 digits'
  if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(expiry)) return 'Expiry format: MM/YY'
  if (!/^\d{3,4}$/.test(cvv)) return 'CVV must be 3–4 digits'
  if (isCardExpired(expiry)) return 'Card is expired'

  const { error } = await supabase.rpc('top_up_wallet', {
    p_amount: amount,
    p_card_last4: cardNumber.slice(-4),
  })
  if (error) return error.message

  revalidatePath('/wallet')
  return null
}
