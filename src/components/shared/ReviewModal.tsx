'use client'

import { useRef, useState, useTransition } from 'react'
import { submitReview } from '@/lib/actions/reviews'

interface Props {
  orderId: string
  restaurantId: string
  restaurantName: string
  children: React.ReactNode
}

export default function ReviewModal({ orderId, restaurantId, restaurantName, children }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [rating, setRating]   = useState(0)
  const [hovered, setHovered] = useState(0)
  const [comment, setComment] = useState('')
  const [message, setMessage] = useState<string | null>(null)
  const [done, setDone]       = useState(false)
  const [isPending, startTransition] = useTransition()

  function open() {
    setRating(0); setHovered(0); setComment(''); setMessage(null)
    dialogRef.current?.showModal()
  }

  function close() { dialogRef.current?.close() }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (rating === 0) { setMessage('Please select a star rating.'); return }
    const fd = new FormData(e.currentTarget)
    startTransition(async () => {
      const result = await submitReview(null, fd)
      if (result === 'ok' || result === 'already_reviewed') {
        setDone(true)
        setTimeout(() => close(), 1200)
      } else {
        setMessage(result)
      }
    })
  }

  const display = hovered || rating

  return (
    <>
      <span onClick={open} className="cursor-pointer">{children}</span>

      <dialog
        ref={dialogRef}
        className="fixed inset-0 m-auto rounded-2xl shadow-2xl p-0 w-full max-w-sm backdrop:bg-black/40"
        onClick={(e) => { if (e.target === dialogRef.current) close() }}
      >
        <div className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-bold text-gray-900 text-lg">Rate your order</h2>
            <button onClick={close} className="text-gray-400 hover:text-gray-600 text-2xl leading-none">×</button>
          </div>

          <p className="text-sm text-gray-500 mb-4">{restaurantName}</p>

          {done ? (
            <div className="text-center py-6">
              <p className="text-4xl mb-2">⭐</p>
              <p className="font-semibold text-green-700">Thanks for your review!</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              <input type="hidden" name="order_id"      value={orderId} />
              <input type="hidden" name="restaurant_id" value={restaurantId} />
              <input type="hidden" name="rating"        value={rating} />

              {/* Star picker */}
              <div className="flex justify-center gap-2 mb-5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onMouseEnter={() => setHovered(star)}
                    onMouseLeave={() => setHovered(0)}
                    onClick={() => setRating(star)}
                    className="text-4xl transition-transform hover:scale-110 focus:outline-none"
                    style={{ color: display >= star ? '#F59E0B' : '#D1D5DB' }}
                  >
                    ★
                  </button>
                ))}
              </div>

              {rating > 0 && (
                <p className="text-center text-sm text-gray-500 mb-4">
                  {['', 'Terrible', 'Poor', 'Okay', 'Good', 'Excellent'][rating]}
                </p>
              )}

              <textarea
                name="comment"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                maxLength={300}
                rows={3}
                placeholder="Tell us about your experience… (optional)"
                className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-[#D70F64] focus:ring-2 focus:ring-[#D70F64]/20 transition resize-none mb-1"
              />
              <p className="text-xs text-gray-400 text-right mb-4">{comment.length}/300</p>

              {message && (
                <p className="text-xs text-red-600 bg-red-50 rounded-lg px-3 py-2 mb-3">{message}</p>
              )}

              <button
                type="submit"
                disabled={isPending || rating === 0}
                className="w-full py-2.5 rounded-xl text-white font-semibold hover:opacity-90 transition disabled:opacity-40"
                style={{ backgroundColor: '#D70F64' }}
              >
                {isPending ? 'Submitting…' : 'Submit Review'}
              </button>
            </form>
          )}
        </div>
      </dialog>
    </>
  )
}
