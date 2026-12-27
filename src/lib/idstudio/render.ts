import fs from 'fs'
import path from 'path'
import QRCode from 'qrcode'
import { PDFDocument } from 'pdf-lib'
import sharp from 'sharp'
import type { DesignDocument, DesignElement } from '@/lib/idstudio/schemas'
import { resolveBinding, resolveImageSource, resolveText, type CardBindContext } from '@/lib/idstudio/bindings'
import { CARD_H, CARD_W, ensureCompleteDesign, isRtlFont, printPixelSize } from '@/lib/idstudio/designs'

const FONT_FILES: Array<[string, string, number]> = [
  ['Noto Naskh Arabic', 'NotoNaskhArabic-Regular.ttf', 400],
  ['Noto Naskh Arabic', 'NotoNaskhArabic-Bold.ttf', 700],
  ['Noto Sans Arabic', 'NotoSansArabic-Regular.ttf', 400],
  ['Noto Sans Arabic', 'NotoSansArabic-Bold.ttf', 700],
  ['Amiri', 'Amiri-Regular.ttf', 400],
  ['Amiri', 'Amiri-Bold.ttf', 700],
  ['Cairo', 'Cairo-Regular.ttf', 400],
]

function embeddedFontCss() {
  const dir = path.join(process.cwd(), 'public', 'idstudio', 'fonts')
  return FONT_FILES.map(([family, file, weight]) => {
    const full = path.join(dir, file)
    if (!fs.existsSync(full)) return ''
    const data = fs.readFileSync(full).toString('base64')
    return `@font-face{font-family:'${family}';src:url('data:font/ttf;base64,${data}');font-weight:${weight};}`
  }).join('')
}

