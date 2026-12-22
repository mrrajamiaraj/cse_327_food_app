'use client'

import Image from 'next/image'
import { useState, useActionState, useEffect } from 'react'
import {
  addMenuItem,
  updateMenuItem,
  deleteMenuItem,
  toggleMenuItemAvailability,
} from '@/lib/actions/vendor'
import type { Database } from '@/types/database.types'

type MenuItem = Database['public']['Tables']['menu_items']['Row']

const FIELD_CLASS =
  'w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-[#D70F64] focus:ring-2 focus:ring-[#D70F64]/20 transition'

function ItemForm({
  item,
  onClose,
}: {
  item?: MenuItem
  onClose?: () => void
}) {
  const action = item ? updateMenuItem : addMenuItem
  const [submitted, setSubmitted] = useState(false)
  const [error, formAction, pending] = useActionState(action, null)

  useEffect(() => {
    if (submitted && !pending && error === null) {
      onClose?.()
    }
  }, [submitted, pending, error, onClose])

  return (
    <form
      action={(fd: FormData) => {
        setSubmitted(true)
        formAction(fd)
      }}
      className="space-y-3"
    >
      {item && <input type="hidden" name="id" value={item.id} />}

      <div className="grid grid-cols-2 gap-3">
        <div className="col-span-2">
          <label className="block text-xs font-medium text-gray-600 mb-1">
            Name <span className="text-red-500">*</span>
          </label>
          <input
            name="name"
            required
            defaultValue={item?.name ?? ''}
            className={FIELD_CLASS}
            placeholder="e.g. Chicken Biriyani"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">
            Price (৳) <span className="text-red-500">*</span>
          </label>
          <input
            name="price"
            type="number"
            step="0.01"
            min="1"
            required
            defaultValue={item?.price ?? ''}
            className={FIELD_CLASS}
            placeholder="150"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">
            Category
          </label>
          <input
            name="category"
            defaultValue={item?.category ?? ''}
            className={FIELD_CLASS}
            placeholder="e.g. Main Course"
          />
        </div>

        <div className="col-span-2">
          <label className="block text-xs font-medium text-gray-600 mb-1">
            Description
          </label>
          <textarea
            name="description"
            rows={2}
            defaultValue={item?.description ?? ''}
            className={`${FIELD_CLASS} resize-none`}
            placeholder="Brief description…"
          />
        </div>

        <div className="col-span-2">
          <label className="block text-xs font-medium text-gray-600 mb-1">
            Image URL
          </label>
          <input
            name="image_url"
            type="url"
            defaultValue={item?.image_url ?? ''}
            className={FIELD_CLASS}
            placeholder="https://…"
          />
        </div>
      </div>

      {error && (
        <p className="text-xs text-red-600 bg-red-50 rounded px-2 py-1">{error}</p>
      )}

      <div className="flex gap-2 pt-1">
        <button
          type="submit"
          disabled={pending}
          className="flex-1 rounded-lg py-2 text-sm font-semibold text-white disabled:opacity-60 hover:opacity-90 transition"
          style={{ backgroundColor: '#D70F64' }}
        >
          {pending ? 'Saving…' : item ? 'Save Changes' : 'Add Item'}
        </button>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="px-4 rounded-lg border border-gray-300 text-sm text-gray-600 hover:bg-gray-50 transition"
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  )
}

export default function MenuClient({ items }: { items: MenuItem[] }) {
  const [editingId, setEditingId] = useState<string | null>(null)
  const [showAdd, setShowAdd] = useState(false)

  const categories = Array.from(
    new Set(items.map((i) => i.category ?? 'Uncategorized'))
  ).sort()

  return (
    <div className="space-y-6">
      {/* Add item */}
      <div className="bg-white rounded-xl border border-gray-200 p-5">
        {showAdd ? (
          <>
            <h2 className="font-semibold text-gray-800 mb-4">Add Menu Item</h2>
            <ItemForm onClose={() => setShowAdd(false)} />
          </>
        ) : (
          <button
            onClick={() => setShowAdd(true)}
            className="flex items-center gap-2 text-sm font-semibold text-white px-4 py-2 rounded-lg hover:opacity-90 transition"
            style={{ backgroundColor: '#D70F64' }}
          >
            <span className="text-lg leading-none">+</span>
            Add Menu Item
          </button>
        )}
      </div>

      {/* Items by category */}
      {items.length === 0 ? (
        <div className="text-center py-16 text-gray-400 text-sm">
          No menu items yet. Add your first item above.
        </div>
      ) : (
        categories.map((cat) => (
          <div key={cat} className="bg-white rounded-xl border border-gray-200">
            <div className="px-5 py-3 border-b border-gray-100">
              <h2 className="font-semibold text-gray-700 text-sm uppercase tracking-wide">
                {cat}
              </h2>
            </div>
            <ul className="divide-y divide-gray-100">
              {items
                .filter((i) => (i.category ?? 'Uncategorized') === cat)
                .map((item) => (
                  <li key={item.id} className="px-5 py-4">
                    {editingId === item.id ? (
                      <div className="py-1">
                        <ItemForm
                          item={item}
                          onClose={() => setEditingId(null)}
                        />
                      </div>
                    ) : (
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex gap-3 flex-1 min-w-0">
                          {item.image_url && (
                            <Image
                              src={item.image_url}
                              alt={item.name}
                              width={56}
                              height={56}
                              className="w-14 h-14 rounded-lg object-cover flex-shrink-0 border border-gray-100"
                            />
                          )}
                          <div className="min-w-0">
                            <p className="font-medium text-gray-800 truncate">
                              {item.name}
                            </p>
                            {item.description && (
                              <p className="text-xs text-gray-400 truncate mt-0.5">
                                {item.description}
                              </p>
                            )}
                            <p className="text-sm font-semibold mt-1" style={{ color: '#D70F64' }}>
                              ৳{item.price}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          {/* Available toggle */}
                          <form
                            action={async () => {
                              await toggleMenuItemAvailability(
                                item.id,
                                !item.is_available
                              )
                            }}
                          >
                            <button
                              type="submit"
                              title={item.is_available ? 'Mark unavailable' : 'Mark available'}
                              className={`w-10 h-5 rounded-full transition relative ${
                                item.is_available ? 'bg-green-500' : 'bg-gray-300'
                              }`}
                            >
                              <span
                                className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-all ${
                                  item.is_available ? 'left-5' : 'left-0.5'
                                }`}
                              />
                            </button>
                          </form>

                          <button
                            onClick={() => setEditingId(item.id)}
                            className="text-xs px-2.5 py-1 rounded-lg border border-gray-300 text-gray-600 hover:bg-gray-50 transition"
                          >
                            Edit
                          </button>

                          <form
                            action={async () => {
                              await deleteMenuItem(item.id)
                            }}
                          >
                            <button
                              type="submit"
                              className="text-xs px-2.5 py-1 rounded-lg border border-red-200 text-red-500 hover:bg-red-50 transition"
                              onClick={(e) => {
                                if (!confirm(`Delete "${item.name}"?`)) {
                                  e.preventDefault()
                                }
                              }}
                            >
                              Delete
                            </button>
                          </form>
                        </div>
                      </div>
                    )}
                  </li>
                ))}
            </ul>
          </div>
        ))
      )}
    </div>
  )
}
