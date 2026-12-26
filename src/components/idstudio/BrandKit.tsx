'use client'

import { useEffect, useState } from 'react'
import { apiErrorMessage, idstudioFetch } from '@/lib/idstudio/client'

export default function BrandKit() {
  const [colors, setColors] = useState({ primaryColor: '#1A2BC2', secondaryColor: '#0D0D52', accentColor: '#4F6AFF' })
  const [logoUrl, setLogoUrl] = useState('')
  const [status, setStatus] = useState('')

  useEffect(() => {
    idstudioFetch<{ doc: { primaryColor?: string; secondaryColor?: string; accentColor?: string; logoUrl?: string } | null }>('/api/idstudio/v1/brand')
      .then((res) => {
        if (!res.doc) return
        setColors({
          primaryColor: res.doc.primaryColor || '#1A2BC2',
          secondaryColor: res.doc.secondaryColor || '#0D0D52',
          accentColor: res.doc.accentColor || '#4F6AFF',
        })
        setLogoUrl(res.doc.logoUrl || '')
      })
      .catch((e) => setStatus(apiErrorMessage(e)))
  }, [])

  const save = async () => {
    try {
      await idstudioFetch('/api/idstudio/v1/brand', { method: 'PUT', body: JSON.stringify(colors) })
      setStatus('Brand kit saved')
    } catch (e) {
      setStatus(apiErrorMessage(e))
    }
  }

  const upload = async (file: File) => {
    const fd = new FormData()
    fd.append('file', file)
    const res = await idstudioFetch<{ url: string }>('/api/idstudio/v1/brand/logo', { method: 'POST', body: fd })
    setLogoUrl(res.url)
    setStatus('Logo uploaded')
  }

  return (
    <div className="p-6 space-y-5 max-w-3xl">
      <h2 className="font-display font-bold text-xl">Brand Kit</h2>
      {status ? <p className="text-sm text-[#1A2BC2]">{status}</p> : null}
      <div className="bg-white border rounded-2xl p-5 space-y-4">
        <div className="flex items-center gap-4">
          {logoUrl ? <img src={logoUrl} alt="Logo" className="w-16 h-16 object-contain rounded-xl border" /> : <div className="w-16 h-16 rounded-xl bg-[#EEF2FF]" />}
          <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => e.target.files?.[0] && void upload(e.target.files[0])} />
        </div>
        {(['primaryColor', 'secondaryColor', 'accentColor'] as const).map((key) => (
          <label key={key} className="flex items-center gap-3 text-sm">
            <span className="w-28 capitalize">{key.replace('Color', '')}</span>
            <input type="color" value={colors[key]} onChange={(e) => setColors({ ...colors, [key]: e.target.value })} />
            <input value={colors[key]} onChange={(e) => setColors({ ...colors, [key]: e.target.value })} className="border rounded-lg px-2 py-1 font-mono text-xs" />
          </label>
        ))}
        <button onClick={() => void save()} className="px-4 py-2 bg-[#1A2BC2] text-white rounded-xl text-sm font-semibold">Save Brand Kit</button>
      </div>
    </div>
  )
}
