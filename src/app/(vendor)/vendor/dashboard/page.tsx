import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { toggleRestaurantOpen } from '@/lib/actions/vendor'
import AdminWarningBanner from '@/components/shared/AdminWarningBanner'
import CashoutModal from '@/components/shared/CashoutModal'
import VendorAnalytics from './VendorAnalytics'

export default async function VendorDashboardPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { data: profile } = await supabase
    .from('profiles')
    .select('admin_warning')
    .eq('id', user!.id)
    .single()

  const { data: restaurant } = await supabase
    .from('restaurants')
    .select('*')
    .eq('owner_id', user!.id)
    .single()

  const { data: orders } = restaurant
    ? await supabase
        .from('orders')
        .select('id, status, total_amount, created_at')
        .eq('restaurant_id', restaurant.id)
        .order('created_at', { ascending: false })
        .limit(5)
    : { data: [] }

  const { count: totalOrders } = restaurant
    ? await supabase
        .from('orders')
        .select('*', { count: 'exact', head: true })
        .eq('restaurant_id', restaurant.id)
    : { count: 0 }

  const { data: revenueRows } = restaurant
    ? await supabase
        .from('orders')
        .select('total_amount')
        .eq('restaurant_id', restaurant.id)
        .eq('status', 'delivered')
    : { data: [] }

  const revenue = (revenueRows ?? []).reduce(
    (sum, o) => sum + o.total_amount,
    0
  )

  // Available cashout balance
  const { data: vendorPayouts } = await supabase
    .from('payouts')
    .select('net_amount')
    .eq('recipient_id', user!.id)
    .eq('recipient_type', 'restaurant')

  const { data: vendorCashouts } = await supabase
    .from('cashouts')
    .select('amount')
    .eq('recipient_id', user!.id)
    .eq('status', 'completed')

  const totalEarned = (vendorPayouts ?? []).reduce((s, p) => s + p.net_amount, 0)
  const totalCashedOut = (vendorCashouts ?? []).reduce((s, c) => s + Number(c.amount), 0)
  const availableBalance = Math.max(0, totalEarned - totalCashedOut)

  const { count: menuCount } = restaurant
    ? await supabase
        .from('menu_items')
        .select('*', { count: 'exact', head: true })
        .eq('restaurant_id', restaurant.id)
    : { count: 0 }

  // Analytics data
  const { data: allOrders } = restaurant
    ? await supabase
        .from('orders')
        .select('id, status, total_amount, subtotal, created_at')
        .eq('restaurant_id', restaurant.id)
    : { data: [] }

  const { data: orderItems } = restaurant
    ? await supabase
        .from('order_items')
        .select('name, quantity, price, order_id, orders!inner(restaurant_id, status)')
        .eq('orders.restaurant_id', restaurant.id)
        .eq('orders.status', 'delivered')
    : { data: [] }

  if (!restaurant) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center gap-4">
        <div className="text-5xl">🍽️</div>
        <h1 className="text-2xl font-bold text-gray-800">Set up your restaurant</h1>
        <p className="text-gray-500 max-w-sm">
          Complete your restaurant profile to start receiving orders.
        </p>
        <Link
          href="/vendor/profile"
          className="px-6 py-2.5 rounded-lg text-sm font-semibold text-white transition hover:opacity-90"
          style={{ backgroundColor: '#D70F64' }}
        >
          Create Profile
        </Link>
      </div>
    )
  }

  const STATUS_COLORS: Record<string, string> = {
    pending_payment: 'bg-gray-100 text-gray-600',
    paid: 'bg-blue-100 text-blue-700',
    accepted: 'bg-indigo-100 text-indigo-700',
    preparing: 'bg-yellow-100 text-yellow-700',
    ready_for_pickup: 'bg-orange-100 text-orange-700',
    out_for_delivery: 'bg-purple-100 text-purple-700',
    delivered: 'bg-green-100 text-green-700',
    cancelled: 'bg-red-100 text-red-600',
  }

  return (
    <div className="space-y-6">
      {profile?.admin_warning && (
        <AdminWarningBanner message={profile.admin_warning} />
      )}

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{restaurant.name}</h1>
          <p className="text-sm text-gray-500">{restaurant.address}</p>
        </div>
        <form
          action={async () => {
            'use server'
            await toggleRestaurantOpen(restaurant.id, !restaurant.is_open)
          }}
        >
          <button
            type="submit"
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition ${
              restaurant.is_open
                ? 'bg-green-100 text-green-700 hover:bg-green-200'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                restaurant.is_open ? 'bg-green-500' : 'bg-gray-400'
              }`}
            />
            {restaurant.is_open ? 'Open' : 'Closed'}
          </button>
        </form>
      </div>

      {/* Approval badge */}
      {!restaurant.is_approved && (
        <div className="rounded-lg bg-yellow-50 border border-yellow-200 px-4 py-3 text-sm text-yellow-800">
          ⏳ Your restaurant is pending admin approval. You can set up your menu in the meantime.
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Total Orders', value: totalOrders ?? 0 },
          { label: 'Revenue (delivered)', value: `৳${revenue.toFixed(0)}` },
          { label: 'Menu Items', value: menuCount ?? 0 },
          {
            label: 'Avg Rating',
            value: restaurant.avg_rating
              ? `${restaurant.avg_rating.toFixed(1)} ★`
              : '—',
          },
        ].map((stat) => (
          <div
            key={stat.label}
            className="bg-white rounded-xl border border-gray-200 p-4"
          >
            <p className="text-xs text-gray-500 mb-1">{stat.label}</p>
            <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
          </div>
        ))}
      </div>

      {/* Cashout */}
      <div className="bg-white rounded-xl border border-gray-200 p-5 flex items-center justify-between">
        <div>
          <p className="text-xs text-gray-500 mb-0.5">Available to Cashout</p>
          <p className="text-2xl font-bold text-gray-900">৳{availableBalance.toFixed(0)}</p>
          <p className="text-xs text-gray-400 mt-0.5">Total earned minus previous cashouts</p>
        </div>
        <CashoutModal availableBalance={availableBalance} recipientType="restaurant_owner">
          <span className="px-5 py-2.5 rounded-lg text-white text-sm font-semibold hover:opacity-90 transition cursor-pointer" style={{ backgroundColor: '#D70F64' }}>
            Cashout
          </span>
        </CashoutModal>
      </div>

      {/* Analytics */}
      <VendorAnalytics orders={allOrders ?? []} orderItems={orderItems ?? []} />

      {/* Recent orders */}
      <div className="bg-white rounded-xl border border-gray-200">
        <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
          <h2 className="font-semibold text-gray-800">Recent Orders</h2>
          <Link
            href="/vendor/orders"
            className="text-sm font-medium"
            style={{ color: '#D70F64' }}
          >
            View all →
          </Link>
        </div>
        {orders && orders.length > 0 ? (
          <ul className="divide-y divide-gray-100">
            {orders.map((order) => (
              <li key={order.id} className="px-5 py-3 flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-800">
                    #{order.id.slice(0, 8).toUpperCase()}
                  </p>
                  <p className="text-xs text-gray-400">
                    {new Date(order.created_at).toLocaleString()}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-semibold text-gray-700">
                    ৳{order.total_amount}
                  </span>
                  <span
                    className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                      STATUS_COLORS[order.status] ?? 'bg-gray-100 text-gray-600'
                    }`}
                  >
                    {order.status.replace(/_/g, ' ')}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-5 py-8 text-center text-sm text-gray-400">
            No orders yet.
          </p>
        )}
      </div>
    </div>
  )
}
