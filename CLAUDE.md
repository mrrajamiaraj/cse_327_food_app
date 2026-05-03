# CLAUDE.md — Foodpanda Clone (Varsity Project)
> Read every session. Single source of truth.
> Last updated: after sidebar redesign (Phase 2 complete).

---

## Project Overview

Food delivery app inspired by Foodpanda Bangladesh. Varsity project.

| Item | Decision |
|---|---|
| Frontend | Next.js 16.2.4 (App Router) + TypeScript + Tailwind CSS + shadcn/ui |
| Database | Supabase (Postgres) |
| Auth | Supabase Auth |
| Realtime | Supabase Realtime |
| Server logic | Next.js Server Actions + Supabase Edge Functions (payments only) |
| Maps | Google Maps JS API + Places API + Directions API |
| Hosting | Vercel (free Hobby plan) |
| Theme | Foodpanda pink `#D70F64` primary · white · dark gray |

**4 portals — one Next.js repo, separate route groups:**
- `/app/(customer)` — browse, order, track, wallet
- `/app/(vendor)` — restaurant owner dashboard
- `/app/(rider)` — delivery management
- `/app/(admin)` — platform management

**Middleware file is `src/proxy.ts` (not middleware.ts) — Next.js 16 renamed it.**

---

## Absolute Rules

1. TypeScript strict mode. No `any`. Interfaces in `src/types/`.
2. Never bypass Supabase RLS. All DB access via Supabase client. No raw SQL from frontend.
3. Never hardcode secrets. All keys in `.env.local`. `NEXT_PUBLIC_*` = browser-safe.
4. Google Maps API key restricted to app domain in GCP console.
5. One report per order per reporter. Enforced by `unique(order_id, reporter_id)`.
6. Payouts only on `delivered` status. Edge Function checks before releasing funds.
7. Rider assignment = commitment. Only admin can reassign. No rider reject flow.
8. Min order ৳100. Enforced by `check (subtotal >= 100)` on `orders` AND client.
9. Price snapshot on order. `order_items.name` + `order_items.price` copied at order time.
10. Wallet balance never below ৳0. Enforced by `check (balance >= 0)` on `wallets`.

---

## Auth Flow

Single `/login` → Supabase Auth → middleware reads `profiles.role` → redirect to portal.

```
/login
  → Supabase Auth (email + password)
  → read profiles.role
  → customer          → /(customer)/home
  → restaurant_owner  → /(vendor)/dashboard
  → rider             → /(rider)/dashboard
  → admin             → /(admin)/dashboard
```

Signup rules:
- **Customer** — `is_approved = true` immediately → `/home`
- **Restaurant owner** — `is_approved = false` → `/pending` until admin approves
- **Rider** — `is_approved = false` → `/pending` until admin approves
- **Admin** — no public signup. Create via Supabase Dashboard → set role + `is_approved = true` manually.

Role passed at signup via metadata → picked up by `handle_new_user()` DB trigger:
```typescript
await supabase.auth.signUp({
  email,
  password,
  options: {
    data: { role, full_name, phone }
  }
})
```

`src/proxy.ts` runs on every request. Reads role, enforces portal boundaries, handles suspended/pending:
```typescript
const ROLE_HOME = {
  customer:          '/home',
  restaurant_owner:  '/vendor/dashboard',
  rider:             '/rider/dashboard',
  admin:             '/admin/dashboard',
}
// Suspended → /suspended
// Unapproved owners/riders → /pending
// Wrong portal → redirect to correct one
```

---

## Layout Architecture

**Vendor / Rider / Admin** use shared dashboard shell:
- `src/components/layout/DashboardLayout.tsx` — client shell (sidebar + topbar + content)
- `src/components/layout/Sidebar.tsx` — pink sidebar, collapsible desktop, Sheet drawer mobile, bottom tab bar mobile
- `src/components/layout/navItems.tsx` — nav item configs for each portal
- Each portal layout (`(vendor)/layout.tsx`, etc.) fetches user server-side, passes props to `DashboardLayout`

**Customer** uses top navbar (Phase 3).

Sidebar behavior:
- Desktop (lg+): 240px expanded, 64px collapsed, toggle button
- Mobile: hamburger → Sheet drawer (left) + bottom tab bar (fixed)
- Pink `#D70F64` background, white text/icons, active = white bg + pink text
- Collapse toggle is a floating button on the sidebar edge

Content area: `bg-[#F5F5F5]`, max-w-[1280px], padding 24px, `pb-20 lg:pb-6` for mobile tab bar.

---

## Folder Structure

