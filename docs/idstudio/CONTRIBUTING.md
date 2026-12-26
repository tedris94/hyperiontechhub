# Contributing to ID Studio

1. Keep UI fidelity with Figma Make sources under `Employee ID Card Maker`.
2. Put business logic in `src/lib/idstudio/services`, not React components.
3. Every org-owned query must filter by `organizationId` from TenantContext.
4. Add/update tenant-isolation tests for new resources.
5. After schema changes: `npm run db:push:idstudio` locally, then create a Payload migration for production.
