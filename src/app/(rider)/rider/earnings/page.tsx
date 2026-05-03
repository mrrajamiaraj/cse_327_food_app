import { createClient } from '@/lib/supabase/server'

export default async function RiderEarningsPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { data: payouts } = await supabase
    .from('payouts')
    .select('id, net_amount, gross_amount, platform_cut, released_at, transaction_id')
    .eq('recipient_id', user!.id)
    .eq('recipient_type', 'rider')
    .order('released_at', { ascending: false })

  const totalEarnings = (payouts ?? []).reduce((s, p) => s + p.net_amount, 0)
  const totalDeliveries = (payouts ?? []).length

  // This week
  const weekAgo = new Date()
  weekAgo.setDate(weekAgo.getDate() - 7)
  const weekEarnings = (payouts ?? [])
    .filter((p) => new Date(p.released_at) >= weekAgo)
    .reduce((s, p) => s + p.net_amount, 0)

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Earnings</h1>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: 'Total Earned', value: `৳${totalEarnings.toFixed(0)}` },
          { label: 'This Week', value: `৳${weekEarnings.toFixed(0)}` },
          { label: 'Deliveries', value: totalDeliveries },
        ].map((stat) => (
          <div key={stat.label} className="bg-white rounded-xl border border-gray-200 p-4 text-center">
            <p className="text-xs text-gray-500 mb-1">{stat.label}</p>
            <p className="text-xl font-bold text-gray-900">{stat.value}</p>
          </div>
        ))}
      </div>

      {/* Payout history */}
      <div className="bg-white rounded-xl border border-gray-200">
        <div className="px-5 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-800">Payout History</h2>
        </div>
        {!payouts || payouts.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-gray-400">
            No payouts yet. Complete deliveries to earn.
          </p>
        ) : (
          <ul className="divide-y divide-gray-100">
            {payouts.map((p) => (
              <li key={p.id} className="px-5 py-3 flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-800">Delivery payout</p>
                  <p className="text-xs text-gray-400 mt-0.5">
                    {new Date(p.released_at).toLocaleDateString()} ·{' '}
                    Gross ৳{p.gross_amount} − cut ৳{p.platform_cut}
                  </p>
                </div>
                <span className="font-bold text-green-600 text-sm">+৳{p.net_amount}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
