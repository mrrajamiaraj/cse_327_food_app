'use client'

import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import RestaurantMap from '@/components/maps/RestaurantMap'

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

export default function HomeClient({ restaurants }: { restaurants: Restaurant[] }) {
  const [query, setQuery] = useState('')

  const filtered = restaurants.filter((r) => {
    const q = query.toLowerCase()
    return (
      r.name.toLowerCase().includes(q) ||
      r.cuisine_type?.some((c) => c.toLowerCase().includes(q))
    )
  })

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
          placeholder="Search restaurants or cuisine…"
          className="w-full pl-9 pr-4 py-3 rounded-xl border border-gray-200 bg-white text-sm outline-none focus:border-[#D70F64] focus:ring-2 focus:ring-[#D70F64]/10 transition shadow-sm"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <p className="text-4xl mb-3">🍽️</p>
          <p className="text-sm">
            {query ? 'No restaurants match your search.' : 'No restaurants available yet.'}
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((r) => (
            <RestaurantCard key={r.id} restaurant={r} />
          ))}
        </div>
      )}
    </div>
  )
}

function RestaurantCard({ restaurant: r }: { restaurant: Restaurant }) {
  return (
    <Link
      href={`/restaurant/${r.id}`}
      className="group flex flex-col bg-white rounded-2xl overflow-hidden border border-gray-100 shadow-sm hover:shadow-md transition-shadow max-h-[280px]"
    >
      {/* Cover image — fixed 160px, never stretches */}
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
          <div className="w-full h-full flex items-center justify-center text-4xl">
            🍛
          </div>
        )}
        {/* Open/closed badge */}
        <span
          className={`absolute top-2 right-2 text-[10px] font-semibold px-2 py-0.5 rounded-full z-10 ${
            r.is_open ? 'bg-green-500 text-white' : 'bg-gray-500 text-white'
          }`}
        >
          {r.is_open ? 'Open' : 'Closed'}
        </span>
      </div>

      {/* Card body */}
      <div className="p-3 flex flex-col gap-1 flex-1 min-h-0">
        <h2 className="font-bold text-gray-900 truncate text-sm">{r.name}</h2>
        {r.cuisine_type && r.cuisine_type.length > 0 && (
          <p className="text-xs text-gray-400 truncate">
            {r.cuisine_type.join(' · ')}
          </p>
        )}
        <div className="flex items-center justify-between mt-auto pt-1">
          <div className="flex items-center gap-1 text-xs text-gray-600">
            <span className="text-yellow-400">★</span>
            <span className="font-medium">{r.avg_rating.toFixed(1)}</span>
            <span className="text-gray-400">({r.total_reviews})</span>
          </div>
          <span className="text-xs text-gray-500">৳40 delivery</span>
        </div>
      </div>
    </Link>
  )
}

function SearchIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  )
}
