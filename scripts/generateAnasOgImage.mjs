import sharp from 'sharp'
import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const logoPath = path.join(root, 'public/tenants/anas-bn-malik/logo.png')
const outPath = path.join(root, 'public/tenants/anas-bn-malik/og.png')

const W = 1200
const H = 630
const logoSize = 280

const logo = await sharp(logoPath)
  .resize(logoSize, logoSize, {
    fit: 'contain',
    background: { r: 0, g: 0, b: 0, alpha: 0 },
  })
  .png()
  .toBuffer()

const svg = Buffer.from(`<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#07382B"/>
      <stop offset="100%" stop-color="#0F5A43"/>
    </linearGradient>
  </defs>
  <rect width="100%" height="100%" fill="url(#g)"/>
  <rect x="48" y="48" width="${W - 96}" height="${H - 96}" fill="none" stroke="#C79A2C" stroke-width="2" opacity="0.55"/>
  <text x="50%" y="520" text-anchor="middle" font-family="Georgia, serif" font-size="42" fill="#FAF8F2">Anas Bin Malik Islamic Centre</text>
  <text x="50%" y="568" text-anchor="middle" font-family="Arial, sans-serif" font-size="22" letter-spacing="4" fill="#C79A2C">WORSHIP  ·  KNOWLEDGE  ·  SERVICE</text>
</svg>`)

await sharp(svg)
  .composite([
    {
      input: logo,
      top: Math.round((H - logoSize) / 2) - 40,
      left: Math.round((W - logoSize) / 2),
    },
  ])
  .png({ quality: 90 })
  .toFile(outPath)

const meta = await sharp(outPath).metadata()
console.log('wrote', outPath, `${meta.width}x${meta.height}`, fs.statSync(outPath).size)
