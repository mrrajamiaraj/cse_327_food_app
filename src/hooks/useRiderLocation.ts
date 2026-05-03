'use client'

import { useEffect, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'

export function useRiderLocation(userId: string | null) {
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const watchIdRef = useRef<number | null>(null)
  const lastPos = useRef<{ lat: number; lng: number } | null>(null)

  useEffect(() => {
    console.log('[useRiderLocation] effect fired, userId:', userId, 'geo:', !!navigator.geolocation)
    if (!userId || !navigator.geolocation) return

    const supabase = createClient()

    const upsert = (lat: number, lng: number) => {
      supabase.from('rider_locations').upsert({
        rider_id: userId,
        lat,
        lng,
        is_active: true,
        updated_at: new Date().toISOString(),
      }).then(({ error }) => {
        if (error) console.error('[useRiderLocation] upsert error', error.message)
        else console.log('[useRiderLocation] upserted', lat, lng)
      })
    }

    // Get immediate fix first
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude: lat, longitude: lng } = pos.coords
        console.log('[useRiderLocation] initial fix', lat, lng)
        lastPos.current = { lat, lng }
        upsert(lat, lng)
      },
      (err) => console.error('[useRiderLocation] getCurrentPosition error', err.code, err.message),
      { enableHighAccuracy: false, timeout: 10000 }
    )

    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const { latitude: lat, longitude: lng } = pos.coords
        console.log('[useRiderLocation] position update', lat, lng)
        lastPos.current = { lat, lng }
        upsert(lat, lng)
      },
      (err) => console.error('[useRiderLocation] watchPosition error', err.code, err.message),
      { enableHighAccuracy: true }
    )

    // Push to DB every 5 seconds
    intervalRef.current = setInterval(() => {
      if (lastPos.current) {
        upsert(lastPos.current.lat, lastPos.current.lng)
      }
    }, 5000)

    return () => {
      if (watchIdRef.current !== null) navigator.geolocation.clearWatch(watchIdRef.current)
      if (intervalRef.current !== null) clearInterval(intervalRef.current)
      // Mark inactive on unmount
      supabase.from('rider_locations').upsert({
        rider_id: userId,
        lat: lastPos.current?.lat ?? 0,
        lng: lastPos.current?.lng ?? 0,
        is_active: false,
        updated_at: new Date().toISOString(),
      })
    }
  }, [userId])
}
