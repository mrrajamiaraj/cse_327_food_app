// Cart stored in localStorage. Keys are menu item IDs.
export interface CartItem {
  id: string
  name: string
  price: number
  restaurantId: string
  restaurantName: string
}

export interface CartState {
  items: Record<string, CartItem & { qty: number }>
  restaurantId: string | null
}

export const CART_KEY = 'fp_cart'
export const INSTRUCTIONS_KEY = 'fp_instructions'
const CHANGED = 'fp-stored'

// Every write announces itself, so all parts of the page show the same cart.
// Other tabs hear about it through the browser's own "storage" event.
export function writeStored(key: string, value: string | null) {
  if (value === null) localStorage.removeItem(key)
  else localStorage.setItem(key, value)
  window.dispatchEvent(new Event(CHANGED))
}

export function subscribeToStored(onChange: () => void) {
  window.addEventListener(CHANGED, onChange)
  window.addEventListener('storage', onChange)
  return () => {
    window.removeEventListener(CHANGED, onChange)
    window.removeEventListener('storage', onChange)
  }
}

export function parseCart(stored: string | null): CartState {
  try {
    return JSON.parse(stored ?? 'null') ?? { items: {}, restaurantId: null }
  } catch {
    return { items: {}, restaurantId: null }
  }
}

export function getCart(): CartState {
  return parseCart(typeof window === 'undefined' ? null : localStorage.getItem(CART_KEY))
}

export function saveCart(state: CartState) {
  writeStored(CART_KEY, JSON.stringify(state))
}

export function addToCart(item: CartItem) {
  const cart = getCart()
  // Different restaurant → clear cart
  if (cart.restaurantId && cart.restaurantId !== item.restaurantId) {
    const fresh: CartState = {
      restaurantId: item.restaurantId,
      items: { [item.id]: { ...item, qty: 1 } },
    }
    saveCart(fresh)
    return fresh
  }
  const existing = cart.items[item.id]
  const next: CartState = {
    restaurantId: item.restaurantId,
    items: {
      ...cart.items,
      [item.id]: { ...item, qty: (existing?.qty ?? 0) + 1 },
    },
  }
  saveCart(next)
  return next
}

export function setQty(itemId: string, qty: number) {
  const cart = getCart()
  if (!cart.items[itemId]) return cart // already removed, perhaps in another tab
  if (qty <= 0) {
    const { [itemId]: _, ...rest } = cart.items
    const next: CartState = {
      restaurantId: Object.keys(rest).length ? cart.restaurantId : null,
      items: rest,
    }
    saveCart(next)
    return next
  }
  const next: CartState = {
    ...cart,
    items: { ...cart.items, [itemId]: { ...cart.items[itemId], qty } },
  }
  saveCart(next)
  return next
}

export function clearCart() {
  const empty: CartState = { items: {}, restaurantId: null }
  saveCart(empty)
  return empty
}

export function cartTotals(items: CartState['items']) {
  const subtotal = Object.values(items).reduce(
    (sum, i) => sum + i.price * i.qty,
    0
  )
  const deliveryFee = 40
  return { subtotal, deliveryFee, total: subtotal + deliveryFee }
}
