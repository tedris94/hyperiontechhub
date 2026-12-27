/**
 * cPanel / Passenger entry for ICMS standalone (and full Hyperion) deploys.
 *
 * Setup Node.js App → Application startup file: server.js
 * Application mode: Production (NODE_ENV=production).
 *
 * Requires a prior `npm run build`. Local/Vercel can keep using `npm run start`.
 */
// Must stay first: works around `open EEXIST` from process.stdin under cPanel lsnode.
import './scripts/lsnode-stdin-fix.mjs'
import { createServer } from 'node:http'
import { readFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { parse } from 'node:url'
import next from 'next'

function loadRuntimeEnv() {
  const file = resolve(process.cwd(), '.env.production')
  if (!existsSync(file)) return
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const eq = trimmed.indexOf('=')
    if (eq < 1) continue
    const key = trimmed.slice(0, eq).trim()
    let value = trimmed.slice(eq + 1).trim()
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1)
    }
    if (!process.env[key]) process.env[key] = value
  }
}

loadRuntimeEnv()

const dev = process.env.NODE_ENV !== 'production'
const hostname = process.env.HOSTNAME || '0.0.0.0'
const port = Number.parseInt(process.env.PORT || '3000', 10)

const app = next({ dev, hostname, port })
const handle = app.getRequestHandler()

app
  .prepare()
  .then(() => {
    createServer(async (req, res) => {
      try {
        const parsedUrl = parse(req.url, true)
        await handle(req, res, parsedUrl)
      } catch (err) {
        console.error('Error occurred handling', req.url, err)
        res.statusCode = 500
        res.end('internal server error')
      }
    }).listen(port, hostname, () => {
      console.log(`> Ready on http://${hostname}:${port}`)
    })
  })
  .catch((err) => {
    console.error('Failed to start Next.js server', err)
    process.exit(1)
  })
