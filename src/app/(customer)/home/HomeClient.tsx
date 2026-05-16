'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import RestaurantMap from '@/components/maps/RestaurantMap'
import RestaurantReviewsModal from '@/components/shared/RestaurantReviewsModal'

interface Restaurant {
  id: string
  name: string
  description: string | null
  cuisine_type: string[] | null
  cover_image_url: string | null
  avg_rating: number
  total_reviews: number
  is_open: boolean
  opening_time: string
  closing_time: string
  address: string
  lat: number
  lng: number
}

interface FoodResult {
  restaurant: {
    id: string
    name: string
    cover_image_url: string | null
    avg_rating: number
    total_reviews: number
    is_open: boolean
    address: string
  }
  items: { name: string; price: number; category: string | null; description: string | null }[]
}

export default function HomeClient({ restaurants }: { restaurants: Restaurant[] }) {
  const [query, setQuery] = useState('')
  const [foodResults, setFoodResults] = useState<FoodResult[]>([])
  const [searching, setSearching] = useState(false)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const restaurantFiltered = restaurants.filter((r) => {
    const q = query.toLowerCase()
    return (
      r.name.toLowerCase().includes(q) ||
      r.cuisine_type?.some((c) => c.toLowerCase().includes(q))
    )
  })

  // When restaurant search returns nothing, search menu items
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current)
    if (!query || query.length < 2) { setFoodResults([]); return }
    if (restaurantFiltered.length > 0) { setFoodResults([]); return }

    debounceRef.current = setTimeout(async () => {
      setSearching(true)
      try {
        const res = await fetch(`/api/search-food?q=${encodeURIComponent(query)}`)
        const data = await res.json()
        setFoodResults(data.results ?? [])
      } catch { setFoodResults([]) }
      finally { setSearching(false) }
    }, 400)
  }, [query, restaurantFiltered.length])

  const mapPins = restaurants.map((r) => ({ id: r.id, name: r.name, lat: r.lat, lng: r.lng }))

  return (
    <div>
      <div className="mb-5">
        <RestaurantMap restaurants={mapPins} />
      </div>

      {/* Search */}
      <div className="relative mb-6">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
          <SearchIcon />
        </span>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search restaurants, cuisine, or food items…"
          className="w-full pl-9 pr-9 py-3 rounded-xl border border-gray-200 bg-white text-sm outline-none focus:border-[#D70F64] focus:ring-2 focus:ring-[#D70F64]/10 transition shadow-sm"
        />
        {query && (
          <button
            onClick={() => setQuery('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
          >
            ✕
          </button>
        )}
      </div>

      {/* Restaurant results */}
      {restaurantFiltered.length > 0 && (
        <>
          {query && (
            <p className="text-xs text-gray-500 mb-3">
              {restaurantFiltered.length} restaurant{restaurantFiltered.length !== 1 ? 's' : ''} found
            </p>
          )}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {restaurantFiltered.map((r) => (
              <RestaurantCard key={r.id} restaurant={r} />
            ))}
          </div>
        </>
      )}

      {/* Food item results */}
      {query && restaurantFiltered.length === 0 && (
        <div>
          {searching ? (
            <div className="text-center py-16 text-gray-400">
              <p className="text-sm">Searching for &quot;{query}&quot;…</p>
            </div>
          ) : foodResults.length > 0 ? (
            <>
              <p className="text-xs text-gray-500 mb-3">
                Found &quot;{query}&quot; in {foodResults.length} restaurant{foodResults.length !== 1 ? 's' : ''}
              </p>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {foodResults.map((result) => (
                  <FoodResultCard key={result.restaurant.id} result={result} query={query} />
                ))}
              </div>
            </>
          ) : (
            <div className="text-center py-16 text-gray-400">
              <p className="text-4xl mb-3">🍽️</p>
              <p className="text-sm">No restaurants or food items match &quot;{query}&quot;.</p>
            </div>
          )}
        </div>
      )}

      {/* Default empty */}
      {!query && restaurants.length === 0 && (
        <div className="text-center py-16 text-gray-400">
          <p className="text-4xl mb-3">🍽️</p>
          <p className="text-sm">No restaurants available yet.</p>
        </div>
      )}
    </div>
  )
}

function FoodResultCard({ result, query }: { result: FoodResult; query: string }) {
  const r = result.restaurant
  return (
    <Link href={`/restaurant/${r.id}`} className="group block bg-white rounded-2xl overflow-hidden border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
      <div className="relative h-32 w-full bg-gradient-to-br from-pink-50 to-rose-100 overflow-hidden">
        {r.cover_image_url ? (
          <Image src={r.cover_image_url} alt={r.name} fill className="object-cover group-hover:scale-105 transition-transform duration-300" sizes="(max-width: 640px) 100vw, 50vw" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-3xl">🍛</div>
        )}
        <span className={`absolute top-2 right-2 text-[10px] font-semibold px-2 py-0.5 rounded-full ${r.is_open ? 'bg-green-500 text-white' : 'bg-gray-500 text-white'}`}>
          {r.is_open ? 'Open' : 'Closed'}
        </span>
      </div>
      <div className="p-3">
        <h2 className="font-bold text-gray-900 text-sm truncate">{r.name}</h2>
        <div className="flex items-center gap-1 text-xs text-gray-500 mt-0.5">
          <span className="text-yellow-400">★</span>
          <span>{r.avg_rating.toFixed(1)}</span>
          <span className="text-gray-300">·</span>
          <span className="truncate">{r.address}</span>
        </div>
        <div className="mt-2 space-y-1">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-400">Matches for &quot;{query}&quot;</p>
          {result.items.slice(0, 3).map((item, i) => (
            <div key={i} className="flex items-center justify-between text-xs">
              <span className="text-gray-700 truncate">{item.name}</span>
              <span className="font-semibold text-gray-900 ml-2 flex-shrink-0">৳{item.price}</span>
            </div>
          ))}
          {result.items.length > 3 && (
            <p className="text-[10px] text-gray-400">+{result.items.length - 3} more items</p>
          )}
        </div>
      </div>
    </Link>
  )
}

function RestaurantCard({ restaurant: r }: { restaurant: Restaurant }) {
  return (
    <div className="group flex flex-col bg-white rounded-2xl overflow-hidden border border-gray-100 shadow-sm hover:shadow-md transition-shadow">
      <Link href={`/restaurant/${r.id}`} className="flex flex-col flex-1">
        <div className="relative h-40 w-full flex-shrink-0 bg-gradient-to-br from-pink-50 to-rose-100 overflow-hidden">
          {r.cover_image_url ? (
            <Image
              src={r.cover_image_url}
              alt={r.name}
              fill
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, (max-width: 1280px) 33vw, 25vw"
              className="object-cover group-hover:scale-105 transition-transform duration-300"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-4xl">🍛</div>
          )}
          <span className={`absolute top-2 right-2 text-[10px] font-semibold px-2 py-0.5 rounded-full z-10 ${r.is_open ? 'bg-green-500 text-white' : 'bg-gray-500 text-white'}`}>
            {r.is_open ? 'Open' : 'Closed'}
          </span>
        </div>
        <div className="p-3 flex flex-col gap-1">
          <h2 className="font-bold text-gray-900 truncate text-sm">{r.name}</h2>
          {r.cuisine_type && r.cuisine_type.length > 0 && (
            <p className="text-xs text-gray-400 truncate">{r.cuisine_type.join(' · ')}</p>
          )}
          <div className="flex items-center justify-between mt-1">
            <div className="flex items-center gap-1 text-xs text-gray-600">
              <span className="text-yellow-400">★</span>
              <span className="font-medium">{r.avg_rating.toFixed(1)}</span>
              <span className="text-gray-400">({r.total_reviews})</span>
            </div>
            <span className="text-xs text-gray-500">৳40 delivery</span>
          </div>
        </div>
      </Link>
      <div className="px-3 pb-3">
        <RestaurantReviewsModal restaurantId={r.id} restaurantName={r.name} avgRating={r.avg_rating} totalReviews={r.total_reviews}>
          <span className="block w-full text-center py-1.5 rounded-lg text-xs font-medium border border-gray-200 text-gray-500 hover:border-yellow-400 hover:text-yellow-600 transition cursor-pointer">
            ⭐ See Reviews
          </span>
        </RestaurantReviewsModal>
      </div>
    </div>
  )
}

function SearchIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  )
}
