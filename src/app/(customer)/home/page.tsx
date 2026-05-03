import { createClient } from '@/lib/supabase/server'
import HomeClient from './HomeClient'

export default async function HomePage() {
  const supabase = await createClient()

  const { data: restaurants } = await supabase
    .from('restaurants')
    .select('id, name, description, cuisine_type, cover_image_url, avg_rating, total_reviews, is_open, opening_time, closing_time, address, lat, lng')
    .eq('is_approved', true)
    .order('avg_rating', { ascending: false })

  return <HomeClient restaurants={restaurants ?? []} />
}
