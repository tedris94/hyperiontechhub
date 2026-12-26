import { getPayload } from 'payload'
import config from '@payload-config'
import { getDeploymentMode } from '@/lib/idstudio/config/env'

export async function GET() {
  return Response.json({
    status: 'ok',
    service: 'hyperion-id-studio',
    version: process.env.npm_package_version || '0.1.0',
    deploymentMode: getDeploymentMode(),
    time: new Date().toISOString(),
  })
}

export async function HEAD() {
  return new Response(null, { status: 200 })
}

void config
void getPayload
