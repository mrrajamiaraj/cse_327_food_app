'use client'

import { useActionState, useEffect, useRef, useState } from 'react'
import { Loader } from '@googlemaps/js-api-loader'
import { upsertRestaurant } from '@/lib/actions/vendor'
import { MAPS_CONFIG } from '@/lib/maps/google'
import type { Database } from '@/types/database.types'

type Restaurant = Database['public']['Tables']['restaurants']['Row']

export default function ProfileForm({ restaurant }: { restaurant: Restaurant | null }) {
  const [error, formAction, pending] = useActionState(upsertRestaurant, null)

  const [address, setAddress] = useState(restaurant?.address ?? '')
  const [lat, setLat] = useState<number>(restaurant?.lat ?? MAPS_CONFIG.defaultCenter.lat)
  const [lng, setLng] = useState<number>(restaurant?.lng ?? MAPS_CONFIG.defaultCenter.lng)
  const [hasPin, setHasPin] = useState(!!restaurant?.lat)

  const inputRef = useRef<HTMLInputElement>(null)
  const mapRef = useRef<HTMLDivElement>(null)
  const markerRef = useRef<google.maps.Marker | null>(null)
  const mapInstanceRef = useRef<google.maps.Map | null>(null)

  useEffect(() => {
    if (!inputRef.current || !mapRef.current) return

    const loader = new Loader({
      apiKey: MAPS_CONFIG.apiKey,
      libraries: ['places'],
      version: 'beta',
    })

    loader.load().then(() => {
      const initialCenter = {
        lat: restaurant?.lat ?? MAPS_CONFIG.defaultCenter.lat,
        lng: restaurant?.lng ?? MAPS_CONFIG.defaultCenter.lng,
      }

      const map = new google.maps.Map(mapRef.current!, {
        center: initialCenter,
        zoom: restaurant?.lat ? 16 : MAPS_CONFIG.defaultZoom,
      })
      mapInstanceRef.current = map

      const markerIcon = {
        path: google.maps.SymbolPath.CIRCLE,
        scale: 10,
        fillColor: '#D70F64',
        fillOpacity: 1,
        strokeColor: '#ffffff',
        strokeWeight: 2,
      }

      if (restaurant?.lat) {
        const marker = new google.maps.Marker({
          position: initialCenter,
          map,
          draggable: true,
          icon: markerIcon,
        })
        markerRef.current = marker

        marker.addListener('dragend', () => {
          const pos = marker.getPosition()
          if (!pos) return
          setLat(pos.lat())
          setLng(pos.lng())
        })
      }

      map.addListener('click', (e: google.maps.MapMouseEvent) => {
        if (!e.latLng) return
        if (markerRef.current) {
          markerRef.current.setPosition(e.latLng)
        } else {
          markerRef.current = new google.maps.Marker({
            position: e.latLng,
            map,
            draggable: true,
            icon: markerIcon,
          })
          markerRef.current.addListener('dragend', () => {
            const pos = markerRef.current!.getPosition()
            if (!pos) return
            setLat(pos.lat())
            setLng(pos.lng())
          })
        }
        setLat(e.latLng.lat())
        setLng(e.latLng.lng())
        setHasPin(true)
      })

      const autocomplete = new google.maps.places.Autocomplete(inputRef.current!, {
        fields: ['formatted_address', 'geometry'],
        componentRestrictions: { country: 'bd' },
      })

      autocomplete.addListener('place_changed', () => {
        const place = autocomplete.getPlace()
        if (!place.geometry?.location || !place.formatted_address) return

        const newLat = place.geometry.location.lat()
        const newLng = place.geometry.location.lng()
        const newAddress = place.formatted_address

        if (inputRef.current) inputRef.current.value = newAddress
        setAddress(newAddress)
        setLat(newLat)
        setLng(newLng)
        setHasPin(true)

        const pos = { lat: newLat, lng: newLng }
        map.panTo(pos)
        map.setZoom(16)

        const markerIcon = {
          path: google.maps.SymbolPath.CIRCLE,
          scale: 10,
          fillColor: '#D70F64',
          fillOpacity: 1,
          strokeColor: '#ffffff',
          strokeWeight: 2,
        }

        if (markerRef.current) {
          markerRef.current.setPosition(pos)
        } else {
          const marker = new google.maps.Marker({
            position: pos,
            map,
            draggable: true,
            icon: markerIcon,
          })
          markerRef.current = marker
          marker.addListener('dragend', () => {
            const p = marker.getPosition()
            if (!p) return
            setLat(p.lat())
            setLng(p.lng())
          })
        }
      })
    })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <form action={formAction} className="bg-white rounded-xl border border-gray-200 p-6 space-y-5">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Restaurant Name <span className="text-red-500">*</span>
        </label>
        <input
          name="name"
          type="text"
          required
          defaultValue={restaurant?.name ?? ''}
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-[#D70F64] focus:ring-2 focus:ring-[#D70F64]/20 transition"
          placeholder="e.g. Sultan's Dine"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
        <textarea
          name="description"
          rows={3}
          defaultValue={restaurant?.description ?? ''}
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-[#D70F64] focus:ring-2 focus:ring-[#D70F64]/20 transition resize-none"
          placeholder="Tell customers about your restaurant…"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Cuisine Types
          <span className="ml-1 text-xs text-gray-400">(comma-separated)</span>
        </label>
        <input
          name="cuisine_type"
          type="text"
          defaultValue={restaurant?.cuisine_type?.join(', ') ?? ''}
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-[#D70F64] focus:ring-2 focus:ring-[#D70F64]/20 transition"
          placeholder="e.g. Bangladeshi, Biriyani, BBQ"
        />
      </div>

      {/* Address with Places Autocomplete */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Address <span className="text-red-500">*</span>
        </label>
        <input
          ref={inputRef}
          type="text"
          defaultValue={address}
          onChange={(e) => { setAddress(e.target.value); setHasPin(false) }}
          required
          placeholder="e.g. 42 Gulshan Avenue, Dhaka"
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-[#D70F64] focus:ring-2 focus:ring-[#D70F64]/20 transition"
        />
        {!hasPin && address && (
          <p className="text-xs text-amber-600 mt-1">Select from dropdown to pin location on map.</p>
        )}
        <div
          ref={mapRef}
          className="mt-3 w-full rounded-lg overflow-hidden border border-gray-200"
          style={{ height: 300 }}
        />
        {hasPin && (
          <p className="text-xs text-gray-500 mt-1.5">
            📍 Lat: {lat.toFixed(6)}, Lng: {lng.toFixed(6)}
            <span className="ml-2 text-gray-400">— drag marker or click map to fine-tune</span>
          </p>
        )}
      </div>

      {/* Hidden fields */}
      <input type="hidden" name="address" value={address} />
      <input type="hidden" name="lat" value={lat} />
      <input type="hidden" name="lng" value={lng} />

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Opening Time <span className="text-red-500">*</span>
          </label>
          <input
            name="opening_time"
            type="time"
            required
            defaultValue={restaurant?.opening_time ?? '10:00'}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-[#D70F64] focus:ring-2 focus:ring-[#D70F64]/20 transition"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Closing Time <span className="text-red-500">*</span>
          </label>
          <input
            name="closing_time"
            type="time"
            required
            defaultValue={restaurant?.closing_time ?? '23:00'}
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-[#D70F64] focus:ring-2 focus:ring-[#D70F64]/20 transition"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Cover Image URL</label>
        <input
          name="cover_image_url"
          type="url"
          defaultValue={restaurant?.cover_image_url ?? ''}
          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-[#D70F64] focus:ring-2 focus:ring-[#D70F64]/20 transition"
          placeholder="https://…"
        />
      </div>

      {error && (
        <p className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-lg py-2.5 text-sm font-semibold text-white transition disabled:opacity-60 hover:opacity-90"
        style={{ backgroundColor: '#D70F64' }}
      >
        {pending ? 'Saving…' : restaurant ? 'Save Changes' : 'Create Profile'}
      </button>
    </form>
  )
}
