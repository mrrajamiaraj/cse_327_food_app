'use client'

import { useState } from 'react'
import { usePathname } from 'next/navigation'
import {
  DesktopSidebar,
  MobileSidebar,
  MobileTabBar,
  type NavItem,
} from './Sidebar'

interface DashboardLayoutProps {
  children: React.ReactNode
  items: NavItem[]
  portalLabel: string
  userName: string
  userInitials: string
}

function buildBreadcrumb(pathname: string, items: NavItem[]): string {
  const match = items.find(
    (i) => pathname === i.href || pathname.startsWith(i.href + '/')
  )
  return match?.label ?? ''
}

interface SidebarProps {
  items: NavItem[]
  portalLabel: string
  userName: string
  userInitials: string
}

function TopBar({
  portalLabel,
  breadcrumb,
  userInitials,
  mobileSidebarProps,
}: {
  portalLabel: string
  breadcrumb: string
  userInitials: string
  mobileSidebarProps: SidebarProps
}) {
  return (
    <header className="h-14 bg-white border-b border-gray-200 flex items-center justify-between px-4 lg:px-6 sticky top-0 z-30">
      <div className="flex items-center gap-3">
        <MobileSidebar {...mobileSidebarProps} />
        <nav className="text-sm text-gray-500" aria-label="Breadcrumb">
          <span className="text-gray-400">{portalLabel}</span>
          {breadcrumb && (
            <>
              <span className="mx-2 text-gray-300">/</span>
              <span className="font-medium text-gray-700">{breadcrumb}</span>
            </>
          )}
        </nav>
      </div>
      <div className="flex items-center gap-3">
        <button className="p-2 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition">
          <BellIcon />
        </button>
        <div
          className="w-8 h-8 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0"
          style={{ backgroundColor: '#D70F64' }}
        >
          {userInitials}
        </div>
      </div>
    </header>
  )
}

export default function DashboardLayout({
  children,
  items,
  portalLabel,
  userName,
  userInitials,
}: DashboardLayoutProps) {
  const pathname = usePathname()
  const [collapsed, setCollapsed] = useState(false)
  const breadcrumb = buildBreadcrumb(pathname, items)

  const sidebarProps = { items, portalLabel, userName, userInitials }
  const topBarProps = {
    portalLabel,
    breadcrumb,
    userInitials,
    mobileSidebarProps: sidebarProps,
  }

  return (
    <div className="min-h-screen bg-[#F5F5F5]">
      {/* Fixed sidebar — desktop only */}
      <DesktopSidebar {...sidebarProps} onCollapsedChange={setCollapsed} />

      {/* Desktop: content offset by sidebar width */}
      <div
        className="hidden lg:flex lg:flex-col min-h-screen transition-all duration-200"
        style={{ marginLeft: collapsed ? 64 : 240 }}
      >
        <TopBar {...topBarProps} />
        <main className="flex-1 pb-6">
          <div className="max-w-[1280px] mx-auto px-6 py-6">{children}</div>
        </main>
      </div>

      {/* Mobile: no offset */}
      <div className="lg:hidden flex flex-col min-h-screen">
        <TopBar {...topBarProps} />
        <main className="flex-1 pb-20">
          <div className="px-4 py-6">{children}</div>
        </main>
      </div>

      {/* Mobile bottom tab bar */}
      <MobileTabBar items={items} />
    </div>
  )
}

function BellIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
      <path d="M13.73 21a2 2 0 0 1-3.46 0" />
    </svg>
  )
}
