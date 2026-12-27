import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'
import { verifyPaystackWebhookSignature } from '@/lib/paystack'
import { fulfillIdStudioPayment, readPaystackMetadata } from '@/lib/idstudio/billing/fulfill'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export async function POST(request: Request) {
  try {
    const rawBody = await request.text()
    const signature = request.headers.get('x-paystack-signature')
    if (!verifyPaystackWebhookSignature(rawBody, signature)) {
      return NextResponse.json({ error: 'Invalid signature' }, { status: 401 })
    }
    const event = JSON.parse(rawBody) as {
      event?: string
      data?: { reference?: string; metadata?: unknown }
    }
    const reference = event.data?.reference
    const meta = readPaystackMetadata(event.data?.metadata)
    if (event.event === 'charge.success' && reference && (meta.product === 'idstudio' || reference.startsWith('IDS-'))) {
      const payload = await getPayload({ config })
      await fulfillIdStudioPayment(payload, reference)
    }
    return NextResponse.json({ received: true })
  } catch (e) {
    console.error('[idstudio/billing/webhook]', e)
    return NextResponse.json({ error: 'Webhook processing failed' }, { status: 500 })
  }
}
