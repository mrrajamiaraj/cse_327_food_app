import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { suspendUser, unsuspendUser } from '@/lib/actions/admin'

async function handleSuspend(fd: FormData) {
  'use server'
  await suspendUser(fd.get('user_id') as string)
  redirect('/admin/users')
}
async function handleUnsuspend(fd: FormData) {
  'use server'
  await unsuspendUser(fd.get('user_id') as string)
  redirect('/admin/users')
}

export default async function AdminUsersPage() {
  const supabase = await createClient()

  const { data: users } = await supabase
    .from('profiles')
    .select('id, full_name, phone, is_suspended, is_active, created_at')
    .eq('role', 'customer')
    .order('created_at', { ascending: false })

  const { data: wallets } = await supabase
    .from('wallets')
    .select('user_id, balance')

  const balanceMap: Record<string, number> = {}
  for (const w of wallets ?? []) balanceMap[w.user_id] = Number(w.balance)

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-gray-900">Customers</h1>

      <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100 text-left text-xs text-gray-500 uppercase tracking-wide">
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Phone</th>
              <th className="px-4 py-3">Wallet</th>
              <th className="px-4 py-3">Joined</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {(users ?? []).map((u) => (
              <tr key={u.id} className="hover:bg-gray-50 transition-colors align-middle">
                <td className="px-4 py-3 font-medium text-gray-800">{u.full_name}</td>
                <td className="px-4 py-3 text-gray-600">{u.phone ?? '—'}</td>
                <td className="px-4 py-3 text-gray-600">৳{(balanceMap[u.id] ?? 0).toFixed(0)}</td>
                <td className="px-4 py-3 text-gray-400">{new Date(u.created_at).toLocaleDateString()}</td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-1">
                    {u.is_suspended
                      ? <span className="text-xs px-2 py-0.5 rounded-full w-fit font-medium bg-red-100 text-red-600">Suspended</span>
                      : <span className="text-xs px-2 py-0.5 rounded-full w-fit font-medium bg-green-100 text-green-700">Active</span>
                    }
                    {!u.is_active && <span className="text-xs px-2 py-0.5 rounded-full w-fit font-medium bg-gray-200 text-gray-600">Banned</span>}
                  </div>
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-2">
                    {!u.is_suspended && u.is_active && (
                      <form action={handleSuspend}>
                        <input type="hidden" name="user_id" value={u.id} />
                        <button type="submit" className="text-xs px-3 py-1 rounded-lg bg-red-100 text-red-600 hover:bg-red-200 transition">Suspend</button>
                      </form>
                    )}
                    {u.is_suspended && (
                      <form action={handleUnsuspend}>
                        <input type="hidden" name="user_id" value={u.id} />
                        <button type="submit" className="text-xs px-3 py-1 rounded-lg bg-blue-100 text-blue-600 hover:bg-blue-200 transition">Unsuspend</button>
                      </form>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {(users ?? []).length === 0 && (
          <p className="text-sm text-gray-400 text-center py-8">No customers yet</p>
        )}
      </div>
    </div>
  )
}
