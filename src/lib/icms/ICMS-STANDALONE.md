# ICMS standalone (dedicated) deploy

Ship one Islamic centre as a **client-owned web unit** from the same Hyperion ICMS codebase — not a desktop app, not a second product rewrite.

## Modes

| Mode | Env | Public URL | CMS |
|------|-----|------------|-----|
| Hyperion SaaS (default) | unset / `saas` | `/icms/{slug}` or vanity domain on Hyperion | Shared platform |
| **Standalone** | `ICMS_DEPLOY_MODE=standalone` | `/` (recommended) | Hidden; same host `/icms/admin/{slug}` |

“Brochure + hidden CMS” means the client does not see Login in the header (`ICMS_PUBLIC_LOGIN=false`), while Hyperion (or a centre owner) can still open the admin URL for maintenance.

## Required environment
for 
```bash
ICMS_DEPLOY_MODE=standalone
ICMS_TENANT_SLUG=anas-bn-malik
ICMS_PUBLIC_AT_ROOT=true
ICMS_HIDE_PLATFORM=true
ICMS_PUBLIC_LOGIN=false
ICMS_ADMIN_ENABLED=true

NEXT_PUBLIC_SITE_URL=https://www.client-domain.org
ICMS_PLATFORM_APEX=client-domain.org
ICMS_PLATFORM_HOST=www.client-domain.org

DATABASE_URI=postgresql://...
PAYLOAD_SECRET=...at-least-48-chars...

# Media (required on Vercel)
S3_ENDPOINT=...
S3_BUCKET=media
S3_ACCESS_KEY_ID=...
S3_SECRET_ACCESS_KEY=...
S3_REGION=us-east-1

SEED_SUPER_ADMIN_EMAIL=you@hyperiontechhub.com
SEED_SUPER_ADMIN_PASSWORD=...
```

Optional aliases: `ICMS_STANDALONE=1` (same as deploy mode standalone).

## Behaviour

- Middleware rewrites `/…` → `/icms/{ICMS_TENANT_SLUG}/…` when `ICMS_PUBLIC_AT_ROOT=true`.
- Hub routes (`/products`, `/courses`, `/icms/platform`, …) redirect to the centre home.
- Admin stays on this deploy: `/icms/admin/{slug}` and Payload `/admin`.
- Public Login link forced off when `ICMS_PUBLIC_LOGIN=false` (default in standalone).
- `PLATFORM_HOST` / `PLATFORM_APEX` resolve from `ICMS_PLATFORM_*` or `NEXT_PUBLIC_SITE_URL` (no hard dependency on hyperiontechhub.com for client units).

## Seed (first boot)

From the repo root, with the standalone env loaded:

```bash
npm run seed:icms
# or dedicated helper:
npx tsx scripts/seedIcmsStandalone.ts
```

This upserts the locked tenant, demo content, and ensures a super-admin membership for maintenance.

## Hidden CMS URLs (do not put in public nav)

- Tenant admin: `{NEXT_PUBLIC_SITE_URL}/icms/admin/{ICMS_TENANT_SLUG}`
- Payload CMS: `{NEXT_PUBLIC_SITE_URL}/admin`
- Login: `{NEXT_PUBLIC_SITE_URL}/login?returnTo=/icms/admin/{slug}`

## Hosting

**Supported:** Vercel, Railway, Render, or a Node VPS / **cPanel Setup Node.js App** (SSR + Payload).

**cPanel:** Application startup file is root `server.js` (Passenger entry). Use Application mode **Production**, then `npm install --legacy-peer-deps`, `npm run build`, restart, migrate, and `npm run seed:icms-standalone`. See [`deploy/icms-standalone/README.md`](../../../deploy/icms-standalone/README.md) §7.

**Not the standard SKU:** PHP-only cPanel static hosting (breaks hidden CMS). Use a frozen export only as a special case.

## Local test

```bash
# .env.local
ICMS_DEPLOY_MODE=standalone
ICMS_TENANT_SLUG=anas-bn-malik
ICMS_PUBLIC_AT_ROOT=true
ICMS_HIDE_PLATFORM=true
ICMS_PUBLIC_LOGIN=false
NEXT_PUBLIC_SITE_URL=http://localhost:3000

npm run dev
```

Open `http://localhost:3000/` → Anas public site.  
Open `http://localhost:3000/icms/admin/anas-bn-malik` → admin (auth required).

## First client unit checklist (Anas example)

See [`deploy/icms-standalone/`](../../../deploy/icms-standalone/) for a ready env template and Vercel notes.
