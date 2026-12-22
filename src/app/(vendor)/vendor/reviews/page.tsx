import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'

function Stars({ rating }: { rating: number }) {
  return (
    <span className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((s) => (
        <span key={s} style={{ color: s <= rating ? '#F59E0B' : '#D1D5DB' }}>★</span>
      ))}
    </span>
  )
}

export default async function VendorReviewsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: restaurant } = await supabase
    .from('restaurants')
    .select('id, name, avg_rating, total_reviews')
    .eq('owner_id', user.id)
    .single()

  if (!restaurant) {
    return (
      <div className="text-center py-16 text-gray-400">
        <p className="text-4xl mb-3">🍽️</p>
        <p className="text-sm">Set up your restaurant first.</p>
      </div>
    )
  }

  const { data: reviews } = await supabase
    .from('reviews')
    .select('id, rating, comment, created_at, customer_id')
    .eq('restaurant_id', restaurant.id)
    .order('created_at', { ascending: false })

  // Fetch reviewer names
  const customerIds = [...new Set((reviews ?? []).map(r => r.customer_id))]
  const { data: profiles } = customerIds.length
    ? await supabase.from('public_profiles').select('id, full_name').in('id', customerIds)
    : { data: [] }
  const nameMap: Record<string, string> = {}
  for (const p of profiles ?? []) nameMap[p.id] = p.full_name

  const ratingCounts = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: (reviews ?? []).filter(r => r.rating === star).length,
  }))

  return (
    <div className="space-y-6 max-w-2xl">
      <h1 className="text-2xl font-bold text-gray-900">Customer Reviews</h1>

      {/* Summary card */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 flex gap-8 items-center">
        <div className="text-center">
          <p className="text-5xl font-bold text-gray-900">
            {restaurant.avg_rating ? restaurant.avg_rating.toFixed(1) : '—'}
          </p>
          <div className="flex justify-center mt-1">
            <Stars rating={Math.round(restaurant.avg_rating ?? 0)} />
          </div>
          <p className="text-xs text-gray-400 mt-1">{restaurant.total_reviews} reviews</p>
        </div>
        <div className="flex-1 space-y-1.5">
          {ratingCounts.map(({ star, count }) => {
            const pct = restaurant.total_reviews ? Math.round((count / restaurant.total_reviews) * 100) : 0
            return (
              <div key={star} className="flex items-center gap-2 text-xs text-gray-600">
                <span className="w-4 text-right">{star}</span>
                <span className="text-yellow-400">★</span>
                <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full bg-yellow-400"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <span className="w-6 text-right text-gray-400">{count}</span>
              </div>
            )
          })}
        </div>
      </div>

      {/* Review list */}
      {!reviews || reviews.length === 0 ? (
        <div className="text-center py-12 text-gray-400">
          <p className="text-3xl mb-2">⭐</p>
          <p className="text-sm">No reviews yet. They&apos;ll appear here after delivery.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {reviews.map((review) => (
            <div key={review.id} className="bg-white rounded-xl border border-gray-100 p-4 shadow-sm">
              <div className="flex items-start justify-between gap-3 mb-2">
                <div>
                  <p className="font-medium text-gray-800 text-sm">
                    {nameMap[review.customer_id] ?? 'Customer'}
                  </p>
                  <p className="text-xs text-gray-400">
                    {new Date(review.created_at).toLocaleDateString('en-GB', {
                      day: 'numeric', month: 'short', year: 'numeric',
                    })}
                  </p>
                </div>
                <Stars rating={review.rating} />
              </div>
              {review.comment && (
                <p className="text-sm text-gray-600 leading-relaxed">{review.comment}</p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
