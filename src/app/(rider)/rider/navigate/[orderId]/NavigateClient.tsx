'use client'

import { useEffect, useState } from 'react'
import { useRiderLocation } from '@/hooks/useRiderLocation'
import RiderNavigateMap from '@/components/maps/RiderNavigateMap'

interface Props {
  userId: string
  origin: { lat: number; lng: number } | null
  destination: { lat: number; lng: number } | null
}

export default function NavigateClient({ userId, origin, destination }: Props) {
  const [geoStatus, setGeoStatus] = useState<'pending' | 'active' | 'denied' | 'unavailable'>('pending')

  useRiderLocation(userId)

  useEffect(() => {
    if (!navigator.geolocation) {
      setGeoStatus('unavailable')
      return
    }
    navigator.permissions.query({ name: 'geolocation' }).then((result) => {
      if (result.state === 'granted') setGeoStatus('active')
      else if (result.state === 'denied') setGeoStatus('denied')
      else setGeoStatus('pending')

      result.onchange = () => {
        if (result.state === 'granted') setGeoStatus('active')
        else if (result.state === 'denied') setGeoStatus('denied')
      }
    })
  }, [])

  const geoBar = (
    <div className={`text-xs px-3 py-2 rounded-lg flex items-center gap-2 ${
      geoStatus === 'active'      ? 'bg-green-50 text-green-700 border border-green-100' :
      geoStatus === 'denied'      ? 'bg-red-50 text-red-600 border border-red-100' :
      geoStatus === 'unavailable' ? 'bg-gray-50 text-gray-500 border border-gray-100' :
                                    'bg-amber-50 text-amber-700 border border-amber-100'
    }`}>
      <span>
        {geoStatus === 'active'      ? '📡 Sharing live location with customer' :
         geoStatus === 'denied'      ? '🚫 Location blocked — click address bar lock → Allow Location' :
         geoStatus === 'unavailable' ? '❌ Geolocation not supported in this browser' :
                                       '⏳ Waiting for location permission…'}
      </span>
    </div>
  )

  if (!origin) {
    return (
      <div className="space-y-2">
        {geoBar}
        <div className="w-full h-52 bg-gradient-to-r from-indigo-50 to-purple-50 rounded-2xl flex items-center justify-center border border-indigo-100">
          <p className="text-sm text-gray-400">Restaurant location not set</p>
        </div>
      </div>
    )
  }

  if (!destination) {
    return (
      <div className="space-y-2">
        {geoBar}
        <RiderNavigateMap origin={origin} destination={origin} hideRoute />
        <p className="text-xs text-amber-600 text-center">
          Customer did not pin a GPS location — use the address text below to navigate.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-2">
      {geoBar}
      <RiderNavigateMap origin={origin} destination={destination} />
    </div>
  )
}
