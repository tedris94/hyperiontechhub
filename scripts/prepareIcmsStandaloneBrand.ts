/**
 * cPanel / standalone pre-build: force the browser tab icon to the locked
 * tenant logo. Shared hosts often still have an old Hyperion `src/app/icon.svg`
 * from a previous ZIP; Next will keep emitting `/icon.svg` until it is removed.
 *
 * Usage (on the server, before next build):
 *   npx tsx scripts/prepareIcmsStandaloneBrand.ts
 */
import fs from 'node:fs'
import path from 'node:path'
import { loadProjectEnv } from './loadEnv.js'

const root = loadProjectEnv()
const slug = (process.env.ICMS_TENANT_SLUG || 'anas-bn-malik').trim()
const logoPath = path.join(root, 'public', 'tenants', slug, 'logo.png')
const appDir = path.join(root, 'src', 'app')
const iconPng = path.join(appDir, 'icon.png')
const iconSvg = path.join(appDir, 'icon.svg')
const faviconIco = path.join(root, 'public', 'favicon.ico')
const faviconPng = path.join(root, 'public', 'favicon.png')

if (!fs.existsSync(logoPath)) {
  console.error(`Missing tenant logo: ${logoPath}`)
  process.exit(1)
}

if (fs.existsSync(iconSvg)) {
  fs.unlinkSync(iconSvg)
  console.log('Removed src/app/icon.svg (Hyperion mark)')
}

// Prefer a static PNG for cPanel builds. Dynamic icon.tsx + icon.png together can
 // confuse Next's metadata file conventions, so park the TSX while the PNG is active.
const iconTsx = path.join(appDir, 'icon.tsx')
const iconTsxBak = path.join(appDir, 'icon.tsx.saas-bak')
if (fs.existsSync(iconTsx)) {
  fs.renameSync(iconTsx, iconTsxBak)
  console.log('Parked src/app/icon.tsx → icon.tsx.saas-bak')
}

fs.copyFileSync(logoPath, iconPng)
console.log(`Wrote src/app/icon.png from tenants/${slug}/logo.png`)

// Browsers still request /favicon.ico aggressively; serve the same PNG bytes.
fs.copyFileSync(logoPath, faviconPng)
fs.copyFileSync(logoPath, faviconIco)
console.log('Wrote public/favicon.png and public/favicon.ico')

console.log('Brand assets ready — run next build next.')
