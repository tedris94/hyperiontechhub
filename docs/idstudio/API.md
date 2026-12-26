# API (v1)

Base: `/api/idstudio/v1`

| Area | Paths |
|------|-------|
| Session / orgs | `GET /me`, `GET /organizations`, `POST /organizations` |
| Employees | `GET|POST /employees`, `GET|PATCH|DELETE /employees/:id`, `POST /employees/import` |
| Departments / branches | `/departments`, `/branches` |
| Templates | `/templates`, `/templates/:id/versions` |
| Cards | `/cards`, `/cards/generate`, `/cards/:id/revoke` |
| Verification | `GET /verifications/:token` (public) |
| Brand | `/brand` |
| Billing / usage | `/billing`, `/usage` |
| Domains | `/domains` |
| Admin | `/admin/organizations`, `/admin/plans`, … |
| Health | `/health`, `/ready` |

All org routes require auth + membership + permission. Admin routes require `PLATFORM_ADMIN`.
