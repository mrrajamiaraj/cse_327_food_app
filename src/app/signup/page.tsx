'use client'

import { useActionState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { signUp } from '@/lib/actions/auth'

const ROLE_OPTIONS = [
  { value: 'customer', label: 'Customer' },
  { value: 'restaurant_owner', label: 'Restaurant Owner' },
  { value: 'rider', label: 'Rider' },
]

export default function SignupPage() {
  const [error, formAction, pending] = useActionState(signUp, null)

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-lg p-8">
        <div className="mb-8 text-center">
          <div className="flex items-center justify-center gap-2 mb-1">
            <div className="w-10 h-10 rounded-full overflow-hidden flex-shrink-0 border border-gray-100">
              <Image src="/logo-cropped.png" alt="Food Lagbe" width={40} height={40} className="w-full h-full object-contain" />
            </div>
            <span className="text-2xl font-semibold tracking-tight text-gray-800">Food Lagbe</span>
          </div>
          <p className="mt-2 text-gray-500 text-sm">Create your account</p>
        </div>

        <form action={formAction} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Full Name
            </label>
            <input
              name="full_name"
              type="text"
              required
              autoComplete="name"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-[#D70F64] focus:ring-2 focus:ring-[#D70F64]/20 transition"
              placeholder="Rahim Uddin"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Phone
            </label>
            <input
              name="phone"
              type="tel"
              autoComplete="tel"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-[#D70F64] focus:ring-2 focus:ring-[#D70F64]/20 transition"
              placeholder="+8801XXXXXXXXX"
            />
          </div>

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
              autoComplete="new-password"
              minLength={6}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-[#D70F64] focus:ring-2 focus:ring-[#D70F64]/20 transition"
              placeholder="Min. 6 characters"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              I am a…
            </label>
            <select
              name="role"
              required
              defaultValue="customer"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-[#D70F64] focus:ring-2 focus:ring-[#D70F64]/20 transition bg-white"
            >
              {ROLE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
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
            {pending ? 'Creating account…' : 'Create account'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-gray-500">
          Already have an account?{' '}
          <Link href="/login" className="font-medium" style={{ color: '#D70F64' }}>
            Sign in
          </Link>
        </p>
      </div>
    </div>
  )
}
