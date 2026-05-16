import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import RiderProfileForm from './RiderProfileForm'

export default async function RiderProfilePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('full_name, phone, avatar_url')
    .eq('id', user.id)
    .single()

  if (!profile) redirect('/login')

  // Total deliveries + rating
  const { count: deliveries } = await supabase
    .from('orders')
    .select('*', { count: 'exact', head: true })
    .eq('rider_id', user.id)
    .eq('status', 'delivered')

  const { data: earningRow } = await supabase
    .from('payouts')
    .select('net_amount')
    .eq('recipient_id', user.id)
    .eq('recipient_type', 'rider')

  const totalEarned = (earningRow ?? []).reduce((s, p) => s + p.net_amount, 0)

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">My Profile</h1>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4">
        {[
          { label: 'Deliveries', value: deliveries ?? 0 },
          { label: 'Total Earned', value: `৳${totalEarned.toFixed(0)}` },
        ].map(stat => (
          <div key={stat.label} className="bg-white rounded-xl border border-gray-200 p-4 text-center">
            <p className="text-xs text-gray-500 mb-1">{stat.label}</p>
            <p className="text-xl font-bold text-gray-900">{stat.value}</p>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 p-6">
        <RiderProfileForm
          fullName={profile.full_name}
          phone={profile.phone}
          email={user.email ?? ''}
          avatarUrl={profile.avatar_url}
        />
      </div>
    </div>
  )
}
