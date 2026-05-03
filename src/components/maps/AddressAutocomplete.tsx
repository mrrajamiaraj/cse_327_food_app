'use client'

import { useEffect, useRef } from 'react'
import { Loader } from '@googlemaps/js-api-loader'
import { MAPS_CONFIG } from '@/lib/maps/google'

interface AddressResult {
  addressText: string
  lat: number
  lng: number
}

interface Props {
  onSelect: (result: AddressResult) => void
  defaultValue?: string
  onChange?: () => void
}

export default function AddressAutocomplete({ onSelect, defaultValue = '', onChange }: Props) {
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!inputRef.current) return

    const loader = new Loader({
      apiKey: MAPS_CONFIG.apiKey,
      libraries: ['places'],
      version: 'beta',
    })

    loader.load().then(() => {
      const autocomplete = new google.maps.places.Autocomplete(inputRef.current!, {
        fields: ['formatted_address', 'geometry'],
        componentRestrictions: { country: 'bd' },
      })

      autocomplete.addListener('place_changed', () => {
        const place = autocomplete.getPlace()
        if (!place.geometry?.location || !place.formatted_address) return
        if (inputRef.current) inputRef.current.value = place.formatted_address
        onSelect({
          addressText: place.formatted_address,
          lat: place.geometry.location.lat(),
          lng: place.geometry.location.lng(),
        })
      })
    })
  }, [onSelect])

  return (
    <input
      ref={inputRef}
      type="text"
      defaultValue={defaultValue}
      onChange={onChange}
      placeholder="e.g. House 12, Road 5, Gulshan 1, Dhaka"
      className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-[#D70F64] focus:ring-2 focus:ring-[#D70F64]/20 transition"
    />
  )
}
