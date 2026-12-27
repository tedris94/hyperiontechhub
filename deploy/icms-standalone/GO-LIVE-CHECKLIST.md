# Anas bn Malik — dedicated unit go-live checklist

Use this when creating the **first** client-owned ICMS project (separate from Hyperion SaaS).

## Preconditions

- [ ] Dedicated Postgres / Supabase project created (not the SaaS DB)
- [ ] Object storage bucket ready (S3 or Supabase Storage)
- [ ] Client apex + `www` DNS ready to point at Vercel (or Node host / cPanel Node App)
- [ ] Hyperion operator mailbox chosen for `SEED_SUPER_ADMIN_EMAIL`
- [ ] If cPanel: Application startup file `server.js`, mode **Production**, env from [`anas-bn-malik.env.example`](./anas-bn-malik.env.example); see [README §7](./README.md)

## Vercel project

- [ ] New Vercel project from the same repo (suggested name: `icms-anas-bn-malik`)
- [ ] Env pasted from [`anas-bn-malik.env.example`](./anas-bn-malik.env.example) (Production)
- [ ] `NEXT_PUBLIC_SITE_URL`, `ICMS_PLATFORM_APEX`, `ICMS_PLATFORM_HOST` set to the live client domain
- [ ] `DATABASE_URI`, `PAYLOAD_SECRET`, S3_* filled with real secrets
- [ ] Custom domains attached (apex + www)
- [ ] First production deploy succeeded

## Seed (one-off against Production DB)

```bash
# On a machine with Production env loaded:
npm run migrate
npm run db:push:icms
npm run migrate
npm run seed:icms-standalone
```

- [ ] Migrate completed (core + ICMS alters)
- [ ] `db:push:icms` completed (creates `icms_tenants` on fresh DBs)
- [ ] Seed completed for `anas-bn-malik`
- [ ] Operator backdoor: `/admin` → `/login` → `/icms/admin/anas-bn-malik` (superadmin credentials)
- [ ] Contact email shows `info@anasbnmalikic.org` in footer / contact
- [ ] `/terms` and `/privacy` pages load from the footer

## Smoke test

- [ ] `/` shows Centre public site (not Hyperion hub)
- [ ] `/products`, `/icms/platform` redirect home
- [ ] Public header has no Login (with `ICMS_PUBLIC_LOGIN=false`)
- [ ] `/admin` and `/icms/admin/anas-bn-malik` require auth
- [ ] Media upload works (storage)

## After go-live

- [ ] Treat this deploy as source of truth for the client domain
- [ ] Keep SaaS `/icms/anas-bn-malik` as demo only (or retire later)
- [ ] Optional upgrade: `ICMS_PUBLIC_LOGIN=true` + client staff memberships
