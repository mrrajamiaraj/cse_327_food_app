'use client'

import { useRef, useState, useTransition } from 'react'
import { updateProfile } from '@/lib/actions/customer'

export default function ProfileForm({
  fullName,
  phone,
  email,
  avatarUrl,
}: {
  fullName: string
  phone: string | null
  email: string
  avatarUrl: string | null
}) {
  const [error, setError]     = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [preview, setPreview] = useState<string | null>(avatarUrl)
  const [isPending, startTransition] = useTransition()
  const formRef = useRef<HTMLFormElement>(null)

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (file) setPreview(URL.createObjectURL(file))
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!formRef.current) return
    setError(null)
    setSuccess(false)
    const fd = new FormData(formRef.current)
    startTransition(async () => {
      const err = await updateProfile(fd)
      if (err) setError(err)
      else setSuccess(true)
    })
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit} className="space-y-5">
      {/* Avatar */}
      <div className="flex items-center gap-4">
        <div className="w-20 h-20 rounded-full overflow-hidden bg-pink-100 flex items-center justify-center flex-shrink-0">
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={preview} alt="Avatar" className="w-full h-full object-cover" />
          ) : (
            <span className="text-2xl font-bold text-[#D70F64]">{fullName[0]?.toUpperCase()}</span>
          )}
        </div>
        <div>
          <label className="block text-xs font-medium text-gray-600 mb-1">Profile Picture</label>
          <input
            type="file"
            name="avatar"
            accept="image/*"
            onChange={handleFileChange}
            className="block text-xs text-gray-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-pink-50 file:text-[#D70F64] hover:file:bg-pink-100 cursor-pointer"
          />
          <p className="text-xs text-gray-400 mt-1">Max 2MB · JPG, PNG, WebP</p>
        </div>
      </div>

      {/* Email (read-only) */}
      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">Email</label>
        <input
          type="email"
          value={email}
          disabled
          className="w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-400 cursor-not-allowed"
        />
      </div>

      {/* Full name */}
      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">Full Name</label>
        <input
          type="text"
          name="full_name"
          defaultValue={fullName}
          required
          className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-[#D70F64] focus:ring-2 focus:ring-[#D70F64]/10 transition"
        />
      </div>

      {/* Phone */}
      <div>
        <label className="block text-xs font-medium text-gray-600 mb-1">Phone</label>
        <input
          type="tel"
          name="phone"
          defaultValue={phone ?? ''}
          placeholder="+880..."
          className="w-full rounded-lg border border-gray-200 px-3 py-2 text-sm outline-none focus:border-[#D70F64] focus:ring-2 focus:ring-[#D70F64]/10 transition"
        />
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}
      {success && <p className="text-sm text-green-600">Profile updated!</p>}

      <button
        type="submit"
        disabled={isPending}
        className="w-full py-2.5 rounded-lg text-white text-sm font-semibold hover:opacity-90 transition disabled:opacity-50"
        style={{ backgroundColor: '#D70F64' }}
      >
        {isPending ? 'Saving…' : 'Save Changes'}
      </button>
    </form>
  )
}
