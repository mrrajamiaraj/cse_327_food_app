'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

export async function updateProfile(formData: FormData): Promise<string | null> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return 'Not authenticated'

  const full_name = (formData.get('full_name') as string).trim()
  const phone     = (formData.get('phone') as string).trim() || null
  const file      = formData.get('avatar') as File | null

  if (!full_name) return 'Name is required'

  let avatar_url: string | undefined

  if (file && file.size > 0) {
    if (file.size > 2 * 1024 * 1024) return 'Avatar must be under 2MB'
    const ext  = file.name.split('.').pop()
    const path = `avatars/${user.id}.${ext}`
    const { error: upErr } = await supabase.storage
      .from('avatars')
      .upload(path, file, { upsert: true, contentType: file.type })
    if (upErr) return upErr.message
    const { data: { publicUrl } } = supabase.storage.from('avatars').getPublicUrl(path)
    avatar_url = publicUrl
  }

  const { error } = await supabase.from('profiles').update({
    full_name,
    phone,
    ...(avatar_url ? { avatar_url } : {}),
  }).eq('id', user.id)
  if (error) return error.message

  revalidatePath('/profile')
  revalidatePath('/home')
  return null
}
