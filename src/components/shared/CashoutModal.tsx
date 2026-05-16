'use client'

import { useRef, useState, useTransition } from 'react'
import { requestCashout } from '@/lib/actions/cashout'

export default function CashoutModal({
  availableBalance,
  recipientType,
  children,
}: {
  availableBalance: number
  recipientType: 'rider' | 'restaurant_owner'
  children: React.ReactNode
}) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [isPending, startTransition] = useTransition()
  const [cardNumber, setCardNumber] = useState('')
  const [expiry, setExpiry] = useState('')

  function open() {
    setError(null); setSuccess(false)
    dialogRef.current?.showModal()
  }
  function close() { dialogRef.current?.close() }

  function formatCard(val: string) {
    return val.replace(/\D/g, '').slice(0, 16).replace(/(.{4})/g, '$1 ').trim()
  }
  function formatExpiry(val: string) {
    const digits = val.replace(/\D/g, '').slice(0, 4)
    return digits.length >= 3 ? `${digits.slice(0, 2)}/${digits.slice(2)}` : digits
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    const fd = new FormData(e.currentTarget)
    fd.set('recipient_type', recipientType)
    startTransition(async () => {
      const err = await requestCashout(fd)
      if (err) { setError(err); return }
      setSuccess(true)
      setTimeout(() => { close(); setSuccess(false) }, 1800)
    })
  }

  return (
    <>
      <span onClick={open} className="cursor-pointer">{children}</span>

      <dialog
        ref={dialogRef}
        className="fixed inset-0 m-auto w-full max-w-sm rounded-2xl shadow-2xl p-0 border-0 backdrop:bg-black/40"
        onClick={(e) => { if (e.target === dialogRef.current) close() }}
      >
        <div className="p-6">
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-lg font-bold text-gray-900">Cashout</h2>
            <button onClick={close} className="text-gray-400 hover:text-gray-600 text-xl leading-none">✕</button>
          </div>

          {/* Available balance */}
          <div className="mb-5 rounded-xl p-4 text-center" style={{ backgroundColor: '#D70F64' }}>
            <p className="text-white/80 text-xs mb-1">Available to cashout</p>
            <p className="text-white text-3xl font-bold">৳{availableBalance.toFixed(0)}</p>
          </div>

          {success ? (
            <div className="text-center py-6">
              <p className="text-4xl mb-2">🎉</p>
              <p className="font-semibold text-gray-800">Cashout Successful!</p>
              <p className="text-sm text-gray-500 mt-1">Funds sent to your card.</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Amount (৳)</label>
                <input
                  name="amount"
                  type="number"
                  min="100"
                  max={availableBalance}
                  step="1"
                  required
                  placeholder="Min ৳100"
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-[#D70F64] focus:ring-2 focus:ring-[#D70F64]/10 transition"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Card Number</label>
                <input
                  name="card_number"
                  type="text"
                  inputMode="numeric"
                  value={cardNumber}
                  onChange={e => setCardNumber(formatCard(e.target.value))}
                  required
                  placeholder="0000 0000 0000 0000"
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-[#D70F64] focus:ring-2 focus:ring-[#D70F64]/10 transition font-mono tracking-widest"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">Expiry</label>
                  <input
                    name="expiry"
                    type="text"
                    inputMode="numeric"
                    value={expiry}
                    onChange={e => setExpiry(formatExpiry(e.target.value))}
                    required
                    placeholder="MM/YY"
                    className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-[#D70F64] focus:ring-2 focus:ring-[#D70F64]/10 transition"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">CVV</label>
                  <input
                    name="cvv"
                    type="text"
                    inputMode="numeric"
                    maxLength={4}
                    required
                    placeholder="•••"
                    className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-[#D70F64] focus:ring-2 focus:ring-[#D70F64]/10 transition"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">Card Holder Name</label>
                <input
                  name="card_holder"
                  type="text"
                  required
                  placeholder="Name on card"
                  className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-[#D70F64] focus:ring-2 focus:ring-[#D70F64]/10 transition"
                />
              </div>

              {error && <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>}

              <button
                type="submit"
                disabled={isPending || availableBalance < 100}
                className="w-full py-2.5 rounded-lg text-white text-sm font-semibold hover:opacity-90 transition disabled:opacity-50"
                style={{ backgroundColor: '#D70F64' }}
              >
                {isPending ? 'Processing…' : 'Cashout Now'}
              </button>

              {availableBalance < 100 && (
                <p className="text-xs text-center text-gray-400">Minimum cashout is ৳100</p>
              )}
            </form>
          )}
        </div>
      </dialog>
    </>
  )
}
