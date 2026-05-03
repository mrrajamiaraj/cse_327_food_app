import { createClient } from '@/lib/supabase/server'

export default async function AdminPayoutsPage() {
  const supabase = await createClient()

  const { data: earnings } = await supabase
    .from('platform_earnings')
    .select('id, order_commission, delivery_commission, total, created_at, transaction:transaction_id(order:order_id(id))')
    .order('created_at', { ascending: false })

  const totalAllTime = (earnings ?? []).reduce((s, e) => s + Number(e.total), 0)
  const totalOrderComm = (earnings ?? []).reduce((s, e) => s + Number(e.order_commission), 0)
  const totalDeliveryComm = (earnings ?? []).reduce((s, e) => s + Number(e.delivery_commission), 0)

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold text-gray-900">Platform Earnings</h1>

      {/* Summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <p className="text-xs text-gray-500 mb-1">Total Earnings</p>
          <p className="text-2xl font-bold" style={{ color: '#D70F64' }}>৳{totalAllTime.toFixed(2)}</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <p className="text-xs text-gray-500 mb-1">Order Commission (15%)</p>
          <p className="text-2xl font-bold text-gray-800">৳{totalOrderComm.toFixed(2)}</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <p className="text-xs text-gray-500 mb-1">Delivery Commission (10%)</p>
          <p className="text-2xl font-bold text-gray-800">৳{totalDeliveryComm.toFixed(2)}</p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100 text-left text-xs text-gray-500 uppercase tracking-wide">
              <th className="px-4 py-3">Order</th>
              <th className="px-4 py-3">Order Commission</th>
              <th className="px-4 py-3">Delivery Commission</th>
              <th className="px-4 py-3">Total</th>
              <th className="px-4 py-3">Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {(earnings ?? []).map((e) => {
              const tx = e.transaction as { order: { id: string } | null } | null
              const orderId = tx?.order?.id
              return (
                <tr key={e.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3 font-mono text-xs text-gray-400">
                    {orderId ? orderId.slice(0, 8).toUpperCase() : '—'}
                  </td>
                  <td className="px-4 py-3 text-gray-700">৳{Number(e.order_commission).toFixed(2)}</td>
                  <td className="px-4 py-3 text-gray-700">৳{Number(e.delivery_commission).toFixed(2)}</td>
                  <td className="px-4 py-3 font-semibold text-gray-900">৳{Number(e.total).toFixed(2)}</td>
                  <td className="px-4 py-3 text-gray-400">{new Date(e.created_at).toLocaleString()}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
        {(earnings ?? []).length === 0 && (
          <p className="text-sm text-gray-400 text-center py-8">No earnings yet</p>
        )}
      </div>
    </div>
  )
}