```
src/
├── app/
│   ├── (customer)/
│   │   ├── home/page.tsx
│   │   ├── restaurant/[id]/page.tsx
│   │   ├── cart/page.tsx
│   │   ├── checkout/page.tsx
│   │   ├── orders/page.tsx
│   │   ├── track/[orderId]/page.tsx
│   │   └── wallet/page.tsx
│   ├── (vendor)/
│   │   ├── layout.tsx                  ✅ role guard + DashboardLayout
│   │   └── vendor/
│   │       ├── dashboard/page.tsx      ✅
│   │       ├── menu/page.tsx           ✅ + MenuClient.tsx
│   │       ├── orders/page.tsx         ✅ (static, Realtime in Phase 4)
│   │       └── profile/page.tsx        ✅ + ProfileForm.tsx
│   ├── (rider)/
│   │   ├── layout.tsx                  ✅ role guard + DashboardLayout
│   │   └── rider/
│   │       ├── dashboard/page.tsx      stub
│   │       ├── navigate/[orderId]/page.tsx
│   │       └── earnings/page.tsx       stub
│   ├── (admin)/
│   │   ├── layout.tsx                  ✅ role guard + DashboardLayout
│   │   └── admin/
│   │       ├── dashboard/page.tsx      stub
│   │       ├── restaurants/page.tsx
│   │       ├── riders/page.tsx
│   │       ├── users/page.tsx
│   │       ├── orders/page.tsx
│   │       ├── reports/page.tsx
│   │       └── payouts/page.tsx
│   ├── login/page.tsx                  ✅
│   ├── signup/page.tsx                 ✅
│   ├── pending/page.tsx                ✅
│   └── suspended/page.tsx              ✅
├── components/
│   ├── layout/
│   │   ├── DashboardLayout.tsx         ✅ shared shell
│   │   ├── Sidebar.tsx                 ✅ DesktopSidebar, MobileSidebar, MobileTabBar
│   │   └── navItems.tsx                ✅ vendor/rider/admin nav configs
│   ├── ui/                             shadcn: button, sheet, tooltip
│   └── shared/
│       ├── OrderCard.tsx
│       ├── ReportModal.tsx
│       └── WalletTopUpModal.tsx
├── lib/
│   ├── supabase/
│   │   ├── client.ts                   ✅ createBrowserClient
│   │   ├── server.ts                   ✅ createServerClient (async cookies)
│   │   └── middleware.ts               ✅ updateSession for proxy
│   ├── actions/
│   │   ├── auth.ts                     ✅ signIn, signUp, signOut
│   │   └── vendor.ts                   ✅ upsertRestaurant, menu CRUD, toggleOpen
│   ├── maps/
│   │   └── google.ts
│   └── utils/
│       ├── payment.ts
│       └── format.ts
├── types/
│   ├── database.types.ts               ✅ generated from Supabase
│   ├── order.ts
│   ├── payment.ts
│   └── report.ts
└── hooks/
    ├── useRealtimeOrder.ts
    ├── useRiderLocation.ts
    └── useWallet.ts
```

---

## Database Tables

| Table | Purpose |
|---|---|
| `profiles` | Extends auth.users — role, approval, suspension |
| `restaurants` | Restaurant listings, location, approval status |
| `menu_items` | Menu CRUD per restaurant |
| `addresses` | Customer saved delivery addresses |
| `orders` | Order lifecycle, links customer + restaurant + rider |
| `order_items` | Line items with price snapshot |
| `wallets` | One row per user, current balance |
| `wallet_topups` | Top-up log (dummy card) |
| `transactions` | One per order — holds payment while in-flight |
| `payouts` | Disbursements to restaurant + rider on delivery |
| `platform_earnings` | Platform commission log |
| `reports` | Filed complaints — order-scoped, one per reporter |
| `reviews` | Post-delivery star rating + comment |
| `rider_locations` | One row per rider, updated in-place every ~5s |

Schema file: `supabase/schema.sql` — run once in Supabase SQL Editor.

---

## Payment Business Rules

```
Commission rates:
  PLATFORM_ORDER_CUT     = 15%  (from restaurant)
  PLATFORM_DELIVERY_CUT  = 10%  (from rider)
  DELIVERY_FEE           = ৳40  (charged to customer, fixed)
  MIN_ORDER_VALUE        = ৳100

Example — ৳500 order:
  Customer pays:        ৳540  (৳500 + ৳40 delivery)
  Restaurant receives:  ৳425  (৳500 − 15%)
  Rider receives:       ৳36   (৳40 − 10%)
  Platform keeps:       ৳79   (৳75 + ৳4)
```

