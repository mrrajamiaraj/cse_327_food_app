import { createClient } from '@/lib/supabase/server'
import ProfileForm from './ProfileForm'

export default async function VendorProfilePage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { data: restaurant } = await supabase
    .from('restaurants')
    .select('*')
    .eq('owner_id', user!.id)
    .single()

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">
        {restaurant ? 'Restaurant Profile' : 'Create Restaurant Profile'}
      </h1>
      <ProfileForm restaurant={restaurant} />
    </div>
  )
}
