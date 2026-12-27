/**
 * Reset (or create) the standalone ICMS super admin password.
 *
 * Usage (on the cPanel app shell, env already loaded by the Node app / exported):
 *   RESET_PASSWORD='new-password' npx tsx scripts/resetIcmsSuperAdminPassword.ts
 *
 * Email defaults to SEED_SUPER_ADMIN_EMAIL (or superadmin@hyperiontechhub.com).
 * Unlike `seed:icms-standalone`, this DOES overwrite an existing user's password.
 */
import { loadProjectEnv } from './loadEnv.js'
import { prepareDatabaseUri } from './resolveDbUri.js'

async function main() {
  const root = loadProjectEnv()
  process.chdir(root)
  delete process.env.PAYLOAD_MIGRATING
  process.env.PAYLOAD_DB_PUSH = '0'

  const email = (process.env.SEED_SUPER_ADMIN_EMAIL || 'superadmin@hyperiontechhub.com').trim().toLowerCase()
  const password = process.env.RESET_PASSWORD
  if (!password || password.length < 8) {
    console.error('Set RESET_PASSWORD (min 8 characters).')
    process.exit(1)
  }
  if (!process.env.DATABASE_URI) {
    console.error('DATABASE_URI is required.')
    process.exit(1)
  }
  process.env.DATABASE_URI = await prepareDatabaseUri(process.env.DATABASE_URI)

  const { getPayload } = await import('payload')
  const { default: config } = await import('@payload-config')
  const payload = await getPayload({ config, cron: false, key: `reset-superadmin:${Date.now()}` })

  const existing = await payload.find({
    collection: 'users',
    where: { email: { equals: email } },
    limit: 1,
    overrideAccess: true,
    depth: 0,
  })

  if (existing.totalDocs > 0) {
    await payload.update({
      collection: 'users',
      id: existing.docs[0].id,
      data: { password },
      overrideAccess: true,
    })
    console.log('Password reset for', email)
  } else {
    await payload.create({
      collection: 'users',
      data: { email, password, fullName: 'Super Admin', role: 'super_admin' },
      overrideAccess: true,
    })
    console.log('Created super admin', email)
  }
  process.exit(0)
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
