import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import CustomerNav from '@/components/layout/CustomerNav'

export default async function CustomerLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const { data: profile } = await supabase
    .from('profiles')
    .select('role, is_suspended, full_name')
    .eq('id', user.id)
    .single()

  if (!profile || profile.role !== 'customer') redirect('/login')
  if (profile.is_suspended) redirect('/suspended')

  const { data: wallet } = await supabase
    .from('wallets')
    .select('balance')
    .eq('user_id', user.id)
    .single()

  return (
    <div className="min-h-screen bg-gray-50">
      <CustomerNav
        userName={profile.full_name}
        walletBalance={wallet?.balance ?? 0}
      />
      <main className="max-w-6xl mx-auto px-4 py-6 pb-24 sm:pb-6">
        {children}
      </main>
    </div>
  )
}
