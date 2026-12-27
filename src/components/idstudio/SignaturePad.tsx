'use client'

import { useEffect, useRef, useState } from 'react'

export default function SignaturePad({
  label,
  valueUrl,
  onSave,
}: {
  label: string
  valueUrl?: string
  onSave: (payload: { file?: File; dataUrl?: string }) => Promise<void>
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const drawing = useRef(false)
  const [busy, setBusy] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.strokeStyle = '#0D0D52'
    ctx.lineWidth = 2.4
    ctx.lineCap = 'round'
    ctx.lineJoin = 'round'
  }, [])

  const point = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!
    const rect = canvas.getBoundingClientRect()
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    }
  }

  const start = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    drawing.current = true
    canvas.setPointerCapture(e.pointerId)
    const p = point(e)
    ctx.beginPath()
    ctx.moveTo(p.x, p.y)
  }

  const move = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return
    const ctx = canvasRef.current?.getContext('2d')
    if (!ctx) return
    const p = point(e)
    ctx.lineTo(p.x, p.y)
    ctx.stroke()
    setDirty(true)
  }

  const end = () => {
    drawing.current = false
  }

  const clear = () => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    setDirty(false)
  }

  const saveCanvas = async () => {
    const canvas = canvasRef.current
    if (!canvas || !dirty) return
    setBusy(true)
    setError('')
    try {
      await onSave({ dataUrl: canvas.toDataURL('image/png') })
      setDirty(false)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save signature')
    } finally {
      setBusy(false)
    }
  }

  const saveFile = async (file: File | null) => {
    if (!file) return
    setBusy(true)
    setError('')
    try {
      await onSave({ file })
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not upload signature')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-2 rounded-xl border border-[#E2E6F0] p-3">
      <div className="flex items-center justify-between gap-2">
        <div className="text-sm font-medium text-[#1B1C1E]">{label}</div>
        {valueUrl ? <img src={valueUrl} alt="" className="h-8 max-w-[120px] object-contain" /> : null}
      </div>
      <canvas
        ref={canvasRef}
        width={520}
        height={140}
        className="h-28 w-full touch-none rounded-lg border border-dashed border-[#C8CEDF] bg-white"
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={end}
        onPointerLeave={end}
      />
      <div className="flex flex-wrap items-center gap-2">
        <label className="cursor-pointer rounded-lg border border-[#E2E6F0] px-3 py-1.5 text-xs">
          Upload image
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={(e) => void saveFile(e.target.files?.[0] || null)}
          />
        </label>
        <button type="button" onClick={clear} className="rounded-lg border border-[#E2E6F0] px-3 py-1.5 text-xs">
          Clear
        </button>
        <button
          type="button"
          disabled={!dirty || busy}
          onClick={() => void saveCanvas()}
          className="rounded-lg bg-[#1A2BC2] px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
        >
          {busy ? 'Saving…' : 'Save signature'}
        </button>
      </div>
      {error ? <p className="text-xs text-red-600">{error}</p> : null}
    </div>
  )
}
