'use client'

import { useState } from 'react'
import CashoutModal from '@/components/shared/CashoutModal'

type Period = 'daily' | 'weekly' | 'monthly'

interface Payout {
  id: string
  net_amount: number
  gross_amount: number
  platform_cut: number
  released_at: string
}

function filterByPeriod(payouts: Payout[], period: Period): Payout[] {
  const now = new Date()
  return payouts.filter(p => {
    const d = new Date(p.released_at)
    if (period === 'daily') {
      return d.getFullYear() === now.getFullYear() &&
             d.getMonth() === now.getMonth() &&
             d.getDate() === now.getDate()
    }
    if (period === 'weekly') {
      const weekAgo = new Date(now); weekAgo.setDate(now.getDate() - 7)
      return d >= weekAgo
    }
    // monthly
    return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth()
  })
}

export default function EarningsClient({ payouts, availableBalance }: { payouts: Payout[]; availableBalance: number }) {
  const [period, setPeriod] = useState<Period>('monthly')

  const filtered    = filterByPeriod(payouts, period)
  const periodTotal = filtered.reduce((s, p) => s + p.net_amount, 0)
  const periodTrips = filtered.length

  const totalEarnings   = payouts.reduce((s, p) => s + p.net_amount, 0)
  const totalDeliveries = payouts.length

  const TABS: { key: Period; label: string }[] = [
    { key: 'daily',   label: 'Daily' },
    { key: 'weekly',  label: 'Weekly' },
    { key: 'monthly', label: 'Monthly' },
  ]

  return (
    <div className="space-y-6 max-w-lg">
      <h1 className="text-2xl font-bold text-gray-900">Earnings</h1>

      {/* Cashout card */}
      <div className="bg-white rounded-xl border border-gray-200 p-5 flex items-center justify-between">
        <div>
          <p className="text-xs text-gray-500 mb-0.5">Available to Cashout</p>
          <p className="text-2xl font-bold text-gray-900">৳{availableBalance.toFixed(0)}</p>
          <p className="text-xs text-gray-400 mt-0.5">Total earned minus previous cashouts</p>
        </div>
        <CashoutModal availableBalance={availableBalance} recipientType="rider">
          <span className="px-5 py-2.5 rounded-lg text-white text-sm font-semibold hover:opacity-90 transition cursor-pointer" style={{ backgroundColor: '#D70F64' }}>
            Cashout
          </span>
        </CashoutModal>
      </div>

      {/* All-time stats */}
      <div className="grid grid-cols-2 gap-4">
        {[
          { label: 'Total Earned',    value: `৳${totalEarnings.toFixed(0)}` },
          { label: 'Total Deliveries', value: totalDeliveries },
        ].map(stat => (
          <div key={stat.label} className="bg-white rounded-xl border border-gray-200 p-4 text-center">
            <p className="text-xs text-gray-500 mb-1">{stat.label}</p>
            <p className="text-xl font-bold text-gray-900">{stat.value}</p>
          </div>
        ))}
      </div>

      {/* Period tabs */}
      <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
        <div className="flex border-b border-gray-100">
          {TABS.map(tab => (
            <button
              key={tab.key}
              onClick={() => setPeriod(tab.key)}
              className={`flex-1 py-3 text-sm font-semibold transition ${
                period === tab.key
                  ? 'border-b-2 text-[#D70F64]'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
              style={period === tab.key ? { borderColor: '#D70F64' } : {}}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Period summary */}
        <div className="grid grid-cols-2 divide-x divide-gray-100 border-b border-gray-100">
          <div className="p-4 text-center">
            <p className="text-xs text-gray-400 mb-1">Trips</p>
            <p className="text-2xl font-bold text-gray-900">{periodTrips}</p>
          </div>
          <div className="p-4 text-center">
            <p className="text-xs text-gray-400 mb-1">Earnings</p>
            <p className="text-2xl font-bold" style={{ color: '#D70F64' }}>৳{periodTotal.toFixed(0)}</p>
          </div>
        </div>

        {/* Breakdown */}
        <div className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-pink-50 flex items-center justify-center text-sm">🛵</div>
              <div>
                <p className="text-sm font-medium text-gray-800">Delivery Pay</p>
                <p className="text-xs text-gray-400">earnings per order</p>
              </div>
            </div>
            <span className="font-semibold text-gray-800">৳{filtered.reduce((s, p) => s + p.net_amount, 0).toFixed(0)}</span>
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-gray-50 flex items-center justify-center text-sm">✂️</div>
              <div>
                <p className="text-sm font-medium text-gray-800">Platform Cut</p>
                <p className="text-xs text-gray-400">deducted from gross</p>
              </div>
            </div>
            <span className="font-semibold text-red-500">−৳{filtered.reduce((s, p) => s + p.platform_cut, 0).toFixed(0)}</span>
          </div>
        </div>
      </div>

      {/* Payout history for period */}
      <div className="bg-white rounded-xl border border-gray-200">
        <div className="px-5 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-800">
            {period.charAt(0).toUpperCase() + period.slice(1)} Payouts
          </h2>
        </div>
        {filtered.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-gray-400">
            No payouts in this period.
          </p>
        ) : (
          <ul className="divide-y divide-gray-100">
            {filtered.map(p => (
              <li key={p.id} className="px-5 py-3 flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-800">Delivery payout</p>
                  <p className="text-xs text-gray-400 mt-0.5">
                    {new Date(p.released_at).toLocaleDateString('en-GB', {
                      day: 'numeric', month: 'short', year: 'numeric',
                    })} · Gross ৳{p.gross_amount} − cut ৳{p.platform_cut}
                  </p>
                </div>
                <span className="font-bold text-green-600 text-sm">+৳{p.net_amount}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
