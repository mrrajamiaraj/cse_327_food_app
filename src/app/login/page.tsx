'use client'

import { useActionState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { signIn } from '@/lib/actions/auth'

export default function LoginPage() {
  const [error, formAction, pending] = useActionState(signIn, null)

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-lg p-8">
        <div className="mb-8 text-center">
          <div className="flex items-center justify-center gap-2 mb-1">
            <div className="w-10 h-10 rounded-full overflow-hidden flex-shrink-0 border border-gray-100">
              <Image src="/logo-cropped.png" alt="Food Lagbe" width={40} height={40} className="w-full h-full object-contain" />
            </div>
            <span className="text-2xl font-semibold tracking-tight text-gray-800">Food Lagbe</span>
          </div>
          <p className="mt-2 text-gray-500 text-sm">Sign in to your account</p>
        </div>

        <form action={formAction} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Email
            </label>
            <input
              name="email"
              type="email"
              required
              autoComplete="email"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-[#D70F64] focus:ring-2 focus:ring-[#D70F64]/20 transition"
              placeholder="you@example.com"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Password
            </label>
            <input
              name="password"
              type="password"
              required
              autoComplete="current-password"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-[#D70F64] focus:ring-2 focus:ring-[#D70F64]/20 transition"
              placeholder="••••••••"
            />
          </div>

          {error && (
            <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={pending}
            className="w-full rounded-lg py-2.5 text-sm font-semibold text-white transition disabled:opacity-60"
            style={{ backgroundColor: '#D70F64' }}
          >
            {pending ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-gray-500">
          Don&apos;t have an account?{' '}
          <Link href="/signup" className="font-medium" style={{ color: '#D70F64' }}>
            Sign up
          </Link>
        </p>
      </div>
    </div>
  )
}
