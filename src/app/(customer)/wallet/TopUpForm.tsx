'use client'

import { useActionState, useState } from 'react'
import { topUpWallet } from '@/lib/actions/wallet'

export default function TopUpForm() {
  const [success, setSuccess] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [error, formAction, pending] = useActionState(topUpWallet, null)

  // Detect success: submitted + not pending + no error
  if (submitted && !pending && error === null && !success) {
    setSuccess(true)
    setSubmitted(false)
  }

  if (success) {
    return (
      <div className="text-center py-6">
        <p className="text-3xl mb-2">✅</p>
        <p className="font-semibold text-green-700">Top-up successful!</p>
        <button
          onClick={() => setSuccess(false)}
          className="mt-4 text-sm underline"
          style={{ color: '#D70F64' }}
        >
          Top up again
        </button>
      </div>
    )
  }

  const FIELD = 'w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-[#D70F64] focus:ring-2 focus:ring-[#D70F64]/20 transition'

  return (
    <form
      action={(fd) => {
        setSubmitted(true)
        formAction(fd)
      }}
      className="space-y-4"
    >
      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">
          Amount (৳) <span className="text-red-500">*</span>
        </label>
        <input
          name="amount"
          type="number"
          min={100}
          step={50}
          required
          placeholder="Min ৳100"
          className={FIELD}
        />
      </div>

      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">
          Card Number <span className="text-red-500">*</span>
        </label>
        <input
          name="card_number"
          type="text"
          inputMode="numeric"
          maxLength={19}
          required
          placeholder="1234 5678 9012 3456"
          className={FIELD}
          onChange={(e) => {
            // Format with spaces
            const digits = e.target.value.replace(/\D/g, '').slice(0, 16)
            e.target.value = digits.replace(/(.{4})/g, '$1 ').trim()
          }}
        />
        <p className="text-[10px] text-gray-400 mt-0.5">Any 16 digits work — this is a demo</p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">
            Expiry (MM/YY) <span className="text-red-500">*</span>
          </label>
          <input
            name="expiry"
            type="text"
            maxLength={5}
            required
            placeholder="12/27"
            className={FIELD}
            onChange={(e) => {
              const val = e.target.value.replace(/\D/g, '').slice(0, 4)
              e.target.value = val.length > 2 ? `${val.slice(0, 2)}/${val.slice(2)}` : val
            }}
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">
            CVV <span className="text-red-500">*</span>
          </label>
          <input
            name="cvv"
            type="text"
            inputMode="numeric"
            maxLength={4}
            required
            placeholder="123"
            className={FIELD}
          />
        </div>
      </div>

      {error && (
        <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="w-full py-2.5 rounded-lg text-white font-semibold text-sm hover:opacity-90 transition disabled:opacity-60"
        style={{ backgroundColor: '#D70F64' }}
      >
        {pending ? 'Processing…' : 'Top Up Wallet'}
      </button>
    </form>
  )
}
