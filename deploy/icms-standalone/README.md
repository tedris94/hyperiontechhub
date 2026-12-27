# ICMS standalone — Anas bn Malik (first dedicated unit)

This folder is the **ops pack** for deploying Anas Bn Malik Islamic Centre as a client-owned site outside the Hyperion SaaS project, using the same repo.

## 1. Create a separate Vercel project

1. Import the same GitHub repo (`tedris94/hyperiontechhub`) into a **new** Vercel project (e.g. `icms-anas-bn-malik`).
2. Do **not** share the production Hyperion env; use the template below.
3. Attach the client domain (apex + `www`) to this project only.

## 2. Environment

Copy [`anas-bn-malik.env.example`](./anas-bn-malik.env.example) into the Vercel project env (Production + Preview as needed).

Minimum:

- `ICMS_DEPLOY_MODE=standalone`
- `ICMS_TENANT_SLUG=anas-bn-malik`
- `ICMS_PUBLIC_AT_ROOT=true`
- `ICMS_HIDE_PLATFORM=true`
- `ICMS_PUBLIC_LOGIN=false`
- `NEXT_PUBLIC_SITE_URL` = the live client URL
- `DATABASE_URI` + `PAYLOAD_SECRET`
- S3 / Supabase storage vars for media

## 3. Database

Prefer a **dedicated** Supabase (or Postgres) project for the client unit so SaaS and dedicated data stay isolated.

```bash
# Locally, with standalone env loaded (fresh Supabase project):
npm run migrate
npm run db:push:icms
npm run migrate
npm run seed:icms-standalone
```

`db:push:icms` creates ICMS tables (`icms_tenants`, etc.). Base `migrate` alone does not — later ICMS migrations only `ALTER` those tables.

On Vercel, run migrate/seed from CI or a one-off machine with the Production `DATABASE_URI`.

## 4. Verify

| URL | Expect |
|-----|--------|
| `https://{client-domain}/` | Anas public site (Centre branding) |
| `https://{client-domain}/products` | Redirects home (hub hidden) |
| `https://{client-domain}/icms/platform` | Redirects home |
| `https://{client-domain}/icms/admin/anas-bn-malik` | Centre admin (login required; not in public nav) |
| `https://{client-domain}/admin` | Redirects to operator login → ICMS admin (super-admin backdoor) |
| `https://{client-domain}/terms` · `/privacy` | Legal pages |

## 5. Hyperion maintenance access

Keep `SEED_SUPER_ADMIN_EMAIL` as a Hyperion operator mailbox. Staff Login stays off the public header until the client upgrades to self-serve CMS (`ICMS_PUBLIC_LOGIN=true` + memberships).

## 6. Relation to SaaS

The Hyperion SaaS project can keep serving `/icms/anas-bn-malik` as a demo. The dedicated unit is the **production centre website** for the client domain. Content will diverge unless you sync deliberately — treat dedicated as source of truth for that client after go-live.

## 7. cPanel Setup Node.js App (ZIP / VPS-style host)

PHP-only `public_html` hosting is **not** supported for standalone ICMS (SSR + hidden CMS). Use **Setup Node.js App**.

### Before CREATE

1. Upload and extract the app ZIP so **Application root** is the repo root (folder that contains `package.json` and root [`server.js`](../../server.js)). Do **not** point Application root at `deploy/icms-standalone`.
2. On the Create Application form:
   - **Node.js version:** 18+ (20.x is fine)
   - **Application mode:** **Production** (not Development)
   - **Application root:** e.g. `bosstaging.hyperiontechhub.com` (or the client subdomain folder)
   - **Application URL:** same subdomain
   - **Application startup file:** `server.js`
3. Add environment variables from [`anas-bn-malik.env.example`](./anas-bn-malik.env.example). For Hyperion staging, set hosts to the staging URL, for example:

```bash
ICMS_DEPLOY_MODE=standalone
ICMS_TENANT_SLUG=anas-bn-malik
ICMS_PUBLIC_AT_ROOT=true
ICMS_HIDE_PLATFORM=true
ICMS_PUBLIC_LOGIN=false
ICMS_ADMIN_ENABLED=true
NEXT_PUBLIC_SITE_URL=https://bosstaging.hyperiontechhub.com
ICMS_PLATFORM_APEX=hyperiontechhub.com
ICMS_PLATFORM_HOST=bosstaging.hyperiontechhub.com
DATABASE_URI=postgresql://...
PAYLOAD_SECRET=...at-least-48-chars...
S3_ENDPOINT=...
S3_BUCKET=media
S3_ACCESS_KEY_ID=...
S3_SECRET_ACCESS_KEY=...
S3_REGION=us-east-1
SEED_SUPER_ADMIN_EMAIL=...
SEED_SUPER_ADMIN_PASSWORD=...
```

Generate `PAYLOAD_SECRET` (48+ chars) with Node:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Paste the printed value into the cPanel env as `PAYLOAD_SECRET`.

Use Postgres/Supabase for **`DATABASE_URI`** (not `DATABASE_URL`) — not cPanel MySQL.

4. Click **CREATE**.

### After CREATE

In the Node app terminal / SSH with the app virtual environment activated:

```bash
# --include=dev is required: cPanel Production sets NODE_ENV=production and
# would skip tailwindcss/typescript (build fails with MODULE_NOT_FOUND).
# Stop the Node app in cPanel before build (avoids spawn EAGAIN on shared hosts).
npm install --include=dev --legacy-peer-deps

# Force Anas tab icon (removes leftover Hyperion src/app/icon.svg from older ZIPs):
rm -f src/app/icon.svg
cp -f public/tenants/anas-bn-malik/logo.png src/app/icon.png
cp -f public/tenants/anas-bn-malik/logo.png public/favicon.png
cp -f public/tenants/anas-bn-malik/logo.png public/favicon.ico

NEXT_BUILD_CPUS=1 NODE_OPTIONS='--no-deprecation --max-old-space-size=1536' npx next build
# Build route list must show /icon.png (not /icon.svg). Then Restart the Node app.
# Hard-refresh the browser (favicons cache hard): Ctrl+Shift+R or a private window.
```

Restart the Node application in cPanel, then one-off against the staging/production DB (env already loaded by the Node app or exported in the shell):

```bash
# Fresh DB: non-interactive create-only ICMS sync (no enum rename prompts)
npm run db:push:icms
npm run seed:icms-standalone
```

Smoke-test with [GO-LIVE-CHECKLIST.md](./GO-LIVE-CHECKLIST.md) against the Application URL.

Full engineering notes: [`src/lib/icms/ICMS-STANDALONE.md`](../../src/lib/icms/ICMS-STANDALONE.md)
