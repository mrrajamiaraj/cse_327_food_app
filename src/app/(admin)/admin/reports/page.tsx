import { createClient } from '@/lib/supabase/server'
import { actionReport } from '@/lib/actions/admin'

const STATUS_COLOR: Record<string, string> = {
  pending:  'bg-amber-100 text-amber-700',
  actioned: 'bg-green-100 text-green-700',
  dismissed:'bg-gray-100 text-gray-500',
}

async function handleDismiss(fd: FormData) {
  'use server'
  await actionReport(fd.get('report_id') as string, 'dismiss')
}
async function handleWarn(fd: FormData) {
  'use server'
  await actionReport(fd.get('report_id') as string, 'warn', (fd.get('note') as string) || 'Warning issued by admin')
}
async function handleSuspend(fd: FormData) {
  'use server'
  await actionReport(fd.get('report_id') as string, 'suspend')
}
async function handleBan(fd: FormData) {
  'use server'
  await actionReport(fd.get('report_id') as string, 'ban')
}

export default async function AdminReportsPage() {
  const supabase = await createClient()

  const { data: reports } = await supabase
    .from('reports')
    .select('id, reason, description, status, admin_note, created_at, reviewed_at, reporter_id, target_id')
    .order('created_at', { ascending: false })

  // Fetch names separately to avoid ambiguous FK joins
  const allIds = [...new Set([
    ...(reports ?? []).map(r => r.reporter_id),
    ...(reports ?? []).map(r => r.target_id),
  ].filter(Boolean))]

  const { data: profiles } = await supabase
    .from('profiles')
    .select('id, full_name')
    .in('id', allIds)

  const nameMap: Record<string, string> = {}
  for (const p of profiles ?? []) nameMap[p.id] = p.full_name

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-gray-900">Reports</h1>

      <div className="space-y-4">
        {(reports ?? []).length === 0 && (
          <div className="bg-white rounded-xl border border-gray-200 p-8 text-center">
            <p className="text-sm text-gray-400">No reports yet</p>
          </div>
        )}

        {(reports ?? []).map((r) => {
          const isPending = r.status === 'pending'
          return (
            <div key={r.id} className="bg-white rounded-xl border border-gray-200 p-5">
              <div className="flex items-start justify-between gap-4 flex-wrap">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-gray-800 capitalize">
                      {String(r.reason).replace(/_/g, ' ')}
                    </span>
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_COLOR[r.status] ?? 'bg-gray-100 text-gray-500'}`}>
                      {r.status}
                    </span>
                  </div>
                  <p className="text-xs text-gray-500">
                    Reporter: <span className="font-medium">{nameMap[r.reporter_id] ?? '—'}</span>
                    {' → '}
                    Target: <span className="font-medium">{nameMap[r.target_id] ?? '—'}</span>
                  </p>
                  {r.description && <p className="text-sm text-gray-600 mt-1">{r.description}</p>}
                  {r.admin_note && (
                    <p className="text-xs text-blue-600 bg-blue-50 rounded-lg px-3 py-1.5 mt-2">
                      Admin note: {r.admin_note}
                    </p>
                  )}
                  <p className="text-xs text-gray-400 mt-1">
                    Filed {new Date(r.created_at).toLocaleString()}
                    {r.reviewed_at && ` · Reviewed ${new Date(r.reviewed_at).toLocaleString()}`}
                  </p>
                </div>

                {isPending && (
                  <div className="flex flex-wrap gap-2">
                    <form action={handleDismiss}>
                      <input type="hidden" name="report_id" value={r.id} />
                      <button type="submit" className="text-xs px-3 py-1.5 rounded-lg bg-gray-100 text-gray-600 hover:bg-gray-200 transition">Dismiss</button>
                    </form>

                    <form action={handleWarn} className="flex gap-2">
                      <input type="hidden" name="report_id" value={r.id} />
                      <input name="note" type="text" placeholder="Warn note…" className="text-xs rounded-lg border border-gray-200 px-2 py-1 outline-none focus:border-[#D70F64] w-32" />
                      <button type="submit" className="text-xs px-3 py-1.5 rounded-lg bg-yellow-100 text-yellow-700 hover:bg-yellow-200 transition">Warn</button>
                    </form>

                    <form action={handleSuspend}>
                      <input type="hidden" name="report_id" value={r.id} />
                      <button type="submit" className="text-xs px-3 py-1.5 rounded-lg bg-red-100 text-red-600 hover:bg-red-200 transition">Suspend</button>
                    </form>

                    <form action={handleBan}>
                      <input type="hidden" name="report_id" value={r.id} />
                      <button type="submit" className="text-xs px-3 py-1.5 rounded-lg bg-red-600 text-white hover:bg-red-700 transition">Ban</button>
                    </form>
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
