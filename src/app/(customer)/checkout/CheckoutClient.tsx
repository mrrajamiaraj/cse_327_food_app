'use client'

import { useState, useEffect, useActionState, useCallback, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { Loader } from '@googlemaps/js-api-loader'
import { useCart, useStored } from '@/hooks/useCart'
import { getCart, cartTotals, clearCart, writeStored, INSTRUCTIONS_KEY } from '@/lib/cart'
import { placeOrder } from '@/lib/actions/orders'
import { MAPS_CONFIG } from '@/lib/maps/google'
import { NO_DELIVERY, placePin, typeAddress, type Pin } from '@/lib/deliveryPin'

export default function CheckoutClient({ walletBalance }: { walletBalance: number }) {
  const cart = useCart()
  const instructions = useStored(INSTRUCTIONS_KEY) ?? ''
  const [delivery, setDelivery] = useState(NO_DELIVERY)
  const { address, pin } = delivery
  const [error, formAction, pending] = useActionState(placeOrder, null)
  const router = useRouter()

  const [locating, setLocating] = useState(false)

  const inputRef = useRef<HTMLInputElement>(null)
  const mapRef = useRef<HTMLDivElement>(null)
  const markerRef = useRef<google.maps.Marker | null>(null)
  const mapInstanceRef = useRef<google.maps.Map | null>(null)
  const [mapReady, setMapReady] = useState(false)
  const mapInitedRef = useRef(false)
  // Goes up whenever the customer sets the address, so a slow location lookup cannot undo it.
  const addressVersionRef = useRef(0)

  useEffect(() => {
    // Read directly: on the first render useCart() has not seen the browser's storage yet.
    const { restaurantId, items } = getCart()
    if (!restaurantId || Object.keys(items).length === 0) router.replace('/cart')
  }, [router])

  useEffect(() => {
    if (!pending && error?.startsWith('ok:')) {
      const orderId = error.slice(3)
      clearCart()
      writeStored(INSTRUCTIONS_KEY, null)
      router.replace(`/orders?new=${orderId}`)
    }
  }, [pending, error, router])

  const showAddress = useCallback((text: string) => {
    if (inputRef.current) inputRef.current.value = text
  }, [])

  const setPin = useCallback((next: Pin, text?: string) => {
    addressVersionRef.current++
    setDelivery((d) => placePin(d, next, text))
    if (text !== undefined) showAddress(text)
  }, [showAddress])

  // The marker follows the pin, and goes away with it.
  useEffect(() => {
    const map = mapInstanceRef.current
    if (!pin) {
      markerRef.current?.setMap(null)
      markerRef.current = null
      return
    }
    if (!map) return
    if (markerRef.current) {
      markerRef.current.setPosition(pin)
    } else {
      markerRef.current = new google.maps.Marker({
        position: pin,
        map,
        draggable: true,
        icon: {
          path: google.maps.SymbolPath.CIRCLE,
          scale: 10,
          fillColor: '#D70F64',
          fillOpacity: 1,
          strokeColor: '#ffffff',
          strokeWeight: 2,
        },
      })
      markerRef.current.addListener('dragend', () => {
        const p = markerRef.current?.getPosition()
        if (p) setPin({ lat: p.lat(), lng: p.lng() })
      })
    }
    map.panTo(pin)
    map.setZoom(16)
  }, [pin, mapReady, setPin])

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
      setMapReady(true)

      map.addListener('click', (e: google.maps.MapMouseEvent) => {
        if (!e.latLng) return
        setPin({ lat: e.latLng.lat(), lng: e.latLng.lng() })
      })

      const autocomplete = new google.maps.places.Autocomplete(inputRef.current!, {
        fields: ['formatted_address', 'geometry'],
        componentRestrictions: { country: 'bd' },
      })

      autocomplete.addListener('place_changed', () => {
        const place = autocomplete.getPlace()
        if (!place.geometry?.location || !place.formatted_address) return
        const { lat, lng } = place.geometry.location
        setPin({ lat: lat(), lng: lng() }, place.formatted_address)
      })
    })
  }, [cart.restaurantId, setPin])

  function shareLocation() {
    if (!navigator.geolocation) return
    setLocating(true)
    const asked = ++addressVersionRef.current
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLocating(false)
        if (addressVersionRef.current !== asked) return
        const here = { lat: coords.latitude, lng: coords.longitude }

        // Show the coordinates at once, so ordering works while the street address is looked up.
        setPin(here, `${here.lat.toFixed(6)}, ${here.lng.toFixed(6)}`)
        if (!mapInstanceRef.current) return
        const placed = addressVersionRef.current
        new google.maps.Geocoder().geocode({ location: here }, (results, status) => {
          if (status === 'OK' && results?.[0] && addressVersionRef.current === placed) {
            setPin(here, results[0].formatted_address)
          }
        })
      },
      () => setLocating(false),
      { enableHighAccuracy: true, timeout: 8000 }
    )
  }

  const items = Object.values(cart.items)
  const { subtotal, deliveryFee, total } = cartTotals(cart.items)
  const insufficient = walletBalance < total
  const canSubmit = !pending && !insufficient && (!!address.trim() || !!pin) && !error?.startsWith('ok:')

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
        <input type="hidden" name="delivery_lat" value={pin?.lat ?? ''} />
        <input type="hidden" name="delivery_lng" value={pin?.lng ?? ''} />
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
              onClick={shareLocation}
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
            onChange={(e) => {
              const text = e.target.value
              addressVersionRef.current++
              setDelivery((d) => typeAddress(d, text))
            }}
            required
            placeholder="e.g. House 12, Road 5, Gulshan 1, Dhaka"
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-[#D70F64] focus:ring-2 focus:ring-[#D70F64]/20 transition"
          />
          {address && !pin && (
            <p className="text-xs text-amber-600">Select from dropdown or click map to pin delivery location.</p>
          )}
          <div
            ref={mapRef}
            className="w-full rounded-lg overflow-hidden border border-gray-200"
            style={{ height: 280 }}
          />
          {pin && (
            <p className="text-xs text-gray-500">
              📍 Lat: {pin.lat.toFixed(6)}, Lng: {pin.lng.toFixed(6)}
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
