'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { signOut } from '@/lib/actions/auth'

const LINKS = [
  { href: '/home', label: 'Home' },
  { href: '/orders', label: 'Orders' },
  { href: '/wallet', label: 'Wallet' },
]

export default function CustomerNav({
  userName,
  walletBalance,
}: {
  userName: string
  walletBalance: number
}) {
  const pathname = usePathname()

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-gray-200">
      <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between gap-4">
        {/* Logo */}
        <Link href="/home" className="text-xl font-bold flex-shrink-0" style={{ color: '#D70F64' }}>
          foodpanda
        </Link>

        {/* Nav links — hidden on xs */}
        <nav className="hidden sm:flex items-center gap-1">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${
                pathname.startsWith(l.href)
                  ? 'text-white'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
              style={pathname.startsWith(l.href) ? { backgroundColor: '#D70F64' } : undefined}
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          {/* Wallet */}
          <Link
            href="/wallet"
            className="hidden sm:flex items-center gap-1 text-sm font-semibold px-3 py-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 transition"
            style={{ color: '#D70F64' }}
          >
            ৳{walletBalance.toFixed(0)}
          </Link>

          {/* Cart */}
          <Link
            href="/cart"
            className={`p-2 rounded-lg transition ${
              pathname === '/cart' ? 'text-white' : 'text-gray-600 hover:bg-gray-100'
            }`}
            style={pathname === '/cart' ? { backgroundColor: '#D70F64' } : undefined}
          >
            <CartIcon />
          </Link>

          {/* User initial + sign out */}
          <form action={signOut}>
            <button
              type="submit"
              title={`Sign out (${userName})`}
              className="w-8 h-8 rounded-full text-white text-xs font-bold flex items-center justify-center transition hover:opacity-80"
              style={{ backgroundColor: '#D70F64' }}
            >
              {userName[0]?.toUpperCase()}
            </button>
          </form>
        </div>
      </div>

      {/* Mobile bottom tab bar */}
      <nav className="sm:hidden fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-gray-200 flex">
        {[...LINKS, { href: '/cart', label: 'Cart' }].map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className="flex-1 flex flex-col items-center justify-center py-2 gap-0.5 text-[10px] font-medium transition-colors"
            style={pathname.startsWith(l.href) ? { color: '#D70F64' } : { color: '#9ca3af' }}
          >
            <TabIcon href={l.href} />
            <span>{l.label}</span>
          </Link>
        ))}
      </nav>
    </header>
  )
}

function TabIcon({ href }: { href: string }) {
  if (href === '/home') return <HomeIcon />
  if (href === '/orders') return <OrderIcon />
  if (href === '/wallet') return <WalletIcon />
  if (href === '/cart') return <CartIcon />
  return null
}

function HomeIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><polyline points="9 22 9 12 15 12 15 22" />
    </svg>
  )
}
function OrderIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2" /><rect x="9" y="3" width="6" height="4" rx="2" /><path d="M9 12h6M9 16h4" />
    </svg>
  )
}
function WalletIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 12V8H6a2 2 0 0 1 0-4h14v4" /><path d="M4 6v12a2 2 0 0 0 2 2h14v-4" /><circle cx="17" cy="14" r="1" />
    </svg>
  )
}
function CartIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="9" cy="21" r="1" /><circle cx="20" cy="21" r="1" /><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
    </svg>
  )
}
