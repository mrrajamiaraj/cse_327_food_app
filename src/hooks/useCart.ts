'use client'

import { useMemo, useSyncExternalStore } from 'react'
import { CART_KEY, parseCart, subscribeToStored } from '@/lib/cart'

export function useStored(key: string) {
  return useSyncExternalStore(subscribeToStored, () => localStorage.getItem(key), () => null)
}

export function useCart() {
  const stored = useStored(CART_KEY)
  return useMemo(() => parseCart(stored), [stored])
}
