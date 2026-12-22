export type Pin = { lat: number; lng: number }

/** Where an order goes: the words the rider reads, and the map pin their directions use. */
export type Delivery = {
  address: string
  pin: Pin | null
  /** The address the pin was placed for, so editing the text cannot leave a pin for another place. */
  pinnedFor: string
}

export const NO_DELIVERY: Delivery = { address: '', pin: null, pinnedFor: '' }

const plain = (text: string) => text.trim().toLowerCase().replace(/\s+/g, ' ')

/** Adding a flat or floor keeps the pin. Any other change could mean another place, so it drops it. */
export function typeAddress(from: Delivery, address: string): Delivery {
  const samePlace = from.pin !== null && plain(address).includes(plain(from.pinnedFor))
  return samePlace ? { ...from, address } : { address, pin: null, pinnedFor: '' }
}

/** Places or moves the pin. Without a new address it belongs to the one already typed. */
export function placePin(from: Delivery, pin: Pin, address = from.address): Delivery {
  return { address, pin, pinnedFor: address }
}
