'use server'

import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import type { Database } from '@/types/database.types'

type UserRole = Database['public']['Enums']['user_role']

const ROLE_HOME: Record<UserRole, string> = {
  customer: '/home',
  restaurant_owner: '/vendor/dashboard',
  rider: '/rider/dashboard',
  admin: '/admin/dashboard',
}

export async function signIn(_prevState: string | null, formData: FormData) {
  const email = formData.get('email') as string
  const password = formData.get('password') as string

  const supabase = await createClient()
  const { error } = await supabase.auth.signInWithPassword({ email, password })

  if (error) return error.message

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return 'Authentication failed'

  const { data: profile } = await supabase
    .from('profiles')
    .select('role, is_approved, is_suspended')
    .eq('id', user.id)
    .single()

  if (!profile) return 'Profile not found'

  if (profile.is_suspended) redirect('/suspended')

  if (!profile.is_approved && (profile.role === 'restaurant_owner' || profile.role === 'rider')) {
    redirect('/pending')
  }

  redirect(ROLE_HOME[profile.role])
}

export async function signUp(_prevState: string | null, formData: FormData) {
  const email = formData.get('email') as string
  const password = formData.get('password') as string
  const full_name = formData.get('full_name') as string
  const phone = formData.get('phone') as string
  const role = formData.get('role') as UserRole

  if (!['customer', 'restaurant_owner', 'rider'].includes(role)) {
    return 'Invalid role selected'
  }

  const supabase = await createClient()
  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { role, full_name, phone },
    },
  })

  if (error) return error.message

  if (role === 'customer') {
    redirect('/home')
  } else {
    redirect('/pending')
  }
}

export async function signOut() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect('/login')
}
