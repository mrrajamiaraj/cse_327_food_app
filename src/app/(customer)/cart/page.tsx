'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { getCart, setQty, clearCart, cartTotals, type CartState } from '@/lib/cart'

export default function CartPage() {
  const [cart, setCart] = useState<CartState>({ items: {}, restaurantId: null })
  const router = useRouter()

  useEffect(() => {
    setCart(getCart())
  }, [])

  const itemList = Object.values(cart.items)
  const { subtotal, deliveryFee, total } = cartTotals(cart.items)

  function handleQty(id: string, qty: number) {
    setCart(setQty(id, qty))
  }

  function handleClear() {
    if (confirm('Clear cart?')) setCart(clearCart())
  }

  if (itemList.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center gap-4">
        <p className="text-5xl">🛒</p>
        <h1 className="text-xl font-bold text-gray-800">Your cart is empty</h1>
        <p className="text-sm text-gray-400">Add items from a restaurant to get started.</p>
        <Link
          href="/home"
          className="px-6 py-2.5 rounded-lg text-white font-semibold text-sm hover:opacity-90 transition"
          style={{ backgroundColor: '#D70F64' }}
        >
          Browse Restaurants
        </Link>
      </div>
    )
  }

  return (
    <div className="max-w-lg mx-auto">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-2xl font-bold text-gray-900">Your Cart</h1>
        <button onClick={handleClear} className="text-xs text-red-500 hover:text-red-700 transition">
          Clear all
        </button>
      </div>

      {/* Restaurant name */}
      {itemList[0]?.restaurantName && (
        <p className="text-sm text-gray-500 mb-4">
          From{' '}
          <Link
            href={`/restaurant/${cart.restaurantId}`}
            className="font-medium underline"
            style={{ color: '#D70F64' }}
          >
            {itemList[0].restaurantName}
          </Link>
        </p>
      )}

      {/* Items */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm mb-4 divide-y divide-gray-100">
        {itemList.map((item) => (
          <div key={item.id} className="flex items-center gap-3 px-4 py-3">
            <div className="flex-1 min-w-0">
              <p className="font-medium text-gray-800 truncate">{item.name}</p>
              <p className="text-xs text-gray-400 mt-0.5">৳{item.price} each</p>
            </div>

            {/* Qty controls */}
            <div className="flex items-center gap-2">
              <button
                onClick={() => handleQty(item.id, item.qty - 1)}
                className="w-7 h-7 rounded-full border border-gray-300 flex items-center justify-center text-gray-600 hover:bg-gray-100 transition font-bold text-lg leading-none"
              >
                −
              </button>
              <span className="w-5 text-center text-sm font-semibold">{item.qty}</span>
              <button
                onClick={() => handleQty(item.id, item.qty + 1)}
                className="w-7 h-7 rounded-full border border-gray-300 flex items-center justify-center text-gray-600 hover:bg-gray-100 transition font-bold text-lg leading-none"
              >
                +
              </button>
            </div>

            <p className="w-16 text-right font-semibold text-sm text-gray-800">
              ৳{(item.price * item.qty).toFixed(0)}
            </p>
          </div>
        ))}
      </div>

      {/* Totals */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 mb-6 space-y-2">
        <div className="flex justify-between text-sm text-gray-600">
          <span>Subtotal</span>
          <span>৳{subtotal.toFixed(0)}</span>
        </div>
        <div className="flex justify-between text-sm text-gray-600">
          <span>Delivery fee</span>
          <span>৳{deliveryFee}</span>
        </div>
        <div className="flex justify-between font-bold text-gray-900 pt-2 border-t border-gray-100">
          <span>Total</span>
          <span>৳{total.toFixed(0)}</span>
        </div>
      </div>

      {subtotal < 100 && (
        <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 mb-4">
          Minimum order is ৳100. Add ৳{(100 - subtotal).toFixed(0)} more.
        </p>
      )}

      <button
        disabled={subtotal < 100}
        onClick={() => router.push('/checkout')}
        className="w-full py-3 rounded-xl text-white font-semibold hover:opacity-90 transition disabled:opacity-40"
        style={{ backgroundColor: '#D70F64' }}
      >
        Proceed to Checkout · ৳{total.toFixed(0)}
      </button>
    </div>
  )
}
