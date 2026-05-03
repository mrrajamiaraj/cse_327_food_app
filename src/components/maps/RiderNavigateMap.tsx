'use client'

import { useEffect, useRef, useState } from 'react'
import { Loader } from '@googlemaps/js-api-loader'
import { MAPS_CONFIG } from '@/lib/maps/google'

interface Props {
  origin: { lat: number; lng: number }
  destination: { lat: number; lng: number }
  hideRoute?: boolean
}

export default function RiderNavigateMap({ origin, destination, hideRoute = false }: Props) {
  const mapRef = useRef<HTMLDivElement>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!mapRef.current) return

    const loader = new Loader({
      apiKey: MAPS_CONFIG.apiKey,
      version: 'beta',
    })

    loader.load().then(() => {
      const map = new google.maps.Map(mapRef.current!, {
        center: origin,
        zoom: 15,
      })

      if (hideRoute) {
        new google.maps.Marker({
          position: origin,
          map,
          title: 'Restaurant',
          icon: {
            path: google.maps.SymbolPath.CIRCLE,
            scale: 10,
            fillColor: '#D70F64',
            fillOpacity: 1,
            strokeColor: '#ffffff',
            strokeWeight: 2,
          },
        })
        return
      }

      const directionsService = new google.maps.DirectionsService()
      const directionsRenderer = new google.maps.DirectionsRenderer({
        map,
        polylineOptions: { strokeColor: '#D70F64', strokeWeight: 4 },
      })

      directionsService.route(
        { origin, destination, travelMode: google.maps.TravelMode.DRIVING },
        (result, status) => {
          if (status === 'OK' && result) directionsRenderer.setDirections(result)
        }
      )
    }).catch((e: Error) => setError(e.message))
  }, [origin.lat, origin.lng, destination.lat, destination.lng, hideRoute])

  if (error) return (
    <div className="w-full h-52 bg-red-50 rounded-2xl flex items-center justify-center border border-red-100">
      <p className="text-xs text-red-500">Map failed to load: {error}</p>
    </div>
  )

  return <div ref={mapRef} className="w-full h-52 rounded-2xl overflow-hidden border border-gray-100" />
}
