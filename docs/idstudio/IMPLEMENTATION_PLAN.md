# Hyperion ID Studio — Implementation Plan

## Stack adaptation

| Spec | Hub reality | Decision |
|------|-------------|----------|
| Prisma | Payload Postgres | Payload collections + services |
| New auth | Payload users | Memberships + RBAC on top |
| hyperionid.com | hyperiontechhub.com | `id.hyperiontechhub.com` |
| Docker Day 1 | Vercel | Dockerfile in hardening; Vercel remains |

## Phases

### Phase 0 — Docs
ARCHITECTURE.md, IMPLEMENTATION_PLAN.md, supporting docs.

### Phase 1 — Foundation
Route group, CSS tokens, middleware `id` host, organizations/memberships, TenantContext, seed, isolation tests, port auth shell UI.

### Phase 2 — Employees
CRUD, departments, branches, photo upload, CSV import APIs + UI.

### Phase 3–4 — Templates & Designer
TemplateVersion JSON (`DesignElement`), system templates, port Designer with autosave.

### Phase 5–6 — Cards & Verification
Generation jobs, renderer stubs → real render, public verification tokens.

### Phase 7–11 — SaaS & Enterprise
Brand kit, plans/usage/billing abstraction, domains, dedicated mode, API keys/webhooks, platform admin.

### Phase 12 — Hardening
Docker, health endpoints, security docs, tenant-isolation CI tests.

## Definition of done (acceptance)

See product spec §78. Minimum for each phase: typecheck-clean new modules, tenant filter on every org query, Figma UI preserved for shipped screens.

## Seed orgs (fictional)

1. Hyperion Technologies (`hyperion-tech`)
2. Bright Olivelight Schools (`bright-olivelight`)
3. Demo Security Company (`demo-security`)
