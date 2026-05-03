'use client'

import { useEffect, useRef, useState } from 'react'
import { Loader } from '@googlemaps/js-api-loader'
import { createClient } from '@/lib/supabase/client'
import { MAPS_CONFIG } from '@/lib/maps/google'

interface Props {
  orderId: string
  deliveryLat: number
  deliveryLng: number
  riderId: string | null
}

export default function TrackingMap({ orderId, deliveryLat, deliveryLng, riderId }: Props) {
  const mapRef = useRef<HTMLDivElement>(null)
  const riderMarkerRef = useRef<google.maps.Marker | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!mapRef.current) return

    const loader = new Loader({
      apiKey: MAPS_CONFIG.apiKey,
      version: 'beta',
    })

    let cleanup: (() => void) | undefined

    loader.load().then(() => {
      const map = new google.maps.Map(mapRef.current!, {
        center: { lat: deliveryLat, lng: deliveryLng },
        zoom: 14,
      })

      new google.maps.Marker({
        position: { lat: deliveryLat, lng: deliveryLng },
        map,
        title: 'Delivery address',
        icon: {
          path: google.maps.SymbolPath.BACKWARD_CLOSED_ARROW,
          scale: 7,
          fillColor: '#16a34a',
          fillOpacity: 1,
          strokeColor: '#ffffff',
          strokeWeight: 2,
        },
      })

      if (!riderId) return

      const supabase = createClient()

      supabase
        .from('rider_locations')
        .select('lat, lng')
        .eq('rider_id', riderId)
        .single()
        .then(({ data }) => {
          if (!data) return
          riderMarkerRef.current = new google.maps.Marker({
            position: { lat: data.lat, lng: data.lng },
            map,
            title: 'Rider',
            icon: {
              path: google.maps.SymbolPath.CIRCLE,
              scale: 10,
              fillColor: '#D70F64',
              fillOpacity: 1,
              strokeColor: '#ffffff',
              strokeWeight: 2,
            },
          })
        })

      const channel = supabase
        .channel(`rider-location:${orderId}`)
        .on(
          'postgres_changes',
          {
            event: 'UPDATE',
            schema: 'public',
            table: 'rider_locations',
            filter: `rider_id=eq.${riderId}`,
          },
          (payload) => {
            const { lat, lng } = payload.new as { lat: number; lng: number }
            if (riderMarkerRef.current) {
              riderMarkerRef.current.setPosition({ lat, lng })
            } else {
              riderMarkerRef.current = new google.maps.Marker({
                position: { lat, lng },
                map,
                title: 'Rider',
                icon: {
                  path: google.maps.SymbolPath.CIRCLE,
                  scale: 10,
                  fillColor: '#D70F64',
                  fillOpacity: 1,
                  strokeColor: '#ffffff',
                  strokeWeight: 2,
                },
              })
            }
          }
        )
        .subscribe()

      cleanup = () => { supabase.removeChannel(channel) }
    }).catch((e: Error) => setError(e.message))

    return () => cleanup?.()
  }, [orderId, deliveryLat, deliveryLng, riderId])

  if (error) return (
    <div className="w-full h-64 bg-red-50 rounded-2xl flex items-center justify-center border border-red-100">
      <p className="text-xs text-red-500">Map failed to load: {error}</p>
    </div>
  )

  return <div ref={mapRef} className="w-full h-64 rounded-2xl overflow-hidden border border-gray-100" />
}
