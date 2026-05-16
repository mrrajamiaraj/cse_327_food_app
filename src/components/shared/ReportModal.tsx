'use client'

import { useRef, useState, useTransition } from 'react'
import { fileReport } from '@/lib/actions/reports'
import type { Database } from '@/types/database.types'

type ReportReason = Database['public']['Enums']['report_reason']
type ReporterType = Database['public']['Enums']['reporter_type']
type TargetType   = Database['public']['Enums']['target_type']

const CUSTOMER_REASONS: { value: ReportReason; label: string }[] = [
  { value: 'wrong_items',    label: 'Wrong items delivered' },
  { value: 'food_quality',   label: 'Poor food quality' },
  { value: 'late_delivery',  label: 'Very late delivery' },
  { value: 'rude_behaviour', label: 'Rude behavior' },
  { value: 'other',          label: 'Other' },
]

const VENDOR_REASONS: { value: ReportReason; label: string }[] = [
  { value: 'late_delivery',  label: 'Late pickup' },
  { value: 'rude_behaviour', label: 'Rude behavior' },
  { value: 'no_show',        label: 'Order not picked up' },
  { value: 'cod_refused',    label: 'COD refused' },
  { value: 'other',          label: 'Other' },
]

interface Props {
  orderId: string
  targetId: string
  targetName: string
  reporterType: ReporterType
  targetType: TargetType
  children: React.ReactNode
}

export default function ReportModal({
  orderId,
  targetId,
  targetName,
  reporterType,
  targetType,
  children,
}: Props) {
  const [open, setOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  const [isPending, startTransition] = useTransition()
  const formRef = useRef<HTMLFormElement>(null)

  const reasons = reporterType === 'customer' ? CUSTOMER_REASONS : VENDOR_REASONS

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!formRef.current) return
    const fd = new FormData(formRef.current)
    startTransition(async () => {
      const err = await fileReport(fd)
      if (err) {
        setError(err)
      } else {
        setDone(true)
        setTimeout(() => { setOpen(false); setDone(false) }, 1500)
      }
    })
  }

  return (
    <>
      <button onClick={() => { setOpen(true); setError(null); setDone(false) }} type="button">
        {children}
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40" onClick={(e) => { if (e.target === e.currentTarget) setOpen(false) }}>
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-gray-900">Report {targetName}</h2>
              <button onClick={() => setOpen(false)} className="text-gray-400 hover:text-gray-600 text-xl leading-none">&times;</button>
            </div>

            {done ? (
              <div className="py-8 text-center">
                <p className="text-green-600 font-semibold">Report submitted</p>
                <p className="text-sm text-gray-400 mt-1">Admin will review it shortly.</p>
              </div>
            ) : (
              <form ref={formRef} onSubmit={handleSubmit} className="space-y-4">
                <input type="hidden" name="order_id"      value={orderId} />
                <input type="hidden" name="target_id"     value={targetId} />
                <input type="hidden" name="reporter_type" value={reporterType} />
                <input type="hidden" name="target_type"   value={targetType} />

                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Reason</label>
                  <select
                    name="reason"
                    required
                    className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-[#D70F64]"
                  >
                    <option value="">Select a reason…</option>
                    {reasons.map((r) => (
                      <option key={r.value} value={r.value}>{r.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">
                    Description <span className="text-gray-400">(optional, max 500 chars)</span>
                  </label>
                  <textarea
                    name="description"
                    rows={3}
                    maxLength={500}
                    placeholder="Describe what happened…"
                    className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-[#D70F64] resize-none"
                  />
                </div>

                {error && <p className="text-sm text-red-600">{error}</p>}

                <div className="flex gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="flex-1 py-2 rounded-lg border border-gray-200 text-sm text-gray-600 hover:bg-gray-50 transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isPending}
                    className="flex-1 py-2 rounded-lg text-white text-sm font-semibold hover:opacity-90 transition disabled:opacity-50"
                    style={{ backgroundColor: '#D70F64' }}
                  >
                    {isPending ? 'Submitting…' : 'Submit Report'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  )
}
