import { getPayload } from 'payload'
import config from '@payload-config'
import { verifyCardToken } from '@/lib/idstudio/services/cards'
import { rateLimit } from '@/lib/idstudio/rateLimit'

type Ctx = { params: Promise<{ token: string }> }

export async function GET(request: Request, routeCtx: Ctx) {
  try {
    const { token } = await routeCtx.params
    const ip = request.headers.get('x-forwarded-for') || 'local'
    if (!rateLimit(`verify:${ip}`, 40, 60_000)) {
      return Response.json({ error: { code: 'RATE_LIMIT', message: 'Too many verification attempts' } }, { status: 429 })
    }
    const payload = await getPayload({ config })
    const userAgent = request.headers.get('user-agent') || undefined
    const result = await verifyCardToken(payload, token, { ip, userAgent })
    if (result.result === 'NOT_FOUND') {
      return Response.json(
        { result: 'NOT_FOUND', message: 'Card not found' },
        { status: 404 },
      )
    }
    return Response.json(result)
  } catch (e) {
    console.error('[verify]', e)
    return Response.json(
      { error: { code: 'INTERNAL', message: 'Verification failed' } },
      { status: 500 },
    )
  }
}
