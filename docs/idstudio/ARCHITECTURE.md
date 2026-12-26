# Hyperion ID Studio — Architecture

**Product:** Hyperion ID Studio  
**Tagline:** Design. Manage. Verify. Print.  
**Host:** `id.hyperiontechhub.com` (path fallback: `/idstudio`)  
**Codebase:** Modular monolith inside [hyperiontechhub.com](../../) (Next.js 15 + Payload CMS 3 + Postgres)

## Principles

1. **One codebase** supports multi-tenant SaaS and dedicated enterprise (`IDSTUDIO_DEPLOYMENT_MODE`).
2. **Payload is persistence**, not the security boundary — domain services + `TenantContext` enforce isolation.
3. **Never trust client `organizationId`** — resolve org from session membership / dedicated config.
4. **Figma Make UI is the visual source of truth** — do not replace with generic admin chrome.
5. **No Prisma** — the hub already uses Payload Postgres; dual ORMs are forbidden.

## High-level diagram

```mermaid
flowchart TB
  subgraph hosts [Hosts]
    Apex[www.hyperiontechhub.com]
    IdHost[id.hyperiontechhub.com]
    IcmsVanity["{tenant}.hyperiontechhub.com"]
  end
  subgraph app [Single Next.js + Payload App]
    Marketing["(frontend)"]
    IdStudio["(idstudio)"]
    Icms["(icms)"]
    PayloadAdmin["(payload) /admin"]
  end
  Apex --> Marketing
  IdHost -->|middleware rewrite| IdStudio
  IcmsVanity -->|middleware rewrite| Icms
  IdStudio --> Services[lib/idstudio]
  Services --> DB[(Postgres via Payload)]
  Services --> Storage[S3-compatible]
  Services --> Queue[JobQueue]
```

## Request lifecycle (org-owned APIs)

```mermaid
sequenceDiagram
  participant Client
  participant API as api/idstudio/v1
  participant Auth as requireAuthenticatedUser
  participant Tenant as TenantContext
  participant Perm as requirePermission
  participant Svc as DomainService
  participant Audit as AuditLog
  Client->>API: Request
  API->>Auth: Session / JWT
  Auth->>Tenant: Membership + org
  Tenant->>Perm: RBAC
  Perm->>Svc: Op scoped by organizationId
  Svc->>Audit: Record
  Svc-->>Client: Structured JSON
```

## Tenant resolution

| Mode | Behavior |
|------|----------|
| SaaS | Active org from membership cookie/header validated server-side; org switcher updates preferred org |
| Dedicated | `IDSTUDIO_PRIMARY_ORG_ID` fixes tenant; membership still required |
| Subdomain (Phase 9+) | `{org}.id.hyperiontechhub.com` maps hostname → org after DB verification |
| Custom domain | Validated `idstudio-domains` row only — never raw Host header trust |

Reserved product labels (never ICMS tenants): `id`, `idstudio`, `verify`, plus existing hub reserved set.

## Layers

| Path | Role |
|------|------|
| `src/app/(idstudio)/` | UI routes (ported Figma screens) |
| `src/app/api/idstudio/v1/` | Versioned HTTP API |
| `src/collections/idstudio/` | Payload schema |
| `src/lib/idstudio/tenant/` | `TenantContext` helpers |
| `src/lib/idstudio/permissions/` | RBAC maps |
| `src/lib/idstudio/services/` | Domain logic |
| `src/lib/idstudio/storage/` | S3-compatible abstraction |
| `src/lib/idstudio/queue/` | Async jobs |
| `src/lib/idstudio/billing/` | BillingProvider interface |
| `src/lib/idstudio/schemas/` | Zod / validation |

## Roles

`PLATFORM_ADMIN` · `ORGANIZATION_OWNER` · `ORGANIZATION_ADMIN` · `HR_MANAGER` · `DESIGNER` · `PRINTER` · `VIEWER`

Platform admin scope is global (orgs, plans, system templates). Organization roles never access `/idstudio/admin` APIs.

## Card generation pipeline

Employee + template selection → validate → enqueue job → render (PNG/JPG/PDF) → optional approval → store assets → audit.

Bulk work must not block HTTP; use `JobQueue`.

## Verification

Public `GET /idstudio/verify/[token]` and `GET /api/idstudio/v1/verifications/:token`.  
QR encodes verification URL only — never PII. Response is privacy-minimized.

## Dedicated vs SaaS

```
HYPERION PLATFORM
       |
  ┌────┴────┐
  SaaS    Dedicated
  Many orgs   One org
  Shared infra Dedicated DB/storage optional
  Same app code / same schema
```

## Related docs

- [IMPLEMENTATION_PLAN.md](./IMPLEMENTATION_PLAN.md)
- [MULTITENANCY.md](./MULTITENANCY.md)
- [SECURITY.md](./SECURITY.md)
- [DEPLOYMENT.md](./DEPLOYMENT.md)
- [API.md](./API.md)
- [ENVIRONMENT.md](./ENVIRONMENT.md)
