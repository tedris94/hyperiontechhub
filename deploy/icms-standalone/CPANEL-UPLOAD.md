# cPanel ZIP upload (Anas standalone)

## Artifact

Latest pack (source for on-server install + build):

`deploy/icms-standalone/icms-anas-bn-malik-cpanel-*.zip`

Includes `public/tenants/anas-bn-malik/og.png` (1200×630) plus Open Graph / Twitter meta. Confirm cPanel env has `NEXT_PUBLIC_SITE_URL=https://anasbnmalikic.org` so share images resolve to absolute HTTPS URLs. WhatsApp caches previews — after deploy, re-share the link or append `?v=2` once.

**Included (required to build/run):** `package.json`, `package-lock.json`, `server.js`, `src/`, `public/`, `scripts/`, `next.config.mjs` (not `.ts` — cPanel Node venv cannot load TS config), Tailwind/TS config, `.npmrc`.

**Excluded:** `node_modules`, `.next`, `.git`, `.env*`, `docs/`, `supabase/`, `.github/`, Jest files, Docker/Vercel ops files, prior ZIPs.

## Upload

1. Empty Application root (or delete old extract), then extract the new ZIP so `package.json` and `server.js` sit **directly** in that folder.
2. Confirm Linux paths look normal: `ls src/components/DashboardLayout.tsx src/contexts/AuthContext.tsx` (must exist — not a broken `src\components` name from a Windows zip).
3. Do **not** leave the `.zip` file in Application root after extract.
4. On Create Application:
   - Startup file: `server.js`
   - Mode: **Production**
   - Node **20.x**
   - Application root/URL must match the real folder (e.g. `bosstaging.hyperiontechhub.com`)
5. Env must use **`DATABASE_URI`** (not `DATABASE_URL`). Generate secret:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Also set `PAYLOAD_SECRET`, `S3_*`, and seed admin vars (see [README.md](./README.md) §7).

6. CREATE → then (must include **dev** deps — Production `NODE_ENV` otherwise skips `tailwindcss` / TypeScript and the build fails):

```bash
npm install --include=dev --legacy-peer-deps
# Stop the Node app in cPanel first (frees process slots).

# Tab icon: older ZIPs leave Hyperion at src/app/icon.svg — replace before build:
rm -f src/app/icon.svg
cp -f public/tenants/anas-bn-malik/logo.png src/app/icon.png
cp -f public/tenants/anas-bn-malik/logo.png public/favicon.png
cp -f public/tenants/anas-bn-malik/logo.png public/favicon.ico

NEXT_BUILD_CPUS=1 NODE_OPTIONS='--no-deprecation --max-old-space-size=1536' npx next build
```

Confirm the build table lists `○ /icon.png`, **not** `○ /icon.svg`. Restart the Node app, then open the site in a private window (favicon cache is sticky).

`ICMS_DEPLOY_MODE=standalone` already defaults webpack/Next to 1 CPU; set `NEXT_BUILD_CPUS=1` explicitly if the env is not loaded in the shell.

7. Restart the Node app → `npm run migrate` → `npm run db:push:icms` → `npm run migrate` → `npm run seed:icms-standalone`.
