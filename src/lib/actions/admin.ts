'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { settledStatus, type ReportAction } from '@/lib/reports'

async function requireAdmin() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Not authenticated')
  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
  if (profile?.role !== 'admin') throw new Error('Not admin')
  return supabase
}

export async function approveOwner(ownerId: string) {
  const supabase = await requireAdmin()
  await supabase.from('profiles').update({ is_approved: true }).eq('id', ownerId)
  revalidatePath('/admin/restaurants')
  redirect('/admin/restaurants')
}

export async function rejectOwner(ownerId: string) {
  const supabase = await requireAdmin()
  await supabase.from('profiles').update({ is_approved: false }).eq('id', ownerId)
  revalidatePath('/admin/restaurants')
  redirect('/admin/restaurants')
}

export async function approveRestaurant(restaurantId: string) {
  const supabase = await requireAdmin()
  const { data: restaurant } = await supabase
    .from('restaurants').select('owner_id').eq('id', restaurantId).single()
  if (!restaurant) return 'Restaurant not found'
  await supabase.from('restaurants').update({ is_approved: true }).eq('id', restaurantId)
  await supabase.from('profiles').update({ is_approved: true }).eq('id', restaurant.owner_id)
  revalidatePath('/admin/restaurants')
  redirect('/admin/restaurants')
}

export async function rejectRestaurant(restaurantId: string) {
  const supabase = await requireAdmin()
  await supabase.from('restaurants').update({ is_approved: false }).eq('id', restaurantId)
  revalidatePath('/admin/restaurants')
  redirect('/admin/restaurants')
}

export async function approveRider(riderId: string) {
  const supabase = await requireAdmin()
  await supabase.from('profiles').update({ is_approved: true }).eq('id', riderId)
  revalidatePath('/admin/riders')
  redirect('/admin/riders')
}

export async function suspendUser(userId: string) {
  const supabase = await requireAdmin()
  await supabase.from('profiles').update({ is_suspended: true }).eq('id', userId)
  revalidatePath('/admin/riders')
  revalidatePath('/admin/users')
  revalidatePath('/admin/restaurants')
}

export async function unsuspendUser(userId: string) {
  const supabase = await requireAdmin()
  await supabase.from('profiles').update({ is_suspended: false }).eq('id', userId)
  revalidatePath('/admin/riders')
  revalidatePath('/admin/users')
  revalidatePath('/admin/restaurants')
}

export async function banUser(userId: string) {
  const supabase = await requireAdmin()
  await supabase.from('profiles').update({ is_active: false, is_suspended: true }).eq('id', userId)
  revalidatePath('/admin/riders')
  revalidatePath('/admin/users')
  revalidatePath('/admin/reports')
}

export async function actionReport(
  reportId: string,
  action: ReportAction,
  note?: string
) {
  const supabase = await requireAdmin()

  const { data: report } = await supabase
    .from('reports').select('target_id').eq('id', reportId).single()
  if (!report) return 'Report not found'

  if (action === 'warn') {
    const warning = note?.trim() || 'You have received a warning from the admin.'
    await supabase.from('profiles').update({ admin_warning: warning }).eq('id', report.target_id)
  }

  if (action === 'suspend') {
    await suspendUser(report.target_id)
    await supabase.from('profiles').update({ admin_warning: null }).eq('id', report.target_id)
  }

  if (action === 'ban') {
    await banUser(report.target_id)
    await supabase.from('profiles').update({ admin_warning: null }).eq('id', report.target_id)
  }

  await supabase.from('reports').update({
    status: settledStatus(action),
    admin_note: note ?? null,
    reviewed_at: new Date().toISOString(),
  }).eq('id', reportId)

  revalidatePath('/admin/reports')
  redirect('/admin/reports')
}
