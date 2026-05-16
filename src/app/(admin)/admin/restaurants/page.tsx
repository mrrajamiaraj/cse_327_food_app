import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { approveOwner, approveRestaurant, rejectRestaurant, suspendUser, unsuspendUser } from '@/lib/actions/admin'

async function handleApproveOwner(fd: FormData) {
  'use server'
  await approveOwner(fd.get('owner_id') as string)
  // approveOwner already redirects
}
async function handleRejectOwner(fd: FormData) {
  'use server'
  await suspendUser(fd.get('owner_id') as string)
  redirect('/admin/restaurants')
}
async function handleApproveRestaurant(fd: FormData) {
  'use server'
  await approveRestaurant(fd.get('restaurant_id') as string)
  // approveRestaurant already redirects
}
async function handleRevokeRestaurant(fd: FormData) {
  'use server'
  await rejectRestaurant(fd.get('restaurant_id') as string)
  // rejectRestaurant already redirects
}
async function handleSuspendOwner(fd: FormData) {
  'use server'
  await suspendUser(fd.get('owner_id') as string)
  redirect('/admin/restaurants')
}
async function handleUnsuspendOwner(fd: FormData) {
  'use server'
  await unsuspendUser(fd.get('owner_id') as string)
  redirect('/admin/restaurants')
}

export default async function AdminRestaurantsPage() {
  const supabase = await createClient()

  const [{ data: pendingOwners }, { data: restaurants }] = await Promise.all([
    supabase
      .from('profiles')
      .select('id, full_name, phone, created_at, is_suspended')
      .eq('role', 'restaurant_owner')
      .eq('is_approved', false)
      .order('created_at', { ascending: false }),
    supabase
      .from('restaurants')
      .select('id, name, address, cuisine_type, is_approved, is_open, created_at, owner:owner_id(id, full_name, is_suspended)')
      .order('created_at', { ascending: false }),
  ])

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Restaurants</h1>

      {/* Pending owner approvals */}
      {(pendingOwners ?? []).length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-amber-700 uppercase tracking-wide flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse inline-block" />
            Pending Approvals ({pendingOwners!.length})
          </h2>
          <div className="bg-white rounded-xl border border-amber-200 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 text-left text-xs text-gray-500 uppercase tracking-wide">
                  <th className="px-4 py-3">Owner Name</th>
                  <th className="px-4 py-3">Phone</th>
                  <th className="px-4 py-3">Applied</th>
                  <th className="px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {(pendingOwners ?? []).map((o) => (
                  <tr key={o.id} className="hover:bg-amber-50 transition-colors">
                    <td className="px-4 py-3 font-medium text-gray-800">{o.full_name}</td>
                    <td className="px-4 py-3 text-gray-600">{o.phone ?? '—'}</td>
                    <td className="px-4 py-3 text-gray-400">{new Date(o.created_at).toLocaleDateString()}</td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <form action={handleApproveOwner}>
                          <input type="hidden" name="owner_id" value={o.id} />
                          <button type="submit" className="text-xs px-3 py-1 rounded-lg bg-green-600 text-white hover:bg-green-700 transition">Approve</button>
                        </form>
                        <form action={handleRejectOwner}>
                          <input type="hidden" name="owner_id" value={o.id} />
                          <button type="submit" className="text-xs px-3 py-1 rounded-lg bg-red-100 text-red-600 hover:bg-red-200 transition">Reject</button>
                        </form>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* All restaurants */}
      <div className="space-y-3">
        <h2 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">All Restaurants</h2>
        <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 text-left text-xs text-gray-500 uppercase tracking-wide">
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Owner</th>
                <th className="px-4 py-3">Cuisine</th>
                <th className="px-4 py-3">Joined</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {(restaurants ?? []).map((r) => {
                const owner = r.owner as { id: string; full_name: string; is_suspended: boolean } | null
                return (
                  <tr key={r.id} className="hover:bg-gray-50 transition-colors align-middle">
                    <td className="px-4 py-3 font-medium text-gray-800">{r.name}</td>
                    <td className="px-4 py-3 text-gray-600">{owner?.full_name ?? '—'}</td>
                    <td className="px-4 py-3 text-gray-500">{r.cuisine_type?.join(', ') || '—'}</td>
                    <td className="px-4 py-3 text-gray-400">{new Date(r.created_at).toLocaleDateString()}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        <span className={`text-xs px-2 py-0.5 rounded-full w-fit font-medium ${r.is_approved ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
                          {r.is_approved ? 'Approved' : 'Pending'}
                        </span>
                        {owner?.is_suspended && (
                          <span className="text-xs px-2 py-0.5 rounded-full w-fit font-medium bg-red-100 text-red-600">Suspended</span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-2">
                        {!r.is_approved && (
                          <form action={handleApproveRestaurant}>
                            <input type="hidden" name="restaurant_id" value={r.id} />
                            <button type="submit" className="text-xs px-3 py-1 rounded-lg bg-green-600 text-white hover:bg-green-700 transition">Approve</button>
                          </form>
                        )}
                        {r.is_approved && (
                          <form action={handleRevokeRestaurant}>
                            <input type="hidden" name="restaurant_id" value={r.id} />
                            <button type="submit" className="text-xs px-3 py-1 rounded-lg bg-gray-200 text-gray-700 hover:bg-gray-300 transition">Revoke</button>
                          </form>
                        )}
                        {owner && !owner.is_suspended && (
                          <form action={handleSuspendOwner}>
                            <input type="hidden" name="owner_id" value={owner.id} />
                            <button type="submit" className="text-xs px-3 py-1 rounded-lg bg-red-100 text-red-600 hover:bg-red-200 transition">Suspend</button>
                          </form>
                        )}
                        {owner?.is_suspended && (
                          <form action={handleUnsuspendOwner}>
                            <input type="hidden" name="owner_id" value={owner.id} />
                            <button type="submit" className="text-xs px-3 py-1 rounded-lg bg-blue-100 text-blue-600 hover:bg-blue-200 transition">Unsuspend</button>
                          </form>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {(restaurants ?? []).length === 0 && (
            <p className="text-sm text-gray-400 text-center py-8">No restaurants yet</p>
          )}
        </div>
      </div>
    </div>
  )
}
