'use client'

import { useEffect, useState } from 'react'

/**
 * Searches menu items once typing pauses. Results are kept together with the words that produced
 * them, so a slow reply to an earlier search can never replace the answer to the current one.
 */
export function useFoodSearch<Result>(query: string, enabled: boolean, delay = 400) {
  const [found, setFound] = useState<{ query: string; results: Result[] }>({ query: '', results: [] })
  const active = enabled && query.length >= 2

  useEffect(() => {
    if (!active) return
    const request = new AbortController()
    const timer = setTimeout(async () => {
      let results: Result[] = []
      try {
        const response = await fetch(`/api/search-food?q=${encodeURIComponent(query)}`, { signal: request.signal })
        results = (await response.json()).results ?? []
      } catch {
        // A failed search shows as "nothing found".
      }
      if (!request.signal.aborted) setFound({ query, results })
    }, delay)
    return () => {
      clearTimeout(timer)
      request.abort()
    }
  }, [query, active, delay])

  const current = found.query === query
  return { results: active && current ? found.results : [], searching: active && !current }
}
