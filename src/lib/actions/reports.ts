'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import type { Database } from '@/types/database.types'

type ReportReason = Database['public']['Enums']['report_reason']
type ReporterType = Database['public']['Enums']['reporter_type']
type TargetType   = Database['public']['Enums']['target_type']

export async function fileReport(formData: FormData): Promise<string | null> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return 'Not authenticated'

  const order_id     = formData.get('order_id') as string
  const target_id    = formData.get('target_id') as string
  const reporter_type = formData.get('reporter_type') as ReporterType
  const target_type  = formData.get('target_type') as TargetType
  const reason       = formData.get('reason') as ReportReason
  const description  = (formData.get('description') as string).slice(0, 500)

  const { error } = await supabase.from('reports').insert({
    order_id,
    reporter_id: user.id,
    reporter_type,
    target_id,
    target_type,
    reason,
    description: description || null,
    status: 'pending',
  })

  if (error) {
    if (error.code === '23505') return 'You already reported them for this order'
    if (error.code === '42501') return 'You can only report people on your own delivered or cancelled orders'
    return error.message
  }

  revalidatePath('/orders')
  revalidatePath('/vendor/orders')
  return null
}
