'use client'

import { useState, useEffect, useActionState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { Loader } from '@googlemaps/js-api-loader'
import { getCart, cartTotals, clearCart, type CartState } from '@/lib/cart'
import { placeOrder } from '@/lib/actions/orders'
import { MAPS_CONFIG } from '@/lib/maps/google'

export default function CheckoutClient({ walletBalance }: { walletBalance: number }) {
  const [cart, setCart]                     = useState<CartState>({ items: {}, restaurantId: null })
  const [instructions, setInstructions]     = useState('')
  const [address, setAddress] = useState('')
  const [deliveryLat, setDeliveryLat] = useState<number | null>(null)
  const [deliveryLng, setDeliveryLng] = useState<number | null>(null)
  const [hasPin, setHasPin] = useState(false)
  const [error, formAction, pending] = useActionState(placeOrder, null)
  const router = useRouter()

  const [locating, setLocating] = useState(false)

  const inputRef = useRef<HTMLInputElement>(null)
  const mapRef = useRef<HTMLDivElement>(null)
  const markerRef = useRef<google.maps.Marker | null>(null)
  const mapInstanceRef = useRef<google.maps.Map | null>(null)
  const mapInitedRef = useRef(false)

  useEffect(() => {
    setInstructions(localStorage.getItem('fp_instructions') ?? '')
    const c = getCart()
    if (!c.restaurantId || Object.keys(c.items).length === 0) {
      router.replace('/cart')
    }
    setCart(c)
  }, [router])

  useEffect(() => {
    if (!pending && error?.startsWith('ok:')) {
      const orderId = error.slice(3)
      clearCart()
      localStorage.removeItem('fp_instructions')
      router.replace(`/orders?new=${orderId}`)
    }
  }, [pending, error, router])

  useEffect(() => {
    if (!inputRef.current || !mapRef.current) return
    if (mapInitedRef.current) return
    mapInitedRef.current = true

    const loader = new Loader({
      apiKey: MAPS_CONFIG.apiKey,
      libraries: ['places'],
      version: 'beta',
    })

    loader.load().then(() => {
      const map = new google.maps.Map(mapRef.current!, {
        center: MAPS_CONFIG.defaultCenter,
        zoom: MAPS_CONFIG.defaultZoom,
      })
      mapInstanceRef.current = map

      map.addListener('click', (e: google.maps.MapMouseEvent) => {
        if (!e.latLng) return
        placeMarkerAt(map, e.latLng.lat(), e.latLng.lng())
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
        if (inputRef.current) inputRef.current.value = place.formatted_address
        setAddress(place.formatted_address)
        placeMarkerAt(map, newLat, newLng)
      })
    })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cart.restaurantId])

  function placeMarkerAt(map: google.maps.Map, lat: number, lng: number) {
    const pos = { lat, lng }
    const icon = {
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
      markerRef.current = new google.maps.Marker({ position: pos, map, draggable: true, icon })
      markerRef.current.addListener('dragend', () => {
        const p = markerRef.current!.getPosition()
        if (!p) return
        setDeliveryLat(p.lat())
        setDeliveryLng(p.lng())
      })
    }
    map.panTo(pos)
    map.setZoom(16)
    setDeliveryLat(lat)
    setDeliveryLng(lng)
    setHasPin(true)
  }

  function useMyLocation() {
    if (!navigator.geolocation) return
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude
        const lng = pos.coords.longitude
        const map = mapInstanceRef.current
        if (map) placeMarkerAt(map, lat, lng)

        // Set coord fallback immediately so submit enables while geocoder runs
        const fallback = `${lat.toFixed(6)}, ${lng.toFixed(6)}`
        setAddress(fallback)
        if (inputRef.current) inputRef.current.value = fallback

        const geocoder = new google.maps.Geocoder()
        geocoder.geocode({ location: { lat, lng } }, (results, status) => {
          setLocating(false)
          const addr = (status === 'OK' && results?.[0])
            ? results[0].formatted_address
            : `${lat.toFixed(6)}, ${lng.toFixed(6)}`
          setAddress(addr)
          if (inputRef.current) inputRef.current.value = addr
        })
      },
      () => setLocating(false),
      { enableHighAccuracy: true, timeout: 8000 }
    )
  }

  const items = Object.values(cart.items)
  const { subtotal, deliveryFee, total } = cartTotals(cart.items)
  const insufficient = walletBalance < total
  const canSubmit = !pending && !insufficient && (!!address.trim() || hasPin) && !error?.startsWith('ok:')

  return (
    <div className="max-w-lg mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Checkout</h1>

      <form action={formAction} className="space-y-4">
        {/* Hidden fields */}
        <input type="hidden" name="restaurant_id" value={cart.restaurantId ?? ''} />
        <input
          type="hidden"
          name="items"
          value={JSON.stringify(
            items.map((i) => ({
              menuItemId: i.id,
              name: i.name,
              price: i.price,
              quantity: i.qty,
            }))
          )}
        />
        <input type="hidden" name="delivery_address_text" value={address} />
        <input type="hidden" name="delivery_lat" value={deliveryLat ?? ''} />
        <input type="hidden" name="delivery_lng" value={deliveryLng ?? ''} />
        <input type="hidden" name="special_instructions" value={instructions} />

        {/* Wallet balance */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
          <p className="text-xs text-gray-500 mb-1">Wallet Balance</p>
          <p className="text-2xl font-bold" style={{ color: '#D70F64' }}>
            ৳{walletBalance.toFixed(2)}
          </p>
          {insufficient && (
            <p className="text-xs text-red-600 mt-1">
              Insufficient balance. Need ৳{total.toFixed(0)}, have ৳{walletBalance.toFixed(0)}.{' '}
              <a href="/wallet" className="underline font-medium">Top up →</a>
            </p>
          )}
        </div>

        {/* Delivery address + map */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 space-y-3">
          <div className="flex items-center justify-between">
            <label className="block text-sm font-medium text-gray-700">Delivery Address</label>
            <button
              type="button"
              onClick={useMyLocation}
              disabled={locating}
              className="text-xs font-medium flex items-center gap-1 disabled:opacity-50"
              style={{ color: '#D70F64' }}
            >
              {locating ? '⏳ Locating…' : '📍 Use my location'}
            </button>
          </div>
          <input
            ref={inputRef}
            type="text"
            defaultValue={address}
            onChange={(e) => { setAddress(e.target.value); setHasPin(false) }}
            required
            placeholder="e.g. House 12, Road 5, Gulshan 1, Dhaka"
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-[#D70F64] focus:ring-2 focus:ring-[#D70F64]/20 transition"
          />
          {address && !hasPin && (
            <p className="text-xs text-amber-600">Select from dropdown or click map to pin delivery location.</p>
          )}
          <div
            ref={mapRef}
            className="w-full rounded-lg overflow-hidden border border-gray-200"
            style={{ height: 280 }}
          />
          {hasPin && deliveryLat !== null && deliveryLng !== null && (
            <p className="text-xs text-gray-500">
              📍 Lat: {deliveryLat.toFixed(6)}, Lng: {deliveryLng.toFixed(6)}
              <span className="ml-2 text-gray-400">— drag marker or click map to fine-tune</span>
            </p>
          )}
        </div>

        {/* Order summary */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
          <h2 className="font-semibold text-gray-800 mb-3">Order Summary</h2>
          <ul className="space-y-2 mb-3">
            {items.map((item) => (
              <li key={item.id} className="flex justify-between text-sm text-gray-700">
                <span>{item.qty}× {item.name}</span>
                <span className="text-gray-500">৳{(item.price * item.qty).toFixed(0)}</span>
              </li>
            ))}
          </ul>
          <div className="border-t border-gray-100 pt-3 space-y-1.5">
            <div className="flex justify-between text-sm text-gray-500">
              <span>Subtotal</span><span>৳{subtotal.toFixed(0)}</span>
            </div>
            <div className="flex justify-between text-sm text-gray-500">
              <span>Delivery fee</span><span>৳{deliveryFee}</span>
            </div>
            <div className="flex justify-between font-bold text-gray-900 pt-1">
              <span>Total</span><span>৳{total.toFixed(0)}</span>
            </div>
          </div>
        </div>

        {error && !error.startsWith('ok:') && (
          <p className="text-sm text-red-600 bg-red-50 rounded-xl px-4 py-3">{error}</p>
        )}

        <button
          type="submit"
          disabled={!canSubmit}
          className="w-full py-3 rounded-xl text-white font-semibold hover:opacity-90 transition disabled:opacity-40"
          style={{ backgroundColor: '#D70F64' }}
        >
          {pending ? 'Placing order…' : `Place Order · ৳${total.toFixed(0)}`}
        </button>
      </form>
    </div>
  )
}
