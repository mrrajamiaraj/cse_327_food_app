import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import MenuClient from './MenuClient'

export default async function VendorMenuPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { data: restaurant } = await supabase
    .from('restaurants')
    .select('id, name')
    .eq('owner_id', user!.id)
    .single()

  if (!restaurant) {
    redirect('/vendor/profile')
  }

  const { data: items } = await supabase
    .from('menu_items')
    .select('*')
    .eq('restaurant_id', restaurant.id)
    .order('category', { ascending: true })
    .order('name', { ascending: true })

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Menu</h1>
        <p className="text-sm text-gray-500">{restaurant.name}</p>
      </div>
      <MenuClient items={items ?? []} restaurantId={restaurant.id} />
    </div>
  )
}
