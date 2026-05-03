export const MAPS_CONFIG = {
  apiKey: process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY!,
  key: process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY!,
  libraries: ['places', 'geometry'] as const,
  defaultCenter: { lat: 23.8103, lng: 90.4125 },
  defaultZoom: 13,
}
