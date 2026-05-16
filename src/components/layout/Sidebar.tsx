'use client'

import Link from 'next/link'
import Image from 'next/image'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import {
  Sheet,
  SheetContent,
  SheetTrigger,
} from '@/components/ui/sheet'
import { signOut } from '@/lib/actions/auth'

export interface NavItem {
  href: string
  label: string
  icon: React.ReactNode
}

interface SidebarProps {
  items: NavItem[]
  portalLabel: string
  userName: string
  userInitials: string
}

const PINK = '#D70F64'

function NavLinks({
  items,
  collapsed,
  onNavigate,
}: {
  items: NavItem[]
  collapsed: boolean
  onNavigate?: () => void
}) {
  const pathname = usePathname()

  return (
    <ul className="flex flex-col gap-1 px-2">
      {items.map((item) => {
        const active = pathname === item.href || pathname.startsWith(item.href + '/')
        const linkContent = (
          <Link
            href={item.href}
            onClick={onNavigate}
            className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
              active
                ? 'bg-white text-[#D70F64]'
                : 'text-white/80 hover:bg-white/10 hover:text-white'
            } ${collapsed ? 'justify-center' : ''}`}
          >
            <span className={`flex-shrink-0 ${active ? 'text-[#D70F64]' : 'text-white'}`}>
              {item.icon}
            </span>
            {!collapsed && <span>{item.label}</span>}
          </Link>
        )

        if (collapsed) {
          return (
            <li key={item.href}>
              <Tooltip>
                <TooltipTrigger asChild>{linkContent}</TooltipTrigger>
                <TooltipContent side="right">{item.label}</TooltipContent>
              </Tooltip>
            </li>
          )
        }

        return <li key={item.href}>{linkContent}</li>
      })}
    </ul>
  )
}

function SidebarInner({
  items,
  portalLabel,
  userName,
  userInitials,
  collapsed,
  onNavigate,
}: SidebarProps & { collapsed: boolean; onNavigate?: () => void }) {
  return (
    <div
      className="flex flex-col h-full"
      style={{ backgroundColor: PINK }}
    >
      {/* Logo */}
      <div
        className={`flex items-center gap-2 px-4 py-4 border-b border-white/20 ${
          collapsed ? 'justify-center' : ''
        }`}
      >
        <div className="w-8 h-8 rounded-full overflow-hidden flex-shrink-0 bg-white/20">
          <Image src="/logo-cropped.png" alt="Food Lagbe" width={32} height={32} className="w-full h-full object-contain" />
        </div>
        {!collapsed && (
          <div>
            <span className="text-white font-bold text-base leading-none">
              Food Lagbe
            </span>
            <p className="text-white/60 text-[10px] uppercase tracking-widest mt-0.5">
              {portalLabel}
            </p>
          </div>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 py-4 overflow-y-auto">
        <NavLinks items={items} collapsed={collapsed} onNavigate={onNavigate} />
      </nav>

      {/* User + sign out */}
      <div className="border-t border-white/20 px-2 py-3">
        <div
          className={`flex items-center gap-3 px-3 py-2 ${
            collapsed ? 'justify-center' : ''
          }`}
        >
          <div className="flex-shrink-0 w-8 h-8 rounded-full bg-white/20 flex items-center justify-center text-white text-xs font-bold">
            {userInitials}
          </div>
          {!collapsed && (
            <div className="flex-1 min-w-0">
              <p className="text-white text-sm font-medium truncate">{userName}</p>
            </div>
          )}
        </div>
        <form action={signOut} className={`mt-1 ${collapsed ? 'flex justify-center' : ''}`}>
          {collapsed ? (
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="submit"
                  className="p-2 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition"
                >
                  <SignOutIcon />
                </button>
              </TooltipTrigger>
              <TooltipContent side="right">Sign out</TooltipContent>
            </Tooltip>
          ) : (
            <button
              type="submit"
              className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition text-sm"
            >
              <SignOutIcon />
              Sign out
            </button>
          )}
        </form>
      </div>
    </div>
  )
}

// Desktop: fixed full-height collapsible sidebar
export function DesktopSidebar(
  props: SidebarProps & { onCollapsedChange?: (c: boolean) => void }
) {
  const [collapsed, setCollapsed] = useState(false)

  function toggle() {
    const next = !collapsed
    setCollapsed(next)
    props.onCollapsedChange?.(next)
  }

  return (
    <>
      {/* Fixed sidebar */}
      <aside
        className="hidden lg:flex flex-col fixed top-0 left-0 h-full z-40 transition-all duration-200"
        style={{ width: collapsed ? 64 : 240 }}
      >
        <SidebarInner {...props} collapsed={collapsed} />
      </aside>

      {/* Collapse toggle — floats on sidebar edge */}
      <div
        className="hidden lg:flex fixed top-4 z-50 transition-all duration-200"
        style={{ left: collapsed ? 52 : 228 }}
      >
        <button
          onClick={toggle}
          className="w-6 h-6 rounded-full bg-white border border-gray-200 shadow flex items-center justify-center text-gray-500 hover:text-gray-800 transition"
        >
          {collapsed ? (
            <ChevronRightIcon size={12} />
          ) : (
            <ChevronLeftIcon size={12} />
          )}
        </button>
      </div>
    </>
  )
}

// Mobile: Sheet drawer
export function MobileSidebar(props: SidebarProps) {
  const [open, setOpen] = useState(false)

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button className="lg:hidden p-2 rounded-lg text-gray-600 hover:bg-gray-100 transition">
          <HamburgerIcon />
        </button>
      </SheetTrigger>
      <SheetContent side="left" className="p-0 w-60 border-0">
        <SidebarInner
          {...props}
          collapsed={false}
          onNavigate={() => setOpen(false)}
        />
      </SheetContent>
    </Sheet>
  )
}

// Mobile bottom tab bar
export function MobileTabBar({ items }: { items: NavItem[] }) {
  const pathname = usePathname()

  return (
    <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-gray-200 flex">
      {items.slice(0, 5).map((item) => {
        const active = pathname === item.href || pathname.startsWith(item.href + '/')
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex-1 flex flex-col items-center justify-center py-2 gap-0.5 text-[10px] font-medium transition-colors ${
              active ? '' : 'text-gray-400'
            }`}
            style={active ? { color: PINK } : undefined}
          >
            <span className="text-base">{item.icon}</span>
            <span>{item.label}</span>
          </Link>
        )
      })}
    </nav>
  )
}

// Icons
function SignOutIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
      <polyline points="16 17 21 12 16 7" />
      <line x1="21" y1="12" x2="9" y2="12" />
    </svg>
  )
}

function HamburgerIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <line x1="3" y1="6" x2="21" y2="6" />
      <line x1="3" y1="12" x2="21" y2="12" />
      <line x1="3" y1="18" x2="21" y2="18" />
    </svg>
  )
}

function ChevronLeftIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="15 18 9 12 15 6" />
    </svg>
  )
}

function ChevronRightIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <polyline points="9 18 15 12 9 6" />
    </svg>
  )
}
