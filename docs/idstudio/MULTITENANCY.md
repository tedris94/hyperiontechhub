# Multi-tenancy

Every organization-owned row includes `organization` (Payload relationship → `idstudio-organizations`).

## Rules

1. Resolve tenant via `requireOrganizationAccess()` — never from untrusted body fields alone.
2. Queries always include `organization: { equals: ctx.organizationId }`.
3. Platform admins may cross tenants only on `/api/idstudio/v1/admin/*` routes.
4. Dedicated mode fixes primary org via env; still requires membership.

## Isolation test

User in Org A must receive 403/404 when accessing Org B employees, templates, cards, and photo URLs.
