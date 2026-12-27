import { requirePermission, jsonError, IdStudioAuthError } from '@/lib/idstudio/tenant/context'
import { isPaystackConfigured, verifyTransaction } from '@/lib/paystack'
import { fulfillIdStudioPayment, readPaystackMetadata } from '@/lib/idstudio/billing/fulfill'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export async function GET(request: Request) {
  try {
    const ctx = await requirePermission('billing.manage', { request })
    if (!isPaystackConfigured()) {
      throw new IdStudioAuthError('Paystack is not configured', 503, 'PAYSTACK_UNCONFIGURED')
    }
    const reference = new URL(request.url).searchParams.get('reference')?.trim()
    if (!reference) throw new IdStudioAuthError('Reference is required', 400, 'VALIDATION')

    const verified = await verifyTransaction(reference)
    const meta = readPaystackMetadata(verified.data.metadata)
    if (meta.organizationId && meta.organizationId !== ctx.organizationId) {
      throw new IdStudioAuthError('Payment does not belong to this workspace', 403, 'FORBIDDEN')
    }
    if (verified.data.status !== 'success') {
      return Response.json({ status: 'failed', reference })
    }
    const result = await fulfillIdStudioPayment(ctx.payload, reference)
    return Response.json({ status: result.ok ? 'paid' : 'failed', ...result })
  } catch (e) {
    return jsonError(e)
  }
}
