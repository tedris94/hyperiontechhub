'use client'

import { useEffect, useState } from 'react'

interface VerifyResult {
  result: string
  public?: {
    organization?: string
    employeeName?: string
    employeeId?: string
    jobTitle?: string
    cardStatus?: string
    issueDate?: string
    expiryDate?: string
    cardNumber?: string
  } | null
  message?: string
}

export default function Verification({ token: tokenProp }: { token?: string }) {
  const [input, setInput] = useState(tokenProp || '')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<VerifyResult | null>(null)

  const extractToken = (value: string) => {
    const trimmed = value.trim()
    const parts = trimmed.split('/').filter(Boolean)
    return parts[parts.length - 1] || trimmed
  }

  const verify = async (raw = input) => {
    const token = extractToken(raw)
    if (!token) return
    setLoading(true)
    try {
      const res = await fetch(`/api/idstudio/v1/verifications/${encodeURIComponent(token)}`)
      const data = (await res.json()) as VerifyResult
      setResult(data)
    } catch {
      setResult({ result: 'NOT_FOUND', message: 'Verification failed' })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (tokenProp) void verify(tokenProp)
  }, [tokenProp])

  const status = result?.result || ''
  const ok = status === 'VALID'
  const verifyUrl =
    typeof window !== 'undefined' && (tokenProp || input)
      ? `${window.location.origin}${window.location.pathname.startsWith('/idstudio') ? '/idstudio' : ''}/verify/${encodeURIComponent(extractToken(tokenProp || input))}`
      : ''

  return (
    <div className="min-h-screen bg-[#F8F9FC] flex items-center justify-center p-6">
      <div className="w-full max-w-lg bg-white border border-[#E2E6F0] rounded-2xl p-6 space-y-4">
        <h1 className="font-display font-bold text-2xl">Verify an ID card</h1>
        <p className="text-sm text-[#6B7080]">Scan the QR code or paste the verification link / token.</p>
        {!tokenProp ? (
          <div className="flex gap-2">
            <input value={input} onChange={(e) => setInput(e.target.value)} className="flex-1 border rounded-xl px-3 py-2 text-sm" placeholder="Token or verify URL" />
            <button onClick={() => void verify()} className="px-4 py-2 bg-[#1A2BC2] text-white rounded-xl text-sm">Verify</button>
          </div>
        ) : null}
        {loading ? <p className="text-sm text-[#1A2BC2]">Checking…</p> : null}
        {result ? (
          <div className={`rounded-xl p-4 ${ok ? 'bg-[#DCFCE7] text-[#166534]' : 'bg-[#FEE2E2] text-[#991B1B]'}`}>
            <div className="font-semibold">{ok ? 'Valid card' : status === 'NOT_FOUND' ? 'Card not found' : status}</div>
            {result.public?.employeeName ? (
              <div className="text-sm mt-2 space-y-1">
                <div>{result.public.employeeName}</div>
                <div>{result.public.employeeId} · {result.public.jobTitle}</div>
                <div>{result.public.organization}</div>
                <div>Card {result.public.cardNumber}</div>
              </div>
            ) : null}
            {ok && verifyUrl ? (
              <div className="mt-4 flex justify-center">
                <img
                  src={`/api/idstudio/v1/qr?value=${encodeURIComponent(verifyUrl)}`}
                  alt="Verification QR code"
                  className="h-36 w-36 rounded-xl border border-[#BBF7D0] bg-white p-2"
                />
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  )
}
