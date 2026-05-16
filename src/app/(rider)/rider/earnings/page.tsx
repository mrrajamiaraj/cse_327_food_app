import { createClient } from '@/lib/supabase/server'
import EarningsClient from './EarningsClient'

export default async function RiderEarningsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: payouts } = await supabase
    .from('payouts')
    .select('id, net_amount, gross_amount, platform_cut, released_at')
    .eq('recipient_id', user!.id)
    .eq('recipient_type', 'rider')
    .order('released_at', { ascending: false })

  const { data: cashouts } = await supabase
    .from('cashouts')
    .select('amount')
    .eq('recipient_id', user!.id)
    .eq('status', 'completed')

  const totalEarned = (payouts ?? []).reduce((s, p) => s + p.net_amount, 0)
  const totalCashedOut = (cashouts ?? []).reduce((s, c) => s + Number(c.amount), 0)
  const availableBalance = Math.max(0, totalEarned - totalCashedOut)

  return <EarningsClient payouts={payouts ?? []} availableBalance={availableBalance} />
}
