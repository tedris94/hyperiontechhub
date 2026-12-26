# Hyperion ID Studio

Organization ID & Badge Management Platform.

**Design. Manage. Verify. Print.**

## Quick start

```bash
# From hyperiontechhub.com root
npm run db:push:idstudio
npm run seed:idstudio
npm run dev
```

Open:

- Path: http://localhost:3000/idstudio
- Host (after DNS / hosts file): http://id.localhost:3000

## Docs

See [docs/idstudio/](./docs/idstudio/).

## Architecture

Modular monolith vertical inside Hyperion Tech Hub (Next.js + Payload). Multi-tenant SaaS with optional dedicated mode (`IDSTUDIO_DEPLOYMENT_MODE=DEDICATED`).
