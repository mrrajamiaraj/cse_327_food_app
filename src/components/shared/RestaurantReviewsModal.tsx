'use client'

import { useRef, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

interface Review {
  id: string
  rating: number
  comment: string | null
  created_at: string
  reviewer_name: string
}

interface Props {
  restaurantId: string
  restaurantName: string
  avgRating: number
  totalReviews: number
  children: React.ReactNode
}

function Stars({ rating, size = 'sm' }: { rating: number; size?: 'sm' | 'lg' }) {
  const sz = size === 'lg' ? 'text-2xl' : 'text-sm'
  return (
    <span className={`flex gap-0.5 ${sz}`}>
      {[1, 2, 3, 4, 5].map((s) => (
        <span key={s} style={{ color: s <= rating ? '#F59E0B' : '#D1D5DB' }}>★</span>
      ))}
    </span>
  )
}

export default function RestaurantReviewsModal({
  restaurantId,
  restaurantName,
  avgRating,
  totalReviews,
  children,
}: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [reviews, setReviews] = useState<Review[] | null>(null)
  const [loading, setLoading] = useState(false)

  async function open() {
    dialogRef.current?.showModal()
    if (reviews !== null) return // already loaded
    setLoading(true)
    const supabase = createClient()
    const { data } = await supabase
      .from('reviews')
      .select('id, rating, comment, created_at, customer_id')
      .eq('restaurant_id', restaurantId)
      .order('created_at', { ascending: false })

    if (!data || data.length === 0) {
      setReviews([])
      setLoading(false)
      return
    }

    const ids = [...new Set(data.map(r => r.customer_id))]
    const { data: profiles } = await supabase
      .from('public_profiles')
      .select('id, full_name')
      .in('id', ids)
    const nameMap: Record<string, string> = {}
    for (const p of profiles ?? []) nameMap[p.id] = p.full_name

    setReviews(
      data.map(r => ({
        id: r.id,
        rating: r.rating,
        comment: r.comment,
        created_at: r.created_at,
        reviewer_name: nameMap[r.customer_id] ?? 'Customer',
      }))
    )
    setLoading(false)
  }

  function close() { dialogRef.current?.close() }

  return (
    <>
      <span onClick={(e) => { e.preventDefault(); open() }} className="cursor-pointer">
        {children}
      </span>

      <dialog
        ref={dialogRef}
        className="fixed inset-0 m-auto rounded-2xl shadow-2xl p-0 w-full max-w-md backdrop:bg-black/40"
        onClick={(e) => { if (e.target === dialogRef.current) close() }}
      >
        <div className="flex flex-col max-h-[80vh]">
          {/* Header */}
          <div className="flex items-center justify-between px-5 pt-5 pb-3 border-b border-gray-100 flex-shrink-0">
            <div>
              <h2 className="font-bold text-gray-900 text-lg">{restaurantName}</h2>
              <div className="flex items-center gap-2 mt-0.5">
                <Stars rating={Math.round(avgRating)} />
                <span className="text-sm font-semibold text-gray-700">{avgRating.toFixed(1)}</span>
                <span className="text-xs text-gray-400">({totalReviews} reviews)</span>
              </div>
            </div>
            <button onClick={close} className="text-gray-400 hover:text-gray-600 text-2xl leading-none flex-shrink-0 ml-3">×</button>
          </div>

          {/* Body */}
          <div className="overflow-y-auto flex-1 px-5 py-4 space-y-3">
            {loading && (
              <div className="text-center py-10 text-gray-400 text-sm">Loading reviews…</div>
            )}
            {!loading && reviews?.length === 0 && (
              <div className="text-center py-10 text-gray-400">
                <p className="text-3xl mb-2">⭐</p>
                <p className="text-sm">No reviews yet for this restaurant.</p>
              </div>
            )}
            {!loading && reviews && reviews.length > 0 && reviews.map((r) => (
              <div key={r.id} className="bg-gray-50 rounded-xl p-4">
                <div className="flex items-start justify-between gap-2 mb-1.5">
                  <div>
                    <p className="font-medium text-gray-800 text-sm">{r.reviewer_name}</p>
                    <p className="text-xs text-gray-400">
                      {new Date(r.created_at).toLocaleDateString('en-GB', {
                        day: 'numeric', month: 'short', year: 'numeric',
                      })}
                    </p>
                  </div>
                  <Stars rating={r.rating} />
                </div>
                {r.comment && (
                  <p className="text-sm text-gray-600 leading-relaxed">{r.comment}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      </dialog>
    </>
  )
}
