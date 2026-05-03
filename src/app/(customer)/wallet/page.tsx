import { createClient } from '@/lib/supabase/server'
import TopUpForm from './TopUpForm'

export default async function WalletPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { data: wallet } = await supabase
    .from('wallets')
    .select('balance')
    .eq('user_id', user!.id)
    .single()

  const { data: topups } = await supabase
    .from('wallet_topups')
    .select('id, amount, card_last4, created_at')
    .eq('user_id', user!.id)
    .order('created_at', { ascending: false })
    .limit(10)

  const balance = wallet?.balance ?? 0

  return (
    <div className="max-w-lg mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Wallet</h1>

      {/* Balance card */}
      <div
        className="rounded-2xl text-white p-6 mb-6 shadow-lg"
        style={{ background: 'linear-gradient(135deg, #D70F64 0%, #ff4d94 100%)' }}
      >
        <p className="text-white/70 text-sm mb-1">Available Balance</p>
        <p className="text-4xl font-bold">৳{balance.toFixed(2)}</p>
        <p className="text-white/60 text-xs mt-3">foodpanda wallet · Dhaka, BD</p>
      </div>

      {/* Top up form */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 mb-6">
        <h2 className="font-semibold text-gray-800 mb-4">Top Up</h2>
        <TopUpForm />
      </div>

      {/* Top-up history */}
      {topups && topups.length > 0 && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm">
          <div className="px-5 py-3 border-b border-gray-100">
            <h2 className="font-semibold text-gray-800">Recent Top-ups</h2>
          </div>
          <ul className="divide-y divide-gray-100">
            {topups.map((t) => (
              <li key={t.id} className="px-5 py-3 flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-800">
                    •••• {t.card_last4}
                  </p>
                  <p className="text-xs text-gray-400">
                    {new Date(t.created_at).toLocaleDateString()}
                  </p>
                </div>
                <span className="font-semibold text-green-600 text-sm">+৳{t.amount}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
