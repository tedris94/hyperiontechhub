import { getPayload } from 'payload'
import config from '@payload-config'

export async function GET() {
  try {
    const payload = await getPayload({ config })
    await payload.find({
      collection: 'idstudio-organizations',
      limit: 1,
      overrideAccess: true,
    })
    return Response.json({
      ready: true,
      database: 'ok',
      queue: process.env.REDIS_URL ? 'redis' : 'in-process',
      storage: process.env.S3_ENDPOINT ? 's3' : 'local',
    })
  } catch (e) {
    console.error('[idstudio.ready]', e)
    return Response.json({ ready: false, database: 'error' }, { status: 503 })
  }
}
