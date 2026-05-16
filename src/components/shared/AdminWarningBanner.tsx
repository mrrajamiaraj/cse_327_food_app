'use client'

import { useTransition } from 'react'
import { dismissWarning } from '@/lib/actions/warning'

export default function AdminWarningBanner({ message }: { message: string }) {
  const [isPending, startTransition] = useTransition()

  return (
    <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 flex items-start justify-between gap-3">
      <div className="flex items-start gap-2">
        <span className="text-amber-500 text-lg leading-none mt-0.5">⚠️</span>
        <div>
          <p className="text-sm font-semibold text-amber-800">Warning from Admin</p>
          <p className="text-sm text-amber-700 mt-0.5">{message}</p>
        </div>
      </div>
      <button
        disabled={isPending}
        onClick={() => startTransition(() => dismissWarning())}
        className="text-xs text-amber-600 hover:text-amber-800 underline whitespace-nowrap disabled:opacity-50 mt-0.5"
      >
        Dismiss
      </button>
    </div>
  )
}
