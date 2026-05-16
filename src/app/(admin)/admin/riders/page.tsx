import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { approveRider, suspendUser, unsuspendUser } from '@/lib/actions/admin'

async function handleApprove(fd: FormData) {
  'use server'
  await approveRider(fd.get('rider_id') as string)
  // approveRider already redirects
}
async function handleSuspend(fd: FormData) {
  'use server'
  await suspendUser(fd.get('rider_id') as string)
  redirect('/admin/riders')
}
async function handleUnsuspend(fd: FormData) {
  'use server'
  await unsuspendUser(fd.get('rider_id') as string)
  redirect('/admin/riders')
}

export default async function AdminRidersPage() {
  const supabase = await createClient()

  const { data: riders } = await supabase
    .from('profiles')
    .select('id, full_name, phone, is_approved, is_suspended, is_active, created_at')
    .eq('role', 'rider')
    .order('created_at', { ascending: false })

  const { data: payoutCounts } = await supabase
    .from('payouts')
    .select('recipient_id')
    .eq('recipient_type', 'rider')

  const deliveryCounts: Record<string, number> = {}
  for (const p of payoutCounts ?? []) {
    deliveryCounts[p.recipient_id] = (deliveryCounts[p.recipient_id] ?? 0) + 1
  }

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-gray-900">Riders</h1>

      <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100 text-left text-xs text-gray-500 uppercase tracking-wide">
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Phone</th>
              <th className="px-4 py-3">Deliveries</th>
              <th className="px-4 py-3">Joined</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {(riders ?? []).map((r) => (
              <tr key={r.id} className="hover:bg-gray-50 transition-colors align-middle">
                <td className="px-4 py-3 font-medium text-gray-800">{r.full_name}</td>
                <td className="px-4 py-3 text-gray-600">{r.phone ?? '—'}</td>
                <td className="px-4 py-3 text-gray-600">{deliveryCounts[r.id] ?? 0}</td>
                <td className="px-4 py-3 text-gray-400">{new Date(r.created_at).toLocaleDateString()}</td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-1">
                    <span className={`text-xs px-2 py-0.5 rounded-full w-fit font-medium ${r.is_approved ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
                      {r.is_approved ? 'Approved' : 'Pending'}
                    </span>
                    {r.is_suspended && <span className="text-xs px-2 py-0.5 rounded-full w-fit font-medium bg-red-100 text-red-600">Suspended</span>}
                    {!r.is_active && <span className="text-xs px-2 py-0.5 rounded-full w-fit font-medium bg-gray-200 text-gray-600">Banned</span>}
                  </div>
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-2">
                    {!r.is_approved && (
                      <form action={handleApprove}>
                        <input type="hidden" name="rider_id" value={r.id} />
                        <button type="submit" className="text-xs px-3 py-1 rounded-lg bg-green-600 text-white hover:bg-green-700 transition">Approve</button>
                      </form>
                    )}
                    {!r.is_suspended && r.is_active && (
                      <form action={handleSuspend}>
                        <input type="hidden" name="rider_id" value={r.id} />
                        <button type="submit" className="text-xs px-3 py-1 rounded-lg bg-red-100 text-red-600 hover:bg-red-200 transition">Suspend</button>
                      </form>
                    )}
                    {r.is_suspended && (
                      <form action={handleUnsuspend}>
                        <input type="hidden" name="rider_id" value={r.id} />
                        <button type="submit" className="text-xs px-3 py-1 rounded-lg bg-blue-100 text-blue-600 hover:bg-blue-200 transition">Unsuspend</button>
                      </form>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {(riders ?? []).length === 0 && (
          <p className="text-sm text-gray-400 text-center py-8">No riders yet</p>
        )}
      </div>
    </div>
  )
}
