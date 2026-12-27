import { requirePermission, jsonError, IdStudioAuthError } from '@/lib/idstudio/tenant/context'
import { rateLimit } from '@/lib/idstudio/rateLimit'
import { inspireDesignFromGemini } from '@/lib/idstudio/inspire'

export async function POST(request: Request) {
  try {
    const ctx = await requirePermission('template.update', { request })
    const ip = request.headers.get('x-forwarded-for') || ctx.user.id
    if (!rateLimit(`inspire:${ctx.organizationId}:${ip}`, 8, 60_000)) {
      throw new IdStudioAuthError('Too many design generations. Try again shortly.', 429, 'RATE_LIMIT')
    }

    const contentType = request.headers.get('content-type') || ''
    let prompt = ''
    let imageBase64: string | undefined
    let mimeType: string | undefined

    if (contentType.includes('multipart/form-data')) {
      const form = await request.formData()
      prompt = String(form.get('prompt') || '')
      const file = form.get('image')
      if (file instanceof File) {
        if (file.size > 4_500_000) throw new IdStudioAuthError('Inspiration image must be under 4.5MB', 400, 'VALIDATION')
        mimeType = file.type || 'image/jpeg'
        if (!mimeType.startsWith('image/')) throw new IdStudioAuthError('Upload a PNG, JPG, or WEBP inspiration image', 400, 'VALIDATION')
        imageBase64 = Buffer.from(await file.arrayBuffer()).toString('base64')
      }
    } else {
      const body = (await request.json()) as { prompt?: string }
      prompt = body.prompt || ''
    }

    if (!prompt.trim() && !imageBase64) {
      throw new IdStudioAuthError('Upload an inspiration image or describe the design.', 400, 'VALIDATION')
    }

    const design = await inspireDesignFromGemini({ prompt, imageBase64, mimeType })
    return Response.json({ design })
  } catch (e) {
    if (e instanceof Error && !(e instanceof IdStudioAuthError) && /GEMINI_API_KEY|Gemini/.test(e.message)) {
      return Response.json({ error: { message: e.message, code: 'GEMINI' } }, { status: 503 })
    }
    return jsonError(e)
  }
}
