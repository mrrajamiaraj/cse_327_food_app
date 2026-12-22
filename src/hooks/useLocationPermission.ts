'use client'

import { useEffect, useState, useSyncExternalStore } from 'react'

const never = () => () => {}

/** Follows the browser's location permission, including changes made while the page is open. */
export function useLocationPermission(): 'pending' | 'active' | 'denied' | 'unavailable' {
  const supported = useSyncExternalStore(never, () => 'geolocation' in navigator, () => true)
  const [state, setState] = useState<PermissionState>('prompt')

  useEffect(() => {
    let left = false
    let permission: PermissionStatus | undefined
    const update = () => permission && setState(permission.state)
    // Older versions of Safari can share a location but cannot report the permission.
    navigator.permissions?.query({ name: 'geolocation' }).then(
      (result) => {
        if (left) return
        permission = result
        update()
        permission.addEventListener('change', update)
      },
      () => {}
    )
    return () => {
      left = true
      permission?.removeEventListener('change', update)
    }
  }, [])

  if (!supported) return 'unavailable'
  return state === 'granted' ? 'active' : state === 'denied' ? 'denied' : 'pending'
}
