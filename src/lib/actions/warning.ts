'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

export async function dismissWarning() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return
  await supabase.from('profiles').update({ admin_warning: null }).eq('id', user.id)
  revalidatePath('/vendor/dashboard')
  revalidatePath('/rider/dashboard')
}
