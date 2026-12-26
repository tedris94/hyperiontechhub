# Deployment

## SaaS (default)

Same Vercel project as Hyperion Tech Hub. DNS: `id.hyperiontechhub.com` CNAME to deployment. Middleware rewrites to `/idstudio`.

## Dedicated

```
IDSTUDIO_DEPLOYMENT_MODE=DEDICATED
IDSTUDIO_PRIMARY_ORG_ID=<org-id>
```

Optional separate DATABASE_URI / S3 bucket per customer; same Docker image.

## Docker

See root `Dockerfile.idstudio` (multi-stage Next.js). Compose includes Postgres + Redis + MinIO for local enterprise-like stacks.

## Health

- `GET /api/idstudio/v1/health` — liveness
- `GET /api/idstudio/v1/ready` — DB (+ queue/storage when configured)
