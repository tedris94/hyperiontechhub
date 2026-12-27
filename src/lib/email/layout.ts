/**
 * Shared, brand-aware transactional email layout.
 *
 * Every outgoing email (password reset, careers, HR, contact, donations…) is rendered
 * through `renderEmail` so they share one table-based, inline-styled, Outlook/Gmail-safe
 * template plus an auto-generated plain-text alternative.
 */

export type EmailBrand = {
  name: string
  /** Small line under the name in the header band */
  tagline: string
  /** Header background */
  dark: string
  /** Buttons, links, title accent */
  accent: string
  /** Thin accent rule + highlights */
  gold: string
  /** Absolute URL of a logo image (optional) */
  logoUrl?: string
  /** Shown in the footer */
  contactEmail: string
  address?: string
  siteUrl: string
  siteLabel: string
}

export type EmailBlock =
  | { type: 'p'; text: string }
  | { type: 'button'; label: string; url: string }
  | { type: 'details'; rows: Array<[string, string]> }
  | { type: 'callout'; text: string; tone?: 'info' | 'warn' | 'success' }
  | { type: 'note'; text: string }
  | { type: 'link'; label: string; url: string }

export type RenderEmailOptions = {
  brand?: EmailBrand
  /** Hidden inbox preview text */
  preheader?: string
  title: string
  greeting?: string
  blocks: EmailBlock[]
  /** Replaces the default "automated message" footer note */
  footerNote?: string
  /** Overrides the contact email shown in the footer */
  contactEmail?: string
}

export function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function trimSlashes(url: string): string {
  let out = url.trim()
  while (out.endsWith('/')) out = out.slice(0, -1)
  return out
}

function envFlag(name: 'ICMS_DEPLOY_MODE' | 'ICMS_STANDALONE'): string {
  // Static process.env access only (matches standalone.ts conventions).
  return (name === 'ICMS_DEPLOY_MODE' ? process.env.ICMS_DEPLOY_MODE : process.env.ICMS_STANDALONE) || ''
}

function isStandaloneDeploy(): boolean {
  const mode = envFlag('ICMS_DEPLOY_MODE').trim().toLowerCase()
  const flag = envFlag('ICMS_STANDALONE').trim().toLowerCase()
  return mode === 'standalone' || mode === 'dedicated' || flag === '1' || flag === 'true'
}

export function emailSiteUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    process.env.PAYLOAD_PUBLIC_SERVER_URL?.trim() ||
    (isStandaloneDeploy() ? 'https://anasbnmalikic.org' : 'https://www.hyperiontechhub.com')
  return trimSlashes(raw)
}

export type HyperionEmailArea = 'general' | 'careers' | 'hr'

