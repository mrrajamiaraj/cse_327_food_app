import { NextRequest, NextResponse } from 'next/server'
import OpenAI from 'openai'
import { createClient } from '@/lib/supabase/server'

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY! })

const TOOLS: OpenAI.Chat.ChatCompletionTool[] = [
  {
    type: 'function',
    function: {
      name: 'get_my_orders',
      description: "Get the customer's recent orders with status, restaurant name, total amount, and date.",
      parameters: {
        type: 'object',
        properties: {
          limit: { type: 'number', description: 'Number of orders to fetch (default 5, max 10)' },
        },
        required: [],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_order_details',
      description: 'Get full details of a specific order including items, status, and delivery address.',
      parameters: {
        type: 'object',
        properties: {
          order_id: { type: 'string', description: 'The order ID' },
        },
        required: ['order_id'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'track_order',
      description: 'Track the current live status of an active order.',
      parameters: {
        type: 'object',
        properties: {
          order_id: { type: 'string', description: 'The order ID to track' },
        },
        required: ['order_id'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'search_restaurants',
      description: 'Search for restaurants by name. Returns approved restaurants matching the query.',
      parameters: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'Restaurant name or cuisine to search for' },
        },
        required: [],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_restaurant_menu',
      description: 'Get the menu items and prices for a specific restaurant.',
      parameters: {
        type: 'object',
        properties: {
          restaurant_id: { type: 'string', description: 'The restaurant ID' },
        },
        required: ['restaurant_id'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_wallet_balance',
      description: "Get the customer's current wallet balance.",
      parameters: { type: 'object', properties: {}, required: [] },
    },
  },
  {
    type: 'function',
    function: {
      name: 'search_menu_items',
      description: 'Search for a specific food item by name across all restaurants. Use this when customer asks about a dish like "kacchi biryani" or "burger".',
      parameters: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'The food item name to search for' },
        },
        required: ['query'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_order_help',
      description: 'Get help options for a specific order, such as how to report an issue.',
      parameters: {
        type: 'object',
        properties: {
          order_id: { type: 'string', description: 'The order ID needing help' },
        },
        required: ['order_id'],
      },
    },
  },
]

async function executeTool(
  name: string,
  args: Record<string, unknown>,
  userId: string,
  supabase: Awaited<ReturnType<typeof createClient>>
): Promise<string> {
  try {
    if (name === 'get_my_orders') {
      const limit = Math.min(Number(args.limit) || 5, 10)
      const { data } = await supabase
        .from('orders')
        .select('id, status, total_amount, created_at, restaurants(name)')
        .eq('customer_id', userId)
        .order('created_at', { ascending: false })
        .limit(limit)
      if (!data?.length) return 'No orders found.'
      return JSON.stringify(data.map(o => ({
        id: o.id.slice(0, 8),
        full_id: o.id,
        restaurant: (o.restaurants as { name: string } | null)?.name ?? 'Unknown',
        status: o.status,
        total: `৳${o.total_amount}`,
        date: new Date(o.created_at).toLocaleDateString('en-GB'),
      })))
    }

    if (name === 'get_order_details') {
      const { data } = await supabase
        .from('orders')
        .select(`id, status, subtotal, delivery_fee, total_amount, delivery_address_text,
          special_instructions, created_at, delivered_at,
          restaurants(name, address),
          order_items(name, quantity, price)`)
        .eq('id', args.order_id as string)
        .eq('customer_id', userId)
        .single()
      if (!data) return 'Order not found or does not belong to you.'
      return JSON.stringify(data)
    }

    if (name === 'track_order') {
      const { data } = await supabase
        .from('orders')
        .select('id, status, delivery_address_text, restaurants(name)')
        .eq('id', args.order_id as string)
        .eq('customer_id', userId)
        .single()
      if (!data) return 'Order not found.'
      const statusMessages: Record<string, string> = {
        pending_payment: 'Waiting for payment',
        paid: 'Order placed, waiting for restaurant to accept',
        accepted: 'Restaurant accepted your order',
        preparing: 'Restaurant is preparing your food',
        ready_for_pickup: 'Food is ready, waiting for rider pickup',
        out_for_delivery: 'Rider is on the way to you',
        delivered: 'Order delivered',
        cancelled: 'Order was cancelled',
      }
      return JSON.stringify({
        order_id: data.id.slice(0, 8),
        status: data.status,
        status_message: statusMessages[data.status] ?? data.status,
        restaurant: (data.restaurants as { name: string } | null)?.name,
        delivering_to: data.delivery_address_text,
      })
    }

    if (name === 'search_restaurants') {
      const query = (args.query as string) || ''
      let req = supabase
        .from('restaurants')
        .select('id, name, address, avg_rating, total_reviews, is_open')
        .eq('is_approved', true)
        .order('avg_rating', { ascending: false })
        .limit(8)
      if (query) req = req.ilike('name', `%${query}%`)
      const { data } = await req
      if (!data?.length) return `No restaurants found${query ? ` matching "${query}"` : ''}.`
      return JSON.stringify(data.map(r => ({
        id: r.id,
        name: r.name,
        address: r.address,
        rating: r.avg_rating ? `${r.avg_rating}/5 (${r.total_reviews} reviews)` : 'No ratings yet',
        open: r.is_open ? 'Open' : 'Closed',
      })))
    }

    if (name === 'get_restaurant_menu') {
      const { data: restaurant } = await supabase
        .from('restaurants')
        .select('name')
        .eq('id', args.restaurant_id as string)
        .single()
      const { data: items } = await supabase
        .from('menu_items')
        .select('name, description, price, category, is_available')
        .eq('restaurant_id', args.restaurant_id as string)
        .eq('is_available', true)
        .order('category')
      if (!items?.length) return 'No menu items found for this restaurant.'
      return JSON.stringify({ restaurant: restaurant?.name, items })
    }

    if (name === 'get_wallet_balance') {
      const { data } = await supabase
        .from('wallets')
        .select('balance')
        .eq('user_id', userId)
        .single()
      return `Your wallet balance is ৳${data?.balance?.toFixed(0) ?? '0'}.`
    }

    if (name === 'search_menu_items') {
      const query = (args.query as string)?.trim()
      if (!query) return 'Please provide a food item to search for.'

      const keywords = query.toLowerCase().split(/\s+/).filter(w => w.length > 2)
      const terms = [query, ...keywords]

      const seen = new Set<string>()
      // Track per-item relevance score: how many query keywords appear in item name
      const itemScores = new Map<string, number>()
      const byRestaurant = new Map<string, { restaurant: string; is_open: boolean; rating: number; items: { name: string; price: number; score: number }[] }>()

      for (const term of terms) {
        const { data } = await supabase
          .from('menu_items')
          .select('name, price, restaurants(id, name, is_open, avg_rating)')
          .ilike('name', `%${term}%`)
          .eq('is_available', true)
          .limit(20)
        if (!data) continue
        for (const row of data) {
          const r = row.restaurants as { id: string; name: string; is_open: boolean; avg_rating: number } | null
          if (!r) continue
          const key = `${r.id}:${row.name}`
          if (seen.has(key)) continue
          seen.add(key)

          // Score = number of query keywords found in item name
          const itemNameLower = row.name.toLowerCase()
          const score = keywords.filter(kw => itemNameLower.includes(kw)).length

          itemScores.set(key, score)
          if (!byRestaurant.has(r.id)) byRestaurant.set(r.id, { restaurant: r.name, is_open: r.is_open, rating: r.avg_rating, items: [] })
          byRestaurant.get(r.id)!.items.push({ name: row.name, price: row.price, score })
        }
      }

      if (!byRestaurant.size) return `No restaurants found serving "${query}".`

      // Sort each restaurant's items by score desc, then sort restaurants by best item score desc
      const results = Array.from(byRestaurant.values()).map(entry => ({
        ...entry,
        items: entry.items
          .sort((a, b) => b.score - a.score)
          .map(i => `${i.name} (৳${i.price})${i.score === keywords.length ? ' ✓ exact match' : ''}`),
        best_score: Math.max(...entry.items.map(i => i.score)),
      })).sort((a, b) => b.best_score - a.best_score || b.rating - a.rating)

      return JSON.stringify(results.map(({ best_score: _, ...r }) => r))
    }

    if (name === 'get_order_help') {
      const { data } = await supabase
        .from('orders')
        .select('id, status, created_at')
        .eq('id', args.order_id as string)
        .eq('customer_id', userId)
        .single()
      if (!data) return 'Order not found.'
      const reportable = ['delivered', 'cancelled'].includes(data.status)
      return JSON.stringify({
        order_id: data.id.slice(0, 8),
        current_status: data.status,
        can_cancel: false,
        cancel_note: 'Orders cannot be cancelled in the app yet. Contact the restaurant or file a report.',
        can_report: reportable,
        report_note: reportable
          ? 'You can file a report from the Orders page after the order is completed.'
          : 'Reports can only be filed after the order is delivered or cancelled.',
      })
    }

    return 'Unknown tool.'
  } catch {
    return 'Error fetching data.'
  }
}

export async function POST(req: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    // Keep only plain user and assistant turns, so a request cannot add its own system prompt.
    const body = await req.json() as { messages?: { role?: string; content?: unknown }[] }
    const messages = (body.messages ?? [])
      .filter((m): m is { role: 'user' | 'assistant'; content: string } =>
        (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
      .slice(-20)
      .map(({ role, content }) => ({ role, content: content.slice(0, 2000) }))
    if (!messages.length) return NextResponse.json({ error: 'No message' }, { status: 400 })

    const SYSTEM: OpenAI.Chat.ChatCompletionSystemMessageParam = {
      role: 'system',
      content: `You are a helpful food delivery assistant for Food Lagbe, a food delivery app in Bangladesh.
Help customers with orders, restaurants, wallet balance, and delivery tracking.
Be concise and friendly. Use ৳ for currency. Show only first 8 chars of order IDs.
For placing orders or topping up the wallet, direct them to the app UI. Orders cannot be cancelled in the app yet.
Today: ${new Date().toLocaleDateString('en-GB')}.`,
    }

    const allMessages: OpenAI.Chat.ChatCompletionMessageParam[] = [SYSTEM, ...messages]

    // Agentic loop
    while (true) {
      const response = await openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: allMessages,
        tools: TOOLS,
        tool_choice: 'auto',
      })

      const choice = response.choices[0]
      allMessages.push(choice.message)

      if (choice.finish_reason !== 'tool_calls' || !choice.message.tool_calls?.length) {
        return NextResponse.json({ reply: choice.message.content ?? 'Sorry, I could not process that.' })
      }

      // Execute all tool calls in parallel
      const toolResults = await Promise.all(
        choice.message.tool_calls.filter((tc) => tc.type === 'function').map(async (tc) => {
          const result = await executeTool(
            tc.function.name,
            JSON.parse(tc.function.arguments) as Record<string, unknown>,
            user.id,
            supabase
          )
          return {
            role: 'tool' as const,
            tool_call_id: tc.id,
            content: result,
          }
        })
      )

      allMessages.push(...toolResults)
    }
  } catch (err) {
    console.error('[chat]', err)
    return NextResponse.json({ error: 'Internal error' }, { status: 500 })
  }
}
