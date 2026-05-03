import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import DashboardLayout from '@/components/layout/DashboardLayout'
import { vendorNavItems } from '@/components/layout/navItems'

export default async function VendorLayout({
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
    .select('role, is_approved, is_suspended, full_name')
    .eq('id', user.id)
    .single()

  if (!profile || profile.role !== 'restaurant_owner') redirect('/login')
  if (profile.is_suspended) redirect('/suspended')
  if (!profile.is_approved) redirect('/pending')

  const initials = profile.full_name
    .split(' ')
    .map((w: string) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)

  return (
    <DashboardLayout
      items={vendorNavItems}
      portalLabel="Vendor"
      userName={profile.full_name}
      userInitials={initials}
    >
      {children}
    </DashboardLayout>
  )
}