function barcodeSvg(value: string, x: number, y: number, w: number, h: number, opacity: number) {
  const text = (value || 'ID').toUpperCase().replace(/[^A-Z0-9\-]/g, '') || 'ID'
  const bars: string[] = []
  let cursor = x + 4
  const unit = Math.max(1, (w - 8) / Math.max(40, text.length * 8))
  for (const ch of `*${text}*`) {
    const code = ch.charCodeAt(0)
    for (let bit = 0; bit < 7; bit++) {
      const wide = ((code >> bit) & 1) === 1
      const bw = wide ? unit * 1.8 : unit
      if (bit % 2 === 0) {
        bars.push(`<rect x="${cursor}" y="${y + 2}" width="${bw}" height="${h - 4}" fill="#111111" />`)
      }
      cursor += bw
      if (cursor > x + w - 4) break
    }
  }
  return `<g opacity="${opacity}"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#ffffff" />${bars.join('')}</g>`
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function parseColor(value: string | undefined, fallback: string): string {
  if (!value) return fallback
  return value
}

async function loadImageDataUrl(url: string | undefined): Promise<string | null> {
  if (!url) return null
  try {
    if (url.startsWith('data:')) return url
    const res = await fetch(url)
    if (!res.ok) return null
    const buf = Buffer.from(await res.arrayBuffer())
    const mime = res.headers.get('content-type') || 'image/png'
    return `data:${mime};base64,${buf.toString('base64')}`
  } catch {
    return null
  }
}

async function qrDataUrl(value: string, size: number): Promise<string> {
  const buf = await QRCode.toBuffer(value || 'https://id.hyperiontechhub.com/verify', {
    type: 'png',
    width: Math.max(64, Math.round(size)),
    margin: 0,
    errorCorrectionLevel: 'M',
  })
  return `data:image/png;base64,${buf.toString('base64')}`
}

async function elementSvg(
  element: DesignElement,
  ctx: CardBindContext,
  scale: number,
): Promise<string> {
  if (element.visible === false) return ''
  const x = element.x * scale
  const y = element.y * scale
  const w = element.width * scale
  const h = element.height * scale
  const opacity = element.opacity ?? 1
  const rotate = element.rotation ?? 0
  const transform =
    rotate !== 0 ? ` transform="rotate(${rotate} ${x + w / 2} ${y + h / 2})"` : ''
  const rx = (element.borderRadius || 0) * scale

  if (element.type === 'shape' || element.type === 'line') {
    return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${escapeXml(parseColor(element.bgColor, '#000000'))}" opacity="${opacity}"${transform} />`
  }

  if (element.type === 'text') {
    const text = resolveText(element.content, element.binding, ctx, element.placeholder)
    const fontSize = (element.fontSize || 12) * scale
    const rtl = element.direction === 'rtl' || isRtlFont(element.fontFamily)
    const align = element.align || (rtl ? 'right' : 'left')
    const anchor = align === 'center' ? 'middle' : align === 'right' || rtl ? 'end' : 'start'
    const tx = align === 'center' ? x + w / 2 : align === 'right' || rtl ? x + w : x
    const ty = y + h / 2 + fontSize * 0.35
    const family = `${element.fontFamily || 'Inter'}, 'Noto Naskh Arabic', 'Noto Sans Arabic', Arial, sans-serif`
    const weight = element.fontWeight || '400'
    const direction = rtl ? 'rtl' : 'ltr'
    return `<text x="${tx}" y="${ty}" fill="${escapeXml(parseColor(element.color, '#111111'))}" font-size="${fontSize}" font-family="${escapeXml(family)}" font-weight="${escapeXml(String(weight))}" text-anchor="${anchor}" direction="${direction}" opacity="${opacity}"${transform}>${escapeXml(text)}</text>`
  }

  if (element.type === 'barcode') {
    const value = resolveText(element.content, element.binding, ctx, element.placeholder)
    return barcodeSvg(value, x, y, w, h, opacity)
  }

  if (element.type === 'qr') {
    const href = await qrDataUrl(ctx.card.verifyUrl, w)
    return `<image href="${href}" x="${x}" y="${y}" width="${w}" height="${h}" opacity="${opacity}"${transform} />`
  }

  if (element.type === 'photo' || element.type === 'image' || element.type === 'logo') {
    const source =
      element.type === 'photo'
        ? ctx.employee.photoUrl
        : element.type === 'logo'
          ? ctx.org.logoUrl
          : resolveImageSource(element.binding, element.content, ctx)
    const signature = Boolean(element.binding?.includes('signature'))
    const href = await loadImageDataUrl(source)
    if (!href) {
      if (signature) return ''
      return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${escapeXml(parseColor(element.bgColor, '#E2E6F0'))}" opacity="${opacity}"${transform} />`
    }
    const clipId = `clip-${element.id.replace(/[^a-zA-Z0-9_-]/g, '')}`
    const fit = signature ? 'xMidYMid meet' : 'xMidYMid slice'
    return `<defs><clipPath id="${clipId}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" /></clipPath></defs><image href="${href}" x="${x}" y="${y}" width="${w}" height="${h}" preserveAspectRatio="${fit}" clip-path="url(#${clipId})" opacity="${opacity}"${transform} />`
  }

  return ''
}

export async function renderSidePng(
  design: DesignDocument,
  side: 'front' | 'back',
  ctx: CardBindContext,
): Promise<Buffer> {
  const complete = ensureCompleteDesign(design)
  const canvasW = complete.canvas?.width || CARD_W
  const canvasH = complete.canvas?.height || CARD_H
  const print = printPixelSize()
  const scale = print.width / canvasW
  const height = Math.round(canvasH * scale)
  const elements = [...(side === 'front' ? complete.front : complete.back)].sort(
    (a, b) => (a.zIndex || 0) - (b.zIndex || 0),
  )
  const parts: string[] = []
  for (const element of elements) {
    parts.push(await elementSvg(element, ctx, scale))
  }
  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${print.width}" height="${height}" viewBox="0 0 ${print.width} ${height}">
  <defs><style>${embeddedFontCss()}</style></defs>
  <rect width="100%" height="100%" fill="#ffffff" />
  ${parts.join('\n  ')}
</svg>`
  return sharp(Buffer.from(svg)).png().toBuffer()
}

export async function renderCardPdf(frontPng: Buffer, backPng: Buffer): Promise<Buffer> {
  const pdf = await PDFDocument.create()
  const mmToPt = (mm: number) => (mm / 25.4) * 72
  const pageW = mmToPt(53.98)
  const pageH = mmToPt(85.6)
  const front = await pdf.embedPng(frontPng)
  const back = await pdf.embedPng(backPng)
  const p1 = pdf.addPage([pageW, pageH])
  p1.drawImage(front, { x: 0, y: 0, width: pageW, height: pageH })
  const p2 = pdf.addPage([pageW, pageH])
  p2.drawImage(back, { x: 0, y: 0, width: pageW, height: pageH })
  return Buffer.from(await pdf.save())
}

export async function renderPrintSheetPdf(
  cards: { front: Buffer; back: Buffer }[],
): Promise<Buffer> {
  const pdf = await PDFDocument.create()
  const a4: [number, number] = [595.28, 841.89]
  const mmToPt = (mm: number) => (mm / 25.4) * 72
  const cardW = mmToPt(53.98)
  const cardH = mmToPt(85.6)
  const gap = 12
  const cols = 2
  const rows = 4
  const originX = (a4[0] - (cols * cardW + (cols - 1) * gap)) / 2
  const originY = (a4[1] - (rows * cardH + (rows - 1) * gap)) / 2

  for (let i = 0; i < cards.length; i += cols * rows) {
    const slice = cards.slice(i, i + cols * rows)
    for (const side of ['front', 'back'] as const) {
      const page = pdf.addPage(a4)
      for (let j = 0; j < slice.length; j++) {
        const col = j % cols
        const row = Math.floor(j / cols)
        const x = originX + col * (cardW + gap)
        const y = a4[1] - originY - (row + 1) * cardH - row * gap
        const img = await pdf.embedPng(slice[j][side])
        page.drawImage(img, { x, y, width: cardW, height: cardH })
      }
    }
  }
  return Buffer.from(await pdf.save())
}

export function previewBindContext(partial?: Partial<CardBindContext>): CardBindContext {
  return {
    employee: {
      name: 'Preview Employee',
      id: 'EMP-000',
      jobTitle: 'Staff',
      department: 'Operations',
      email: '',
      phone: '',
      photoUrl: '',
      address: '',
      emergencyContact: '',
      signatureUrl: '',
      custom: {},
      ...partial?.employee,
    },
    org: {
      name: 'Organization',
      address: '',
      phone: '',
      email: '',
      website: '',
      logoUrl: '',
      authorizedSignatureUrl: '',
      authorizedOfficerName: '',
      ...partial?.org,
    },
    card: {
      number: 'PREVIEW',
      issued: '',
      expiry: '',
      verifyUrl: 'https://id.hyperiontechhub.com/verify',
      ...partial?.card,
    },
  }
}

export { resolveBinding }
