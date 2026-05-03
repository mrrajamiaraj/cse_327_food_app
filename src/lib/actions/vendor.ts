'use server'

import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'

export async function upsertRestaurant(
  _prevState: string | null,
  formData: FormData
) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return 'Not authenticated'

  const name = formData.get('name') as string
  const description = formData.get('description') as string
  const address = formData.get('address') as string
  const opening_time = formData.get('opening_time') as string
  const closing_time = formData.get('closing_time') as string
  const cuisine_raw = formData.get('cuisine_type') as string
  const cover_image_url = (formData.get('cover_image_url') as string) || null
  const lat = parseFloat(formData.get('lat') as string) || 23.8103
  const lng = parseFloat(formData.get('lng') as string) || 90.4125

  const cuisine_type = cuisine_raw
    ? cuisine_raw.split(',').map((s) => s.trim()).filter(Boolean)
    : []

  const { data: existing } = await supabase
    .from('restaurants')
    .select('id')
    .eq('owner_id', user.id)
    .single()

  if (existing) {
    const { error } = await supabase
      .from('restaurants')
      .update({
        name,
        description,
        address,
        opening_time,
        closing_time,
        cuisine_type,
        cover_image_url,
        lat,
        lng,
      })
      .eq('id', existing.id)

    if (error) return error.message
  } else {
    const { error } = await supabase.from('restaurants').insert({
      owner_id: user.id,
      name,
      description,
      address,
      opening_time,
      closing_time,
      cuisine_type,
      cover_image_url,
      lat,
      lng,
    })

    if (error) return error.message
  }

  revalidatePath('/vendor/profile')
  revalidatePath('/vendor/dashboard')
  return null
}

export async function toggleRestaurantOpen(restaurantId: string, isOpen: boolean) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return

  await supabase
    .from('restaurants')
    .update({ is_open: isOpen })
    .eq('id', restaurantId)
    .eq('owner_id', user.id)

  revalidatePath('/vendor/dashboard')
}

export async function addMenuItem(
  _prevState: string | null,
  formData: FormData
) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return 'Not authenticated'

  const { data: restaurant } = await supabase
    .from('restaurants')
    .select('id')
    .eq('owner_id', user.id)
    .single()

  if (!restaurant) return 'Restaurant profile not found. Create your profile first.'

  const name = formData.get('name') as string
  const description = formData.get('description') as string
  const price = parseFloat(formData.get('price') as string)
  const category = (formData.get('category') as string) || null
  const image_url = (formData.get('image_url') as string) || null

  if (isNaN(price) || price <= 0) return 'Invalid price'

  const { error } = await supabase.from('menu_items').insert({
    restaurant_id: restaurant.id,
    name,
    description,
    price,
    category,
    image_url,
    is_available: true,
  })

  if (error) return error.message

  revalidatePath('/vendor/menu')
  return null
}

export async function updateMenuItem(
  _prevState: string | null,
  formData: FormData
) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return 'Not authenticated'

  const { data: restaurant } = await supabase
    .from('restaurants')
    .select('id')
    .eq('owner_id', user.id)
    .single()

  if (!restaurant) return 'Restaurant not found'

  const id = formData.get('id') as string
  const name = formData.get('name') as string
  const description = formData.get('description') as string
  const price = parseFloat(formData.get('price') as string)
  const category = (formData.get('category') as string) || null
  const image_url = (formData.get('image_url') as string) || null

  if (isNaN(price) || price <= 0) return 'Invalid price'

  const { error } = await supabase
    .from('menu_items')
    .update({ name, description, price, category, image_url })
    .eq('id', id)
    .eq('restaurant_id', restaurant.id)

  if (error) return error.message

  revalidatePath('/vendor/menu')
  return null
}

export async function deleteMenuItem(itemId: string) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return

  const { data: restaurant } = await supabase
    .from('restaurants')
    .select('id')
    .eq('owner_id', user.id)
    .single()

  if (!restaurant) return

  await supabase
    .from('menu_items')
    .delete()
    .eq('id', itemId)
    .eq('restaurant_id', restaurant.id)

  revalidatePath('/vendor/menu')
}

export async function toggleMenuItemAvailability(
  itemId: string,
  isAvailable: boolean
) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return

  const { data: restaurant } = await supabase
    .from('restaurants')
    .select('id')
    .eq('owner_id', user.id)
    .single()

  if (!restaurant) return

  await supabase
    .from('menu_items')
    .update({ is_available: isAvailable })
    .eq('id', itemId)
    .eq('restaurant_id', restaurant.id)

  revalidatePath('/vendor/menu')
}
