export class IdStudioApiError extends Error {
  status: number
  code: string
  constructor(message: string, status: number, code = 'ERROR') {
    super(message)
    this.status = status
    this.code = code
  }
}

export async function idstudioFetch<T = unknown>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    credentials: 'include',
    ...init,
    headers: {
      ...(init?.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...(init?.headers || {}),
    },
  })
  const contentType = res.headers.get('content-type') || ''
  if (!res.ok) {
    let message = `Request failed (${res.status})`
    let code = 'ERROR'
    if (contentType.includes('application/json')) {
      const data = await res.json().catch(() => ({}))
      message = data?.error?.message || data?.message || data?.errors?.[0]?.message || message
      code = data?.error?.code || code
    }
    throw new IdStudioApiError(message, res.status, code)
  }
  if (contentType.includes('application/json')) return (await res.json()) as T
  return undefined as T
}

export async function idstudioDownload(path: string, filename: string, init?: RequestInit) {
  const res = await fetch(path, { credentials: 'include', ...init })
  if (!res.ok) {
    const data = await res.json().catch(() => ({}))
    throw new IdStudioApiError(data?.error?.message || 'Download failed', res.status)
  }
  const blob = await res.blob()
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)
}

export function apiErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong'
}
