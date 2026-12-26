# Database

Collections use Payload Postgres with slug prefix `idstudio-`.

Core: organizations, memberships, departments, branches, employees, assets, templates, template-versions, brand-kits, card-types, id-cards, id-card-generations, verification-records, domains, subscription-plans, subscriptions, usage-records, audit-logs, api-keys, webhook-endpoints, notifications.

Indexes: organization, employeeNumber, email, status, verificationToken (unique), domain hostname, expiry dates.

Schema sync: `npm run db:push:idstudio` — **create-only**, non-interactive.

Creates missing `idstudio_*` enums/tables/indexes only. Does not rename, drop, or alter ICMS/EduSuite/hub objects. Safe to re-run.
