# Security

- Authentication: Payload JWT cookie (`payload-token`)
- Authorization: ID Studio RBAC + TenantContext
- Uploads: MIME/size/signature checks; safe storage keys; no user filenames as paths
- Verification: unpredictable tokens; rate limited; minimal public fields
- API keys: store hashes only
- Errors: structured codes; no stack traces to clients
- Audit: security-sensitive actions logged to `idstudio-audit-logs`