export function hyperionBrand(area: HyperionEmailArea = 'general'): EmailBrand {
  const tagline =
    area === 'careers' ? 'Careers' : area === 'hr' ? 'People & HR' : 'Technology that moves you forward'
  const contactEmail =
    area === 'general'
      ? process.env.EMAIL_CONTACT?.trim() || 'info@hyperiontechhub.com'
      : process.env.CAREERS_REPLY_EMAIL?.trim() ||
        process.env.HR_NOTIFY_EMAIL?.trim()?.split(/[,;]/)[0]?.trim() ||
        'careers@hyperiontechhub.com'
  const siteUrl = emailSiteUrl()
  return {
    name: 'Hyperion Tech Hub',
    tagline,
    dark: '#0D0D52',
    accent: '#1A2BC2',
    gold: '#6C7BFF',
    contactEmail,
    siteUrl,
    siteLabel: siteUrl.replace(/^https?:\/\//, ''),
  }
}

export function centreBrand(): EmailBrand {
  const siteUrl = emailSiteUrl()
  return {
    name: process.env.EMAIL_BRAND_NAME?.trim() || 'Anas Bn Malik Islamic Centre',
    tagline: 'Worship · Education · Service to the Ummah',
    dark: '#07382B',
    accent: '#0F5A43',
    gold: '#C79A2C',
    logoUrl: `${siteUrl}/tenants/anas-bn-malik/logo.png`,
    contactEmail: process.env.EMAIL_CONTACT?.trim() || 'info@anasbnmalikic.org',
    address: 'AMSSCO Platinum City Estate, Galadimawa, Abuja',
    siteUrl,
    siteLabel: siteUrl.replace(/^https?:\/\//, ''),
  }
}

/** Centre-styled brand for a specific ICMS tenant (works on the multi-tenant SaaS too). */
export function tenantBrand(t: { name?: string | null; email?: string | null; slug?: string | null }): EmailBrand {
  const base = centreBrand()
  const isAnas = t.slug === 'anas-bn-malik'
  return {
    ...base,
    name: t.name?.trim() || base.name,
    contactEmail: t.email?.trim() || base.contactEmail,
    logoUrl: isAnas ? base.logoUrl : undefined,
    address: isAnas ? base.address : undefined,
  }
}

/** Brand for this deployment: the Islamic centre on a dedicated ICMS unit, Hyperion otherwise. */
export function resolveEmailBrand(area: HyperionEmailArea = 'general'): EmailBrand {
  return isStandaloneDeploy() ? centreBrand() : hyperionBrand(area)
}

/** "Assalamu alaikum Aisha," on the centre deployment, "Hi Aisha," on Hyperion. */
export function salutation(firstName?: string): string {
  const name = firstName?.trim()
  if (isStandaloneDeploy()) return name ? `Assalamu alaikum ${name},` : 'Assalamu alaikum,'
  return name ? `Hi ${name},` : 'Hello,'
}

function button(brand: EmailBrand, label: string, url: string): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:26px 0 8px;">
  <tr><td align="center" bgcolor="${brand.accent}" style="border-radius:8px;">
    <a href="${escapeHtml(url)}" target="_blank" style="display:inline-block;padding:13px 28px;font-family:Segoe UI,Helvetica,Arial,sans-serif;font-size:15px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:8px;">${escapeHtml(label)}</a>
  </td></tr>
</table>`
}

function details(brand: EmailBrand, rows: Array<[string, string]>): string {
  const body = rows
    .map(
      ([k, v], i) => `<tr>
      <td style="padding:11px 16px;font-size:13px;color:#6b7280;width:38%;vertical-align:top;${i ? 'border-top:1px solid #e8eaee;' : ''}">${escapeHtml(k)}</td>
      <td style="padding:11px 16px;font-size:14px;color:#1b1c1e;font-weight:600;vertical-align:top;${i ? 'border-top:1px solid #e8eaee;' : ''}">${escapeHtml(v)}</td>
    </tr>`,
    )
    .join('')
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:20px 0;background:#f7f8fa;border:1px solid #e8eaee;border-left:4px solid ${brand.gold};border-radius:8px;">${body}</table>`
}

function callout(brand: EmailBrand, text: string, tone: 'info' | 'warn' | 'success'): string {
  const palette = {
    info: { bg: '#f1f5ff', border: brand.accent, fg: '#1b1c1e' },
    warn: { bg: '#fff8e6', border: '#d99a00', fg: '#5c4300' },
    success: { bg: '#eefaf2', border: '#1e9e57', fg: '#14532d' },
  }[tone]
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:18px 0;background:${palette.bg};border-left:4px solid ${palette.border};border-radius:6px;">
  <tr><td style="padding:14px 16px;font-size:14px;line-height:1.6;color:${palette.fg};">${escapeHtml(text)}</td></tr>
</table>`
}

function renderBlock(brand: EmailBrand, b: EmailBlock): string {
  switch (b.type) {
    case 'p':
      return `<p style="margin:0 0 16px;font-size:15px;line-height:1.7;color:#2b2d31;">${escapeHtml(b.text).replace(/\n/g, '<br>')}</p>`
    case 'button':
      return button(brand, b.label, b.url)
    case 'details':
      return details(brand, b.rows)
    case 'callout':
      return callout(brand, b.text, b.tone || 'info')
    case 'note':
      return `<p style="margin:16px 0 0;font-size:12.5px;line-height:1.6;color:#6b7280;">${escapeHtml(b.text).replace(/\n/g, '<br>')}</p>`
    case 'link':
      return `<p style="margin:0 0 16px;font-size:13px;line-height:1.6;color:#6b7280;">${escapeHtml(b.label)}<br><a href="${escapeHtml(b.url)}" target="_blank" style="color:${brand.accent};word-break:break-all;">${escapeHtml(b.url)}</a></p>`
  }
}

function renderText(brand: EmailBrand, o: RenderEmailOptions, contactEmail: string): string {
  const lines: string[] = [brand.name.toUpperCase(), brand.tagline, '', o.title, '']
  if (o.greeting) lines.push(o.greeting, '')
  for (const b of o.blocks) {
    if (b.type === 'p' || b.type === 'note') lines.push(b.text, '')
    else if (b.type === 'callout') lines.push(`>> ${b.text}`, '')
    else if (b.type === 'button') lines.push(`${b.label}: ${b.url}`, '')
    else if (b.type === 'link') lines.push(`${b.label} ${b.url}`, '')
    else if (b.type === 'details') {
      for (const [k, v] of b.rows) lines.push(`${k}: ${v}`)
      lines.push('')
    }
  }
  lines.push('--', brand.name, `${brand.siteLabel} · ${contactEmail}`)
  if (brand.address) lines.push(brand.address)
  lines.push(o.footerNote || 'This is an automated message. Please do not share links or codes from it.')
  return lines.join('\n')
}

export function renderEmail(options: RenderEmailOptions): { html: string; text: string } {
  const brand = options.brand || resolveEmailBrand()
  const contactEmail = options.contactEmail || brand.contactEmail
  const logo = brand.logoUrl
    ? `<img src="${escapeHtml(brand.logoUrl)}" alt="${escapeHtml(brand.name)}" width="44" height="44" style="display:block;border:0;border-radius:50%;background:#ffffff;" />`
    : ''
  const header = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
      ${logo ? `<td width="56" valign="middle" style="padding-right:12px;">${logo}</td>` : ''}
      <td valign="middle">
        <p style="margin:0;font-family:Georgia,'Times New Roman',serif;font-size:20px;font-weight:700;letter-spacing:0.2px;color:#ffffff;">${escapeHtml(brand.name)}</p>
        <p style="margin:4px 0 0;font-size:12px;letter-spacing:0.6px;text-transform:uppercase;color:${brand.gold};">${escapeHtml(brand.tagline)}</p>
      </td></tr></table>`

  const body = options.blocks.map((b) => renderBlock(brand, b)).join('\n')
  const preheader = options.preheader
    ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;font-size:1px;line-height:1px;">${escapeHtml(options.preheader)}&#8199;&#847;&#8199;&#847;&#8199;&#847;</div>`
    : ''

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="x-apple-disable-message-reformatting" />
<title>${escapeHtml(options.title)}</title>
</head>
<body style="margin:0;padding:0;background:#eef0f3;font-family:Segoe UI,Helvetica,Arial,sans-serif;color:#1b1c1e;-webkit-text-size-adjust:100%;">
${preheader}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#eef0f3;padding:28px 12px;">
  <tr><td align="center">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;background:#ffffff;border-radius:14px;overflow:hidden;box-shadow:0 2px 10px rgba(16,24,40,0.08);">
      <tr><td style="background:${brand.dark};padding:24px 32px;">${header}</td></tr>
      <tr><td style="height:4px;line-height:4px;font-size:0;background:${brand.gold};">&nbsp;</td></tr>
      <tr><td style="padding:34px 32px 10px;">
        <h1 style="margin:0 0 20px;font-family:Georgia,'Times New Roman',serif;font-size:24px;line-height:1.3;color:${brand.dark};">${escapeHtml(options.title)}</h1>
        ${options.greeting ? `<p style="margin:0 0 16px;font-size:15px;line-height:1.7;color:#2b2d31;">${escapeHtml(options.greeting)}</p>` : ''}
        ${body}
      </td></tr>
      <tr><td style="padding:8px 32px 30px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top:1px solid #e8eaee;">
          <tr><td style="padding-top:20px;font-size:12.5px;line-height:1.7;color:#6b7280;">
            <strong style="color:#2b2d31;">${escapeHtml(brand.name)}</strong><br>
            ${brand.address ? `${escapeHtml(brand.address)}<br>` : ''}
            <a href="mailto:${escapeHtml(contactEmail)}" style="color:${brand.accent};text-decoration:none;">${escapeHtml(contactEmail)}</a> &nbsp;·&nbsp;
            <a href="${escapeHtml(brand.siteUrl)}" style="color:${brand.accent};text-decoration:none;">${escapeHtml(brand.siteLabel)}</a>
            <br><span style="color:#9ca3af;">${escapeHtml(options.footerNote || 'This is an automated message. Please do not share links or codes from it.')}</span>
          </td></tr>
        </table>
      </td></tr>
    </table>
    <p style="margin:16px 0 0;font-size:11.5px;color:#9ca3af;">&copy; ${new Date().getFullYear()} ${escapeHtml(brand.name)}. All rights reserved.</p>
  </td></tr>
</table>
</body>
</html>`

  return { html, text: renderText(brand, options, contactEmail) }
}
