/** A card works until the last day of the month printed on it. `expiry` is "MM/YY". */
export function isCardExpired(expiry: string, now: Date = new Date()): boolean {
  const [month, year] = expiry.split('/').map(Number)
  const firstDayAfter = new Date(2000 + year, month, 1) // months count from 0, so this is the next one
  return now >= firstDayAfter
}