Payment utility (`src/lib/utils/payment.ts`):
```typescript
export const PLATFORM_ORDER_CUT    = 0.15;
export const PLATFORM_DELIVERY_CUT = 0.10;
export const DELIVERY_FEE          = 40;
export const MIN_ORDER_VALUE       = 100;

export function calculatePayouts(subtotal: number) {
  const orderCommission    = +(subtotal * PLATFORM_ORDER_CUT).toFixed(2);
  const deliveryCommission = +(DELIVERY_FEE * PLATFORM_DELIVERY_CUT).toFixed(2);
  return {
    customerPays:        +(subtotal + DELIVERY_FEE).toFixed(2),
    restaurantReceives:  +(subtotal - orderCommission).toFixed(2),
    riderReceives:       +(DELIVERY_FEE - deliveryCommission).toFixed(2),
    platformEarns:       +(orderCommission + deliveryCommission).toFixed(2),
    orderCommission,
    deliveryCommission,
  };
}
```

Order status flow:
```
pending_payment → paid → accepted → preparing → ready_for_pickup → out_for_delivery → delivered
                                                                                         ↓
                                                                               triggers payout Edge Function
Any status → cancelled (admin only, or payment failure)
cancelled  → triggers wallet refund
```

Payout via Edge Function `release-payout` on `order.status = 'delivered'`:
1. Reads `payout_summary` view
2. Inserts 2 rows into `payouts` (restaurant + rider)
3. Inserts 1 row into `platform_earnings`
4. Updates `transactions.status` → `'released'`

---

## Mock Wallet Rules

1. Top-up with dummy card — any 16-digit number, any future expiry, any CVV
2. Min top-up: ৳100
3. Balance floor: ৳0 (DB constraint)
4. Order placed → deduct `total_amount` from `wallets.balance`
5. Order cancelled → refund `total_amount` to `wallets.balance`
6. Delivery confirmed → no wallet change (Edge Function logs payout only)

---

## Report System Rules

1. Reports tied to specific order
2. Only when `order.status = 'delivered'` or `'cancelled'`
3. One report per order per reporter (unique constraint)
4. Customer can report: restaurant OR rider
5. Restaurant can report: rider OR customer
6. Auto-suspend: 5+ reports against same target in 7 days → `profiles.is_suspended = true` (DB trigger)
7. Admin actions: dismiss · warn · suspend · ban · trigger refund
8. Description max 500 chars
9. No photo upload

---

## Google Maps Integration

| Component | API | Purpose |
|---|---|---|
| `RestaurantMap.tsx` | Maps JS + Places | Restaurant pins near customer |
| `checkout/page.tsx` | Places Autocomplete | Delivery address picker |
| `TrackingMap.tsx` | Maps JS + Realtime | Customer sees rider dot live |
| `RiderNavigateMap.tsx` | Directions API | Rider route: restaurant → customer |
| `AdminOrdersMap.tsx` | Maps JS | All active orders on one map |

```typescript
// src/lib/maps/google.ts
export const MAPS_CONFIG = {
  apiKey: process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY!,
  libraries: ['places', 'geometry'] as const,
  defaultCenter: { lat: 23.8103, lng: 90.4125 },  // Dhaka
  defaultZoom: 13,
};
```

## Supabase Realtime Channels

| Channel | Table | Event | Consumer |
|---|---|---|---|
| `order:{orderId}` | orders | UPDATE | Customer tracking, vendor dashboard |
| `rider-location:{orderId}` | rider_locations | UPDATE | Customer TrackingMap |
| `vendor-orders:{restaurantId}` | orders | INSERT | Vendor new order alert |
| `rider-assignments` | orders | UPDATE (rider_id set) | Rider dashboard |

---

## Environment Variables (`.env.local`)

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=          # server only — never expose to browser

NEXT_PUBLIC_GOOGLE_MAPS_KEY=        # restrict to your domain in GCP console

NEXT_PUBLIC_APP_URL=http://localhost:3000
NEXT_PUBLIC_DELIVERY_FEE=40
NEXT_PUBLIC_MIN_ORDER=100
NEXT_PUBLIC_PLATFORM_ORDER_CUT=0.15
NEXT_PUBLIC_PLATFORM_DELIVERY_CUT=0.10
```

---

## Backend Architecture

No separate Express/FastAPI/NestJS. Everything via:

| Layer | Technology | Used for |
|---|---|---|
| Read | Next.js server components | `async page.tsx` queries Supabase directly |
| Write | Next.js server actions (`'use server'`) | Place order, file report, top up wallet |
| Financial | Supabase Edge Functions | Release payout, wallet deduct, refund |
| Auth | Supabase Auth | Signup, login, sessions, JWT |
| Real-time | Supabase Realtime | Live order status, rider location |
| Access control | Supabase RLS | Who can read/write — at DB level |

---

## Phase Build Order

```
Phase 1 — Foundation                          ✅ DONE
  [x] Run supabase/schema.sql in SQL Editor
  [x] Supabase client + server helpers (src/lib/supabase/)
  [x] src/proxy.ts (role-based routing)
  [x] src/lib/actions/auth.ts (signIn, signUp, signOut)
  [x] /login + /signup pages (role selector dropdown)
  [x] /pending + /suspended pages
  [x] Auth flow working, trigger creates profile + wallet on signup

