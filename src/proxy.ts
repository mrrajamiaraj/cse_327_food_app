import { NextResponse, type NextRequest } from 'next/server'
import { updateSession } from '@/lib/supabase/middleware'

const ROLE_HOME: Record<string, string> = {
  customer: '/home',
  restaurant_owner: '/vendor/dashboard',
  rider: '/rider/dashboard',
  admin: '/admin/dashboard',
}

const PUBLIC_PATHS = ['/login', '/signup', '/pending', '/suspended']

const PORTAL_PREFIXES: Record<string, string> = {
  '/home': 'customer',
  '/restaurant': 'customer',
  '/cart': 'customer',
  '/checkout': 'customer',
  '/orders': 'customer',
  '/track': 'customer',
  '/wallet': 'customer',
  '/vendor': 'restaurant_owner',
  '/rider': 'rider',
  '/admin': 'admin',
}

function getRoleForPath(pathname: string): string | null {
  for (const [prefix, role] of Object.entries(PORTAL_PREFIXES)) {
    if (pathname.startsWith(prefix)) return role
  }
  return null
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  const { supabaseResponse, user, supabase } = await updateSession(request)

  const isPublic = PUBLIC_PATHS.some((p) => pathname.startsWith(p))

  if (!user) {
    if (isPublic) return supabaseResponse
    const loginUrl = request.nextUrl.clone()
    loginUrl.pathname = '/login'
    return NextResponse.redirect(loginUrl)
  }

  // Fetch profile for role / approval / suspension
  const { data: profile } = await supabase
    .from('profiles')
    .select('role, is_approved, is_suspended')
    .eq('id', user.id)
    .single()

  if (!profile) {
    const { data: allProfiles, error: profileErr } = await supabase
      .from('profiles')
      .select('id')
      .eq('id', user.id)
    console.error('[proxy] profile not found for user', user.id, user.email, 'path:', pathname, '| raw result:', allProfiles, '| error:', profileErr)
    if (isPublic) return supabaseResponse
    const loginUrl = request.nextUrl.clone()
    loginUrl.pathname = '/login'
    return NextResponse.redirect(loginUrl)
  }

  const { role, is_approved, is_suspended } = profile

  // Suspended → /suspended
  if (is_suspended && pathname !== '/suspended') {
    const url = request.nextUrl.clone()
    url.pathname = '/suspended'
    return NextResponse.redirect(url)
  }

  // Unapproved owner/rider → /pending
  if (
    !is_approved &&
    (role === 'restaurant_owner' || role === 'rider') &&
    pathname !== '/pending'
  ) {
    const url = request.nextUrl.clone()
    url.pathname = '/pending'
    return NextResponse.redirect(url)
  }

  // Approved user trying to access /pending or /suspended → home
  if ((pathname === '/pending' || pathname === '/suspended') && is_approved && !is_suspended) {
    const url = request.nextUrl.clone()
    url.pathname = ROLE_HOME[role] ?? '/login'
    return NextResponse.redirect(url)
  }

  // Logged-in user on /login or /signup → home
  if (pathname === '/login' || pathname === '/signup') {
    const url = request.nextUrl.clone()
    url.pathname = ROLE_HOME[role] ?? '/login'
    return NextResponse.redirect(url)
  }

  // Wrong portal → redirect to correct home
  const requiredRole = getRoleForPath(pathname)
  if (requiredRole && requiredRole !== role) {
    const url = request.nextUrl.clone()
    url.pathname = ROLE_HOME[role] ?? '/login'
    return NextResponse.redirect(url)
  }

  // Root → role home
  if (pathname === '/') {
    const url = request.nextUrl.clone()
    url.pathname = ROLE_HOME[role] ?? '/login'
    return NextResponse.redirect(url)
  }

  return supabaseResponse
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
