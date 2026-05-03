'use server'

import { revalidatePath } from 'next/cache'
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

  const amountRaw = formData.get('amount') as string
  const cardNumber = (formData.get('card_number') as string).replace(/\s/g, '')
  const expiry = formData.get('expiry') as string
  const cvv = formData.get('cvv') as string

  const amount = parseFloat(amountRaw)
  if (isNaN(amount) || amount < 100) return 'Minimum top-up is ৳100'

  // Validate dummy card format
  if (!/^\d{16}$/.test(cardNumber)) return 'Card number must be 16 digits'
  if (!/^\d{2}\/\d{2}$/.test(expiry)) return 'Expiry format: MM/YY'
  if (!/^\d{3,4}$/.test(cvv)) return 'CVV must be 3–4 digits'

  // Validate expiry not in the past
  const [mm, yy] = expiry.split('/')
  const expDate = new Date(2000 + parseInt(yy), parseInt(mm) - 1, 1)
  if (expDate < new Date()) return 'Card is expired'

  const card_last4 = cardNumber.slice(-4)

  const { data: wallet } = await supabase
    .from('wallets')
    .select('id, balance')
    .eq('user_id', user.id)
    .single()

  if (!wallet) return 'Wallet not found'

  const { error: walletErr } = await supabase
    .from('wallets')
    .update({ balance: wallet.balance + amount })
    .eq('id', wallet.id)

  if (walletErr) return walletErr.message

  await supabase.from('wallet_topups').insert({
    user_id: user.id,
    amount,
    card_last4,
  })

  revalidatePath('/wallet')
  return null
}
