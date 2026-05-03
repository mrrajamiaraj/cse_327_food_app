import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import RestaurantClient from './RestaurantClient'

export default async function RestaurantPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()

  const { data: restaurant } = await supabase
    .from('restaurants')
    .select('id, name, description, cuisine_type, cover_image_url, avg_rating, total_reviews, is_open, address, opening_time, closing_time')
    .eq('id', id)
    .eq('is_approved', true)
    .single()

  if (!restaurant) notFound()

  const { data: menuItems } = await supabase
    .from('menu_items')
    .select('id, name, description, price, category, image_url, is_available')
    .eq('restaurant_id', id)
    .eq('is_available', true)
    .order('category', { ascending: true })
    .order('name', { ascending: true })

  return (
    <RestaurantClient
      restaurant={restaurant}
      menuItems={menuItems ?? []}
    />
  )
}