Phase 2 — Restaurant Portal                   ✅ DONE
  [x] Sidebar layout system (DashboardLayout + Sidebar + navItems)
  [x] (vendor)/layout.tsx — role guard
  [x] /vendor/profile — restaurant upsert form
  [x] /vendor/menu — full CRUD, availability toggle
  [x] /vendor/dashboard — stats + recent orders + open/closed toggle
  [x] /vendor/orders — static order list (active/history split)
  [x] (rider)/layout.tsx + (admin)/layout.tsx stubs

Phase 3 — Customer App + Maps                 ← NEXT
  [ ] /home — restaurant list + Google Maps pins
  [ ] Address picker with Places Autocomplete
  [ ] /restaurant/[id] — menu + add to cart (local state)
  [ ] /cart → /checkout — wallet payment
  [ ] Order confirmation page

Phase 4 — Order Lifecycle + Rider
  [ ] /vendor/orders — Realtime incoming orders, accept/mark ready
  [ ] /rider/dashboard — available orders nearby on map
  [ ] Rider accepts → /rider/navigate/[id] with Directions API
  [ ] Rider marks delivered → payout Edge Function fires
  [ ] /track/[orderId] — customer live tracking with Realtime

Phase 5 — Reports, Reviews, Admin
  [ ] ReportModal — post-delivery, tied to order
  [ ] Auto-suspend DB trigger (already in schema)
  [ ] /admin/reports — queue + dismiss/warn/suspend/ban actions
  [ ] Reviews after delivery
  [ ] /admin/dashboard — stats, all-orders map, user management
  [ ] /admin/restaurants + /admin/riders — approval flows

Phase 6 — Polish
  [ ] Mobile responsive (customer portal priority)
  [ ] Loading skeletons + error boundaries
  [ ] README with local setup + deploy instructions
```

---

## Quick Reference — Key Files per Feature

| Feature | Files |
|---|---|
| New user signs up | `signup/page.tsx` → Supabase trigger auto-creates profile + wallet |
| Login + role redirect | `proxy.ts` reads `profiles.role` |
| Vendor restaurant setup | `vendor/profile/ProfileForm.tsx` → `lib/actions/vendor.ts#upsertRestaurant` |
| Vendor menu CRUD | `vendor/menu/MenuClient.tsx` → `lib/actions/vendor.ts` |
| Customer places order | `checkout/page.tsx` → `lib/actions/orders.ts` → deducts wallet → creates order + transaction |
| Vendor accepts order | `(vendor)/orders/page.tsx` → server action updates status |
| Rider picks up | `(rider)/dashboard/page.tsx` → updates status + posts to `rider_locations` |
| Live tracking | `TrackingMap.tsx` + `useRiderLocation.ts` → Realtime on `rider_locations` |
| Payout on delivery | Edge Function `release-payout` → `payout_summary` view → `payouts` + `platform_earnings` |
| File report | `ReportModal.tsx` → `lib/actions/reports.ts` → DB trigger checks threshold |
| Top up wallet | `WalletTopUpModal.tsx` → `lib/actions/wallet.ts` → `wallet_topups` + `wallets.balance` |
| Admin suspends user | `(admin)/reports/page.tsx` → server action sets `profiles.is_suspended = true` |
| Admin approves vendor | `(admin)/restaurants/page.tsx` → sets `restaurants.is_approved` + `profiles.is_approved` |

---

## Known Issues / Notes

- Proxy does DB round-trip on every request (Supabase `profiles` query). Acceptable for varsity scope.
- `database.types.ts` is UTF-16 encoded — read with `iconv -f utf-16 -t utf-8` in bash.
- Sidebar collapse state is local (resets on navigate). Acceptable for now.
- Admin portal pages are stubs — built in Phase 5.

---

## What NOT To Do

- No separate backend server. Use server actions + Edge Functions.
- No `getServerSideProps`. Use App Router `async` server components.
- No rider GPS in `orders`. Use `rider_locations` (single row per rider, updated in-place).
- No Directions API on every GPS ping. Recalculate only when rider is 50m+ off-route.
- No skip price snapshots in `order_items`. Menu prices can change after order placed.
- No payout Edge Function call from client. Must be server-side only.
- No spend cap skipped in Google Cloud Console.
- Don't let Supabase project go inactive 7+ days on free tier — it pauses.
