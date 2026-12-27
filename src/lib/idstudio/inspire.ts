import { CARD_H, CARD_W, ensureCompleteDesign, STARTER_DESIGN } from '@/lib/idstudio/designs'
import { isDesignDocument, isDesignElement, type DesignDocument, type DesignElement } from '@/lib/idstudio/schemas'

const ALLOWED_FONTS = new Set([
  'Outfit',
  'Inter',
  'JetBrains Mono',
  'Noto Naskh Arabic',
  'Noto Sans Arabic',
  'Amiri',
  'Cairo',
])

function clamp(value: unknown, min: number, max: number, fallback: number) {
  const num = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(num)) return fallback
  return Math.min(max, Math.max(min, num))
}

function sanitizeElement(raw: unknown, index: number): DesignElement | null {
  if (!raw || typeof raw !== 'object') return null
  const item = raw as DesignElement
  if (!isDesignElement({ ...item, id: item.id || `el-${index}`, x: Number(item.x) || 0, y: Number(item.y) || 0, width: Number(item.width) || 40, height: Number(item.height) || 16 })) {
    return null
  }
  return {
    id: String(item.id || `el-${index}`).slice(0, 64),
    type: item.type,
    x: clamp(item.x, 0, CARD_W, 0),
    y: clamp(item.y, 0, CARD_H, 0),
    width: clamp(item.width, 4, CARD_W, 40),
    height: clamp(item.height, 2, CARD_H, 16),
    rotation: clamp(item.rotation, -180, 180, 0),
    opacity: clamp(item.opacity, 0, 1, 1),
    content: typeof item.content === 'string' ? item.content.slice(0, 240) : undefined,
    binding: typeof item.binding === 'string' ? item.binding.slice(0, 64) : undefined,
    placeholder: typeof item.placeholder === 'string' ? item.placeholder.slice(0, 120) : undefined,
    fontSize: clamp(item.fontSize, 6, 36, 11),
    fontWeight: item.fontWeight,
    fontFamily: ALLOWED_FONTS.has(String(item.fontFamily)) ? item.fontFamily : 'Inter',
    color: typeof item.color === 'string' ? item.color.slice(0, 32) : undefined,
    bgColor: typeof item.bgColor === 'string' ? item.bgColor.slice(0, 32) : undefined,
    borderRadius: clamp(item.borderRadius, 0, 40, 0),
    align: item.align === 'center' || item.align === 'right' ? item.align : 'left',
    direction: item.direction === 'rtl' ? 'rtl' : 'ltr',
    locked: Boolean(item.locked),
    visible: item.visible !== false,
    zIndex: clamp(item.zIndex, 0, 80, index),
  }
}

export function sanitizeInspiredDesign(value: unknown): DesignDocument {
  const source = value && typeof value === 'object' ? (value as DesignDocument) : STARTER_DESIGN
  const front = (Array.isArray(source.front) ? source.front : []).map(sanitizeElement).filter(Boolean).slice(0, 40) as DesignElement[]
  const back = (Array.isArray(source.back) ? source.back : []).map(sanitizeElement).filter(Boolean).slice(0, 40) as DesignElement[]
  const design = ensureCompleteDesign({
    version: 1,
    canvas: { width: CARD_W, height: CARD_H, unit: 'px' },
    front: front.length ? front : STARTER_DESIGN.front,
    back: back.length ? back : STARTER_DESIGN.back,
  })
  if (!isDesignDocument(design)) return STARTER_DESIGN
  return design
}

export function extractJsonObject(text: string): unknown {
  const cleaned = text.replace(/```json|```/g, '').trim()
  const start = cleaned.indexOf('{')
  const end = cleaned.lastIndexOf('}')
  if (start < 0 || end <= start) throw new Error('Gemini did not return a design JSON object')
  return JSON.parse(cleaned.slice(start, end + 1))
}

export async function inspireDesignFromGemini(input: {
  prompt?: string
  imageBase64?: string
  mimeType?: string
}): Promise<DesignDocument> {
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY
  if (!apiKey) {
    throw new Error('Set GEMINI_API_KEY to generate designs from inspiration images.')
  }
  const model = process.env.GEMINI_MODEL || process.env.GEMINI_OCR_MODEL || 'gemini-2.0-flash'
  const instruction = `You design printable CR80 portrait ID cards for Hyperion ID Studio.
Return ONLY JSON for a DesignDocument:
{"version":1,"canvas":{"width":280,"height":445,"unit":"px"},"front":[...],"back":[...]}
Each element: id, type (shape|text|photo|logo|qr|barcode), x, y, width, height, zIndex, and type-specific fields.
Canvas is 280x445 px. Keep important content inside 12px margins.
Use dynamic bindings when showing live data: employee.name, employee.id, employee.job_title, employee.department, employee.photo, employee.address, employee.emergency_contact, org.name, org.address, org.phone, card.number, card.issued, card.expiry, card.verify_url.
The BACK must follow Nigerian government / NIMC identity-card reverse practice: national green-white-green bands (#008751), address/town/LGA/state, next of kin, holder signature, authorised officer signature, card serial, issue date, property/return notice, QR verification, and a barcode of the staff number.
If the inspiration is Islamic or Arabic, use Noto Naskh Arabic or Amiri, set direction to rtl, and include bilingual Arabic labels.
Do not include photographs of real people as image URLs. Use photo/logo/qr/barcode element types instead.
User brief: ${input.prompt || 'Create a professional Nigerian institutional ID card inspired by the uploaded reference.'}`

  const parts: Array<Record<string, unknown>> = [{ text: instruction }]
  if (input.imageBase64) {
    parts.push({
      inline_data: {
        mime_type: input.mimeType || 'image/jpeg',
        data: input.imageBase64,
      },
    })
  }

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts }],
        generationConfig: { temperature: 0.4, responseMimeType: 'application/json' },
      }),
    },
  )
  const json = await res.json()
  if (!res.ok) {
    throw new Error(json?.error?.message || `Gemini request failed (${res.status})`)
  }
  const text = json?.candidates?.[0]?.content?.parts?.map((part: { text?: string }) => part.text || '').join('\n') || ''
  return sanitizeInspiredDesign(extractJsonObject(text))
}
