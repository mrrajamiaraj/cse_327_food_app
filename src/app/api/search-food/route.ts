import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(req: NextRequest) {
  const query = req.nextUrl.searchParams.get('q')?.trim()
  if (!query || query.length < 2) return NextResponse.json({ results: [] })

  const supabase = await createClient()

  const keywords = query.toLowerCase().split(/\s+/).filter(w => w.length > 2)
  const terms = [query, ...keywords]

  const seen = new Set<string>()
  const allRows: { name: string; price: number; category: string | null; description: string | null; score: number; restaurants: unknown }[] = []

  for (const term of terms) {
    const { data: rows } = await supabase
      .from('menu_items')
      .select('name, price, category, description, restaurants(id, name, cover_image_url, avg_rating, total_reviews, is_open, address)')
      .ilike('name', `%${term}%`)
      .eq('is_available', true)
      .limit(20)
    if (!rows) continue
    for (const row of rows) {
      const key = `${(row.restaurants as { id: string } | null)?.id}:${row.name}`
      if (seen.has(key)) continue
      seen.add(key)
      const itemNameLower = row.name.toLowerCase()
      const score = keywords.filter(kw => itemNameLower.includes(kw)).length
      allRows.push({ ...row, score })
    }
  }

  if (!allRows.length) return NextResponse.json({ results: [] })

  type RestaurantEntry = {
    restaurant: { id: string; name: string; cover_image_url: string | null; avg_rating: number; total_reviews: number; is_open: boolean; address: string }
    items: { name: string; price: number; category: string | null; description: string | null }[]
    best_score: number
  }

  const byRestaurant = new Map<string, RestaurantEntry>()

  for (const row of allRows) {
    const r = row.restaurants as { id: string; name: string; cover_image_url: string | null; avg_rating: number; total_reviews: number; is_open: boolean; address: string } | null
    if (!r) continue
    if (!byRestaurant.has(r.id)) byRestaurant.set(r.id, { restaurant: r, items: [], best_score: 0 })
    const entry = byRestaurant.get(r.id)!
    // Sort items: exact/high-score matches first
    entry.items.push({ name: row.name, price: row.price, category: row.category, description: row.description })
    if (row.score > entry.best_score) entry.best_score = row.score
  }

  // Sort restaurants: best score first, then by rating
  const results = Array.from(byRestaurant.values())
    .sort((a, b) => b.best_score - a.best_score || b.restaurant.avg_rating - a.restaurant.avg_rating)
    .map(({ best_score: _, ...r }) => r)

  return NextResponse.json({ results })
}
