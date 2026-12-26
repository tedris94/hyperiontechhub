import config from '@payload-config'
import { createPayloadRequest } from 'payload'
import { cookies as nextCookies, headers as nextHeaders } from 'next/headers'
import type { User } from '@/payload-types'
import { PAYLOAD_TOKEN_COOKIE } from '@/constants/payload'
import { isAdminRole } from '@/lib/roleCatalog'

export { PAYLOAD_TOKEN_COOKIE, isAdminRole }

/** Build a Request from the current RSC/headers cookie jar for Payload auth. */
export async function getIncomingRequest(path = '/'): Promise<Request> {
  const h = await nextHeaders()
  const cookieStore = await nextCookies()
  const cookieHeader = h.get('cookie') || ''
  const token = cookieStore.get(PAYLOAD_TOKEN_COOKIE)?.value
  const host = h.get('host') || 'localhost:3000'
  const proto = h.get('x-forwarded-proto') || 'http'

  const headers = new Headers()
  if (cookieHeader) headers.set('cookie', cookieHeader)
  else if (token) headers.set('cookie', `${PAYLOAD_TOKEN_COOKIE}=${token}`)
  if (token) headers.set('Authorization', `JWT ${token}`)

  return new Request(`${proto}://${host}${path}`, { headers })
}

export async function getCurrentUser(request?: Request): Promise<User | null> {
  try {
    let reqIn = request ?? (await getIncomingRequest())
    // Behind the cPanel/Passenger proxy, cookie-only auth is not accepted by Payload for
    // API-route requests (same-origin checks), so promote the session cookie to a JWT header.
    if (!reqIn.headers.get('authorization')) {
      const m = (reqIn.headers.get('cookie') || '').match(
        new RegExp(`(?:^|;\\s*)${PAYLOAD_TOKEN_COOKIE}=([^;]+)`),
      )
      if (m?.[1]) {
        const headers = new Headers(reqIn.headers)
        headers.set('Authorization', `JWT ${decodeURIComponent(m[1])}`)
        reqIn = new Request(reqIn.url, { method: 'GET', headers })
      }
    }
    const req = await createPayloadRequest({
      config,
      request: reqIn,
      canSetHeaders: false,
    })
    return (req.user as User | null) ?? null
  } catch (error) {
    if (process.env.NODE_ENV === 'development') {
      console.error('[getCurrentUser]', error)
    }
    return null
  }
}
