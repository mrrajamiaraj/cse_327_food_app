'use client'

import { useEffect, useRef, useState } from 'react'
import { Loader } from '@googlemaps/js-api-loader'
import { MAPS_CONFIG } from '@/lib/maps/google'

interface RestaurantPin {
  id: string
  name: string
  lat: number
  lng: number
}

export default function RestaurantMap({ restaurants }: { restaurants: RestaurantPin[] }) {
  const mapRef = useRef<HTMLDivElement>(null)
  const mapInstanceRef = useRef<google.maps.Map | null>(null)
  const userMarkerRef = useRef<google.maps.Marker | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [locating, setLocating] = useState(false)

  useEffect(() => {
    if (!mapRef.current) return

    const loader = new Loader({ apiKey: MAPS_CONFIG.apiKey, version: 'beta' })
    let infoWindow: google.maps.InfoWindow

    loader.load().then(() => {
      const map = new google.maps.Map(mapRef.current!, {
        center: MAPS_CONFIG.defaultCenter,
        zoom: MAPS_CONFIG.defaultZoom,
        styles: [{ featureType: 'poi', stylers: [{ visibility: 'off' }] }],
      })
      mapInstanceRef.current = map
      infoWindow = new google.maps.InfoWindow()

      restaurants.forEach((r) => {
        const marker = new google.maps.Marker({
          position: { lat: r.lat, lng: r.lng },
          map,
          title: r.name,
          icon: {
            path: google.maps.SymbolPath.CIRCLE,
            scale: 10,
            fillColor: '#D70F64',
            fillOpacity: 1,
            strokeColor: '#ffffff',
            strokeWeight: 2,
          },
        })
        marker.addListener('click', () => {
          infoWindow.setContent(`
            <div style="padding:8px;min-width:140px">
              <p style="font-weight:600;margin:0 0 8px">${r.name}</p>
              <a href="/restaurant/${r.id}"
                 style="display:inline-block;background:#D70F64;color:#fff;padding:4px 12px;border-radius:6px;text-decoration:none;font-size:13px">
                View Menu
              </a>
            </div>
          `)
          infoWindow.open(map, marker)
        })
      })

      // Auto-locate user on mount
      if (navigator.geolocation) {
        setLocating(true)
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            const { latitude: lat, longitude: lng } = pos.coords
            map.setCenter({ lat, lng })
            map.setZoom(14)
            userMarkerRef.current = new google.maps.Marker({
              position: { lat, lng },
              map,
              title: 'You are here',
              icon: {
                path: google.maps.SymbolPath.CIRCLE,
                scale: 8,
                fillColor: '#4285F4',
                fillOpacity: 1,
                strokeColor: '#ffffff',
                strokeWeight: 2,
              },
              zIndex: 10,
            })
            setLocating(false)
          },
          () => setLocating(false),
          { timeout: 8000 }
        )
      }
    }).catch((e: Error) => setError(e.message))

    return () => { infoWindow?.close() }
  }, [restaurants])

  if (error) return (
    <div className="w-full h-48 bg-red-50 rounded-2xl flex items-center justify-center border border-red-100">
      <p className="text-xs text-red-500">Map failed to load: {error}</p>
    </div>
  )

  return (
    <div className="relative">
      <div ref={mapRef} className="w-full h-48 rounded-2xl overflow-hidden border border-gray-100" />
      {locating && (
        <div className="absolute bottom-2 left-2 bg-white/90 text-xs text-gray-500 px-2 py-1 rounded-lg shadow-sm">
          Locating you…
        </div>
      )}
    </div>
  )
}
