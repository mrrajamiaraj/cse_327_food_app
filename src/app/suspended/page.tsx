import Image from 'next/image'
import { signOut } from '@/lib/actions/auth'

export default function SuspendedPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-lg p-10 text-center">
        <div className="mb-4 flex items-center justify-center gap-2">
          <div className="w-10 h-10 rounded-full overflow-hidden flex-shrink-0 border border-gray-100">
            <Image src="/logo-cropped.png" alt="Food Lagbe" width={40} height={40} className="w-full h-full object-contain" />
          </div>
          <span className="text-2xl font-semibold tracking-tight text-gray-800">Food Lagbe</span>
        </div>

        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-red-100">
          <svg
            className="h-8 w-8 text-red-500"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636"
            />
          </svg>
        </div>

        <h1 className="text-xl font-semibold text-gray-800 mb-2">
          Account Suspended
        </h1>
        <p className="text-sm text-gray-500 mb-8">
          Your account has been suspended due to policy violations. If you believe
          this is a mistake, please contact support.
        </p>

        <form action={signOut}>
          <button
            type="submit"
            className="w-full rounded-lg py-2.5 text-sm font-semibold text-white transition"
            style={{ backgroundColor: '#D70F64' }}
          >
            Sign out
          </button>
        </form>
      </div>
    </div>
  )
}
