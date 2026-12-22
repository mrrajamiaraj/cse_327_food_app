'use client'

import { useState } from 'react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { addToCart, getCart } from '@/lib/cart'

interface MenuItem {
  id: string
  name: string
  description: string | null
  price: number
  category: string | null
  image_url: string | null
  is_available: boolean
}

interface Restaurant {
  id: string
  name: string
  description: string | null
  cuisine_type: string[] | null
  cover_image_url: string | null
  avg_rating: number
  total_reviews: number
  is_open: boolean
  address: string
  opening_time: string
  closing_time: string
}

export default function RestaurantClient({
  restaurant,
  menuItems,
}: {
  restaurant: Restaurant
  menuItems: MenuItem[]
}) {
  const [added, setAdded] = useState<Record<string, boolean>>({})
  const [search, setSearch] = useState('')
  const router = useRouter()

  const query = search.trim().toLowerCase()
  const filteredItems = query
    ? menuItems.filter(
        (i) =>
          i.name.toLowerCase().includes(query) ||
          (i.description ?? '').toLowerCase().includes(query) ||
          (i.category ?? '').toLowerCase().includes(query)
      )
    : menuItems

  const categories = Array.from(
    new Set(filteredItems.map((i) => i.category ?? 'Other'))
  ).sort()

  function handleAdd(item: MenuItem) {
    const cart = getCart()
    // Warn if switching restaurant
    if (cart.restaurantId && cart.restaurantId !== restaurant.id) {
      if (!confirm('Your cart has items from another restaurant. Clear it and add this item?')) return
    }
    addToCart({
      id: item.id,
      name: item.name,
      price: item.price,
      restaurantId: restaurant.id,
      restaurantName: restaurant.name,
    })
    setAdded((prev) => ({ ...prev, [item.id]: true }))
    setTimeout(() => setAdded((prev) => ({ ...prev, [item.id]: false })), 1200)
  }

  return (
    <div>
      {/* Hero */}
      <div className="relative h-52 sm:h-64 rounded-2xl overflow-hidden bg-gray-100 mb-6">
        {restaurant.cover_image_url ? (
          <Image
            src={restaurant.cover_image_url}
            alt={restaurant.name}
            fill
            priority
            sizes="(max-width: 1024px) 100vw, 1024px"
            className="object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-6xl bg-gradient-to-br from-pink-50 to-rose-100">
            🍛
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
        <div className="absolute bottom-4 left-4 right-4">
          <div className="flex items-end justify-between">
            <div>
              <h1 className="text-2xl font-bold text-white">{restaurant.name}</h1>
              {restaurant.cuisine_type && (
                <p className="text-white/80 text-sm mt-0.5">
                  {restaurant.cuisine_type.join(' · ')}
                </p>
              )}
            </div>
            <span
              className={`text-xs font-semibold px-3 py-1 rounded-full ${
                restaurant.is_open ? 'bg-green-500 text-white' : 'bg-gray-600 text-white'
              }`}
            >
              {restaurant.is_open ? 'Open' : 'Closed'}
            </span>
          </div>
        </div>
      </div>

      {/* Meta */}
      <div className="flex flex-wrap gap-4 mb-6 text-sm text-gray-600">
        <span className="flex items-center gap-1">
          <span className="text-yellow-400">★</span>
          <strong>{restaurant.avg_rating.toFixed(1)}</strong>
          <span className="text-gray-400">({restaurant.total_reviews} reviews)</span>
        </span>
        <span>📍 {restaurant.address}</span>
        <span>🕐 {restaurant.opening_time} – {restaurant.closing_time}</span>
        <span>🛵 ৳40 delivery fee</span>
      </div>

      {restaurant.description && (
        <p className="text-sm text-gray-500 mb-6">{restaurant.description}</p>
      )}

      {!restaurant.is_open && (
        <div className="mb-6 rounded-xl bg-gray-100 px-4 py-3 text-sm text-gray-600">
          ⚠️ This restaurant is currently closed. You can still browse the menu.
        </div>
      )}

      {/* Search */}
      <div className="relative mb-6">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">🔍</span>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search menu…"
          className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-gray-200 bg-white text-sm outline-none focus:border-[#D70F64] focus:ring-2 focus:ring-[#D70F64]/20 transition"
        />
        {search && (
          <button
            onClick={() => setSearch('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 text-lg leading-none"
          >
            ×
          </button>
        )}
      </div>

      {/* View cart floating button */}
      <div className="fixed bottom-20 sm:bottom-6 right-4 z-30">
        <button
          onClick={() => router.push('/cart')}
          className="flex items-center gap-2 px-5 py-3 rounded-full text-white font-semibold shadow-lg hover:opacity-90 transition text-sm"
          style={{ backgroundColor: '#D70F64' }}
        >
          🛒 View Cart
        </button>
      </div>

      {/* Menu by category */}
      {filteredItems.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <p className="text-3xl mb-2">{menuItems.length === 0 ? '📋' : '🔍'}</p>
          <p className="text-sm">
            {menuItems.length === 0 ? 'No menu items available.' : `No items match "${search}"`}
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          {categories.map((cat) => (
            <section key={cat}>
              <h2 className="font-bold text-gray-800 text-lg mb-3 pb-2 border-b border-gray-200">
                {cat}
              </h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {filteredItems
                  .filter((i) => (i.category ?? 'Other') === cat)
                  .map((item) => (
                    <div
                      key={item.id}
                      className="flex gap-3 bg-white rounded-xl border border-gray-100 p-3 shadow-sm"
                    >
                      {item.image_url && (
                        <Image
                          src={item.image_url}
                          alt={item.name}
                          width={80}
                          height={80}
                          className="w-20 h-20 rounded-lg object-cover flex-shrink-0"
                        />
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-gray-900">{item.name}</p>
                        {item.description && (
                          <p className="text-xs text-gray-400 mt-0.5 line-clamp-2">
                            {item.description}
                          </p>
                        )}
                        <div className="flex items-center justify-between mt-2">
                          <span className="font-bold text-sm" style={{ color: '#D70F64' }}>
                            ৳{item.price}
                          </span>
                          <button
                            onClick={() => handleAdd(item)}
                            className="text-xs font-semibold px-3 py-1.5 rounded-lg text-white transition hover:opacity-90"
                            style={{ backgroundColor: added[item.id] ? '#16a34a' : '#D70F64' }}
                          >
                            {added[item.id] ? '✓ Added' : '+ Add'}
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  )
}
