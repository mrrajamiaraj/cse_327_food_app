# Food Lagbe

[![CI](https://github.com/mrrajamiaraj/cse_327_food_app/actions/workflows/ci.yml/badge.svg)](https://github.com/mrrajamiaraj/cse_327_food_app/actions/workflows/ci.yml)

A food delivery web app with four portals: customer, restaurant, rider and admin. Customers order from nearby restaurants and follow the rider on a live map; the payment is held until delivery, then split between the restaurant, the rider and the platform. Built for CSE 327 (Software Engineering) at North South University, inspired by Foodpanda Bangladesh. All payments are simulated.

```mermaid
flowchart LR
    C[Customer] -->|place_order| DB[(Supabase Postgres)]
    V[Restaurant] -->|advance_order| DB
    R[Rider] -->|accept and complete| DB
    A[Admin] -->|approve, suspend| DB
    DB -->|Realtime: orders, rider position| C
    DB -->|Realtime| V
```

Prices, balances and payouts are worked out inside Postgres functions, never in the browser. Each one either finishes completely or changes nothing, and row level security stops anyone from editing those tables directly.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16.2 (App Router) + TypeScript |
| Styling | Tailwind CSS v4 + shadcn/ui |
| Database | Supabase (PostgreSQL) |
| Auth | Supabase Auth |
| Realtime | Supabase Realtime |
| Maps | Google Maps JS API + Places API + Directions API |
| AI Chatbot | OpenAI GPT-4o-mini (tool use) |
| Charts | Recharts |
| Font | Lexend (Google Fonts) |
| Hosting | Vercel |

---

## Local Setup

### Prerequisites

- Node.js 22.18 or newer
- A Supabase project (free tier works)
- Google Maps API key with Maps JS, Places, and Directions APIs enabled
- OpenAI API key (for customer chatbot)

### 1. Clone and install

```bash
git clone https://github.com/mrrajamiaraj/cse_327_food_app.git
cd cse_327_food_app
npm install
```

### 2. Environment variables

Create `.env.local` in the project root:

```bash
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key

# Google Maps (restrict to your domain in GCP Console)
NEXT_PUBLIC_GOOGLE_MAPS_KEY=your-google-maps-api-key

# OpenAI (for AI chatbot)
OPENAI_API_KEY=sk-...
```

### 3. Database setup

Run all of `schema.sql` in the Supabase SQL Editor on a **new, empty project**. It creates the tables, access rules, triggers and functions. Then, in the dashboard:

1. **Database → Publications:** add `orders` and `rider_locations` to `supabase_realtime` for live updates.
2. **Storage:** create a public bucket named `avatars` for profile pictures.

If you have a database from before December 2026, the app now needs the functions in section 9 of the file, so compare the two before updating.

Key tables:
- `profiles` — extends auth.users (role, approval, suspension)
- `restaurants` — restaurant listings and location
- `menu_items` — per-restaurant menu
- `orders` + `order_items` — order lifecycle with price snapshot
- `wallets` + `wallet_topups` — mock wallet system
- `transactions` + `payouts` + `platform_earnings` — payment flow
- `rider_locations` — live rider GPS (one row per rider, updated in-place)
- `reviews` — post-delivery star ratings
- `reports` — complaint system with auto-suspend trigger
- `cashouts` — rider/vendor cashout records

### 4. Create an admin account

Admin accounts cannot be created via the signup page. Create one manually:

1. Go to your Supabase Dashboard → **Authentication → Users**
2. Click **Add user** → enter email + password
3. Go to **Table Editor → profiles**
4. Find the new user row, set:
   - `role` → `admin`
   - `is_approved` → `true`

### 5. Run the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Portals & Features

### 🧑‍💼 Customer Portal (`/home`)

**Authentication**
- Sign up as Customer — approved instantly
- Sign in → redirected to `/home`
- Suspended accounts → `/suspended`

**Home Page**
- Google Maps showing nearby restaurant pins
- Search restaurants by name or cuisine type
- Search food items by dish name (e.g. "kacchi biryani") — finds restaurants serving that dish with relevance ranking
- Restaurant cards with open/closed status, rating, delivery fee
- "See Reviews" button on each restaurant card (modal with all reviews)

**Restaurant Page**
- Full menu with categories
- Search menu items within the restaurant
- Add to cart / adjust quantity
- Restaurant info, rating, open hours

**Cart**
- View and modify cart items
- Minimum order ৳100 enforced
- Clear cart option

**Checkout**
- Google Places Autocomplete for delivery address
- Address picker with map pin
- Wallet balance check before placing order
- Order confirmation with order ID

**Orders**
- List of all orders (active + history)
- Order status badge
- Live tracking button for active orders
- "Leave a Review" button for delivered orders (one review per order)
- Report button for delivered/cancelled orders

**Live Order Tracking**
- Real-time map showing rider location via Supabase Realtime
- Order status timeline
- Rider info display

**Wallet**
- Current balance
- Top up with dummy card (any 16-digit number, any future expiry, any CVV)
- Minimum top-up: ৳100
- Transaction history

**Profile**
- Update name, phone, profile picture
- Avatar upload stored in Supabase Storage

**AI Chatbot** (floating button, bottom-right corner)
- Powered by OpenAI GPT-4o-mini with tool use
- Answers: order status, tracking info, wallet balance, restaurant search, dish search, order help
- Food search uses keyword matching + relevance ranking (partial name search works)
- Does not place orders — directs user to the app UI for actions

---

### 🏪 Vendor Portal (`/vendor/dashboard`)

**Authentication**
- Sign up as Restaurant Owner → account pending until admin approves
- Approved owners get full dashboard access

**Dashboard**
- Stats: total orders, delivered revenue, menu item count, average rating
- Available cashout balance (total payouts minus previous cashouts)
- Cashout button — mock bank card withdrawal
- Analytics charts:
  - Revenue trend — area chart, last 30 days
  - Order status breakdown — donut chart
  - Peak hours — bar chart (orders by hour of day)
  - Peak days — bar chart (orders by day of week)
  - Top selling menu items — horizontal bar chart by quantity sold
- Recent orders list

**Restaurant Profile**
- Set restaurant name, description, address
- Google Maps location picker (drag pin)
- Upload cover image
- Set cuisine types
- Set opening/closing hours
- Toggle open/closed status (live)

**Menu Management**
- Add / edit / delete menu items
- Set name, description, price, category, image URL
- Toggle item availability on/off

**Orders**
- Active orders tab: paid → accept → mark preparing → mark ready for pickup
- Order history tab with all past orders
- Real-time incoming order notifications via Supabase Realtime

**Reviews**
- View all customer reviews for your restaurant
- Summary: average rating + rating distribution bar (5★ to 1★)
- Individual review cards with reviewer name, date, star rating, comment

---

### 🛵 Rider Portal (`/rider/dashboard`)

**Authentication**
- Sign up as Rider → account pending until admin approves

**Dashboard**
- Available orders list (orders with `ready_for_pickup` status)
- Accept order button → navigates to active delivery page
- Real-time new assignment notifications

**Navigate — Active Delivery (`/rider/navigate/[orderId]`)**
- Google Maps with Directions API: turn-by-turn route from restaurant to customer
- Pickup address (restaurant) and delivery address (customer)
- Order items list with special instructions
- Earnings for this delivery shown upfront
- Order status timeline (animated dot timeline)
- "Mark as Delivered" button (triggers payout release)

**Earnings**
- Available balance to cashout
- Cashout to mock bank card (min ৳100)
- Daily / Weekly / Monthly tab filter
- Period stats: trip count + earnings total
- Earnings breakdown: delivery pay vs platform cut deducted
- All-time totals
- Filtered payout history list

**Order History**
- Fulfilled deliveries: restaurant, date, duration, item count, earnings
- Cancelled orders list
- Summary stats: total fulfilled, cancelled, total earned

**Profile**
- Update full name, phone number, profile picture

---

### 👑 Admin Portal (`/admin/dashboard`)

**Authentication**
- No public signup — created manually via Supabase Dashboard
- Must have `role = admin` and `is_approved = true` in profiles table

**Dashboard**
- Platform-wide stats: restaurants, riders, customers, orders, total platform earnings
- Analytics charts:
  - GMV trend — area chart, last 30 days (delivered order revenue)
  - Platform earnings trend — area chart, last 30 days
  - Order status breakdown — donut chart
  - User role breakdown — donut chart (customer/vendor/rider split)
  - New user signups — bar chart, last 30 days
  - Platform peak hours — bar chart
  - Platform peak days — bar chart
- Pending reports list (quick view)
- Recent orders list (quick view)

**Restaurants (`/admin/restaurants`)**
- List all restaurants with approval status
- Approve pending restaurant applications
- View restaurant details

**Riders (`/admin/riders`)**
- List all riders with approval status
- Approve pending rider applications
- Suspend / unsuspend rider accounts

**Users (`/admin/users`)**
- List all customer accounts
- Suspend / unsuspend accounts

**Orders (`/admin/orders`)**
- All platform orders with status filters
- Order details, amounts, customer and restaurant info

**Reports (`/admin/reports`)**
- Pending reports queue
- Report details: reporter, target, reason, description, order reference
- Actions: Dismiss / Warn (sends warning message) / Suspend / Ban

**Payouts (`/admin/payouts`)**
- All payout records across platform
- Filter by recipient type (restaurant / rider)
- Gross amount, platform cut, net amount, date

---

## Payment & Business Rules

```
Commission rates:
  PLATFORM_ORDER_CUT     = 15%  (deducted from restaurant payout)
  PLATFORM_DELIVERY_CUT  = 10%  (deducted from rider payout)
  DELIVERY_FEE           = ৳40  (charged to customer, fixed)
  MIN_ORDER_VALUE        = ৳100

Example — ৳500 order:
  Customer pays:        ৳540  (৳500 + ৳40 delivery)
  Restaurant receives:  ৳425  (৳500 − 15%)
  Rider receives:       ৳36   (৳40 − 10%)
  Platform keeps:       ৳79   (৳75 commission + ৳4 delivery cut)
```

**Order status flow:**
```
pending_payment → paid → accepted → preparing → ready_for_pickup → out_for_delivery → delivered
                                                                                         ↓
                                                                               payouts released
```

**Wallet rules:**
- Top up with dummy card — any 16-digit number, any future expiry, any CVV
- Top-ups from ৳100 to ৳100,000
- Balance can never go below ৳0 (DB constraint)
- Placing order deducts the total, which the database calculates from the menu

**Cashout rules (rider & vendor):**
- Minimum cashout: ৳100
- Available balance = sum of all payouts received − sum of all previous cashouts
- Mock card — any card details accepted
- Logged to `cashouts` table

**Auto-suspend trigger:**
- 5 or more reports against the same target within 7 days → account automatically suspended
- Implemented as a Postgres trigger on the `reports` table

---

## Project Structure

```
src/
├── app/
│   ├── (customer)/          # Customer portal
│   │   ├── home/            # Restaurant listing + map + search
│   │   ├── restaurant/[id]/ # Menu + add to cart + menu search
│   │   ├── cart/            # Cart management
│   │   ├── checkout/        # Address picker + wallet payment
│   │   ├── orders/          # Order history + review + report
│   │   ├── track/[orderId]/ # Live tracking map
│   │   ├── wallet/          # Balance + top-up + history
│   │   └── profile/         # Profile edit + avatar
│   ├── (vendor)/            # Vendor portal
│   │   └── vendor/
│   │       ├── dashboard/   # Stats + analytics + cashout
│   │       ├── menu/        # Menu CRUD
│   │       ├── orders/      # Incoming + history
│   │       ├── profile/     # Restaurant setup + map
│   │       └── reviews/     # Received customer reviews
│   ├── (rider)/             # Rider portal
│   │   └── rider/
│   │       ├── dashboard/   # Available orders
│   │       ├── navigate/    # Active delivery + directions map
│   │       ├── earnings/    # Payouts + cashout + tabs
│   │       ├── history/     # Delivery history
│   │       └── profile/     # Profile edit
│   ├── (admin)/             # Admin portal
│   │   └── admin/
│   │       ├── dashboard/   # Platform analytics
│   │       ├── restaurants/ # Approval management
│   │       ├── riders/      # Rider management
│   │       ├── users/       # Customer management
│   │       ├── orders/      # All platform orders
│   │       ├── reports/     # Report queue + actions
│   │       └── payouts/     # Payout records
│   ├── api/
│   │   ├── chat/            # AI chatbot endpoint (OpenAI tool use)
│   │   └── search-food/     # Menu item search endpoint
│   ├── login/
│   ├── signup/
│   ├── pending/             # Awaiting admin approval
│   └── suspended/           # Suspended account page
├── components/
│   ├── layout/
│   │   ├── Sidebar.tsx      # Collapsible sidebar for vendor/rider/admin
│   │   ├── CustomerNav.tsx  # Sticky top navbar for customers
│   │   └── navItems.tsx     # Nav config per portal
│   ├── maps/
│   │   ├── RestaurantMap.tsx        # Home page restaurant pins
│   │   ├── TrackingMap.tsx          # Customer live tracking
│   │   ├── RiderNavigateMap.tsx     # Rider directions map
│   │   └── AddressAutocomplete.tsx  # Checkout address picker
│   └── shared/
│       ├── ChatWidget.tsx           # Floating AI chatbot
│       ├── CashoutModal.tsx         # Mock bank cashout form
│       ├── ReviewModal.tsx          # Leave a review form
│       ├── ReportModal.tsx          # File a complaint form
│       └── RestaurantReviewsModal.tsx # View restaurant reviews
├── lib/
│   ├── supabase/            # Browser client, server client, middleware helper
│   └── actions/             # Server actions:
│       ├── auth.ts          # signIn, signUp, signOut
│       ├── orders.ts        # placeOrder
│       ├── vendor.ts        # upsertRestaurant, menu CRUD, toggleOpen
│       ├── rider.ts         # acceptOrder, markDelivered, updateVendorOrderStatus
│       ├── admin.ts         # approveRestaurant, approveRider, suspendUser
│       ├── reviews.ts       # submitReview
│       ├── reports.ts       # fileReport, dismissReport, warnUser
│       ├── customer.ts      # updateProfile
│       ├── wallet.ts        # topUpWallet
│       ├── cashout.ts       # requestCashout
│       └── warning.ts       # adminWarning
└── types/
    └── database.types.ts    # Auto-generated Supabase types
```

---

## Deployment (Vercel)

1. Push code to a GitHub repository
2. Go to [vercel.com](https://vercel.com) → Import project
3. Select the repository
4. Add all environment variables from `.env.local` in the Vercel dashboard
5. Deploy

**Important after deploy:**
- Restrict your Google Maps API key to your Vercel domain in GCP Console
- Add your Vercel domain to Supabase → Authentication → URL Configuration → Allowed Redirect URLs
- Keep Supabase project active — free tier pauses after 7 days of inactivity

---

## Tests

```bash
npm test          # 22 tests
npm run typecheck
```

The tests load the real `schema.sql` into an in-memory Postgres and call it as signed-in users with row level security on. They cover tampered prices, bad quantities, two riders taking one order, double payouts, over-large cash-outs and self-promotion to admin.

---

## Known Limitations

- Orders cannot be cancelled or refunded from the app yet
- Profile rows, including phone numbers, are readable by anyone; hide `phone` behind a function before real use

- No real payment gateway — wallet top-up and cashout use mock card details
- No SMS or email notifications — all updates are in-app or via Realtime
- Sidebar collapse state resets on navigation (React local state, not persisted)
- Chat history resets on page refresh (session memory only, not stored in DB)
- No rider reassignment UI — only admin can reassign, done directly in DB
- No photo upload on reports (text description only)
- Directions API route recalculates on page load only (not every GPS ping)

---

## Author

Maintained by [Md. Raja Mia Raj](https://github.com/mrrajamiaraj). The commit history lists everyone who contributed.
