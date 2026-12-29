# Local infrastructure

`docker-compose.yml`, at the root of the project, starts everything the backend needs. The backend and frontend themselves run directly on your machine.

| Service | Address | Login | Used for |
|---|---|---|---|
| PostgreSQL | `localhost:5433` | `itportal` / `itportal_dev_2024` | main database |
| OpenLDAP | `localhost:389` | `cn=admin,dc=poulina,dc=local` / `admin_ldap_2024` | simulated company directory |
| Redis | `localhost:6379` | none | cache (optional) |
| MinIO | http://localhost:9001 | `itportal` / `minio_dev_2024` | signatures, images and PDFs |
| pgAdmin | http://localhost:5050 | `admin@admin.com` / `pgadmin_dev_2024` | browsing the database |
| phpLDAPadmin | http://localhost:8090 | same as OpenLDAP | browsing the directory |

RabbitMQ is also included for future notifications, but the application does not use it yet.

These logins are for local development only. If you change one in `docker-compose.yml`, change it in `apps/backend/.env` too.

## Commands

```bash
npm run infra:up       # start
npm run infra:down     # stop and keep the data
npm run infra:reset    # delete ALL the data and start again
```

## Demo accounts

`ldap/seed.ldif` contains 25 fictional employees. Their IDs and passwords are listed in `apps/backend/scripts/seed/demo-credentials.js`. The file is only imported when the directory is first created, so run `npm run infra:reset` after editing it.

## Running without Redis

Set `REDIS_ENABLED=false` in `apps/backend/.env`. Everything still works, without the cache.
