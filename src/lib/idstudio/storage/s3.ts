/**
 * S3-compatible PUT. Prefers Supabase Storage REST when those env vars exist.
 * Otherwise uses a simple unsigned/path-style PUT only when S3_PUBLIC_UPLOAD=1.
 */
export async function putS3Object(key: string, body: Buffer, mimeType: string): Promise<string> {
  const endpoint = process.env.S3_ENDPOINT!.replace(/\/$/, '')
  const bucket = process.env.S3_BUCKET!
  const accessKey = process.env.S3_ACCESS_KEY_ID
  const secretKey = process.env.S3_SECRET_ACCESS_KEY

  const supabaseUrl = process.env.SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (supabaseUrl && serviceKey) {
    const res = await fetch(`${supabaseUrl}/storage/v1/object/${bucket}/${key}`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${serviceKey}`,
        apikey: serviceKey,
        'Content-Type': mimeType,
        'x-upsert': 'true',
      },
      body: new Uint8Array(body),
    })
    if (!res.ok) {
      const text = await res.text()
      throw new Error(`Storage upload failed: ${res.status} ${text}`)
    }
    return `${supabaseUrl}/storage/v1/object/public/${bucket}/${key}`
  }

  if (process.env.S3_PUBLIC_UPLOAD === '1' && accessKey) {
    const url = `${endpoint}/${bucket}/${key}`
    const res = await fetch(url, {
      method: 'PUT',
      headers: {
        'Content-Type': mimeType,
        Authorization: `Bearer ${secretKey || accessKey}`,
      },
      body: new Uint8Array(body),
    })
    if (!res.ok) {
      throw new Error(`S3 upload failed: ${res.status}`)
    }
    return url
  }

  throw new Error('S3 is configured but no supported upload credentials were found')
}
