import QRCode from 'qrcode'

export async function GET(request: Request) {
  const url = new URL(request.url)
  const value = (url.searchParams.get('value') || '').slice(0, 500)
  if (!value) {
    return Response.json({ error: { code: 'VALIDATION', message: 'value required' } }, { status: 400 })
  }
  const png = await QRCode.toBuffer(value, { type: 'png', width: 256, margin: 1 })
  return new Response(new Uint8Array(png), {
    headers: { 'Content-Type': 'image/png', 'Cache-Control': 'public, max-age=300' },
  })
}
