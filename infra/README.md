# infra/

This directory contains infrastructure support files for the development environment. Every service below runs in Docker; **application code (backend/frontend) always runs locally**, not in a container.

```
infra/
├── ldap/
│   ├── seed.ldif     # OpenLDAP initial data (mock AD users and groups)
│   └── init.sh       # Auto-import script run on container first start
└── volumes/          # Git-ignored — Docker named volume bind mounts (if any)
```

All services are defined in `docker-compose.yml` at the project root — that file is the source of truth for ports/images/env if anything below looks out of date.

---

## Services

| Service | Container | Host port(s) | Purpose |
|---|---|---|---|
| PostgreSQL | `itportal_postgres` | `5433` (→ container `5432`) | Primary database |
| OpenLDAP | `itportal_ldap` | `389`, `636` | Mock Active Directory (LDAP auth) |
| phpLDAPadmin | `itportal_phpldapadmin` | `8090` | LDAP web UI |
| pgAdmin | `itportal_pgadmin` | `5050` | Database web UI |
| Redis | `itportal_redis` | `6379` | Cache layer (stats, grouped queries) — optional, see below |
| MinIO | `itportal_minio` | `9000` (S3 API), `9001` (web console) | Object storage — signatures, request PDFs, template images |
| RabbitMQ | `itportal_rabbitmq` | `5672` (AMQP), `15672` (management UI) | Message queue — **Sprint 3, not yet consumed by app code** |

**Note the Postgres port mismatch:** the container listens on `5432` internally, but is published to the host on `5433` (`docker-compose.yml`'s `"5433:5432"`) — this is deliberate, so it doesn't collide with a native Postgres install some machines already have on `5432`. Always use `5433` from your host machine / `.env` (`DATABASE_URL`); use `5432` only for connections made *from inside* another container on the same Docker network (e.g. pgAdmin, see below).

---

## Connecting the backend — environment variables

Docker only starts the *infrastructure*; the backend still needs `apps/backend/.env` (copy `.env.example` → `.env` on first setup) pointing at these containers with credentials that **must match** `docker-compose.yml`'s `environment:` blocks:

| Variable | Value (matches `docker-compose.yml`) |
|---|---|
| `DATABASE_URL` | `postgresql://itportal:itportal_dev_2024@localhost:5433/itportal?schema=public` |
| `LDAP_URL` | `ldap://localhost:389` |
| `LDAP_BASE_DN` / `LDAP_ADMIN_DN` / `LDAP_ADMIN_PASSWORD` | `dc=poulina,dc=local` / `cn=admin,dc=poulina,dc=local` / `admin_ldap_2024` |
| `REDIS_URL` (only if `REDIS_ENABLED=true`) | `redis://localhost:6379` |
| `S3_ENDPOINT` / `S3_ACCESS_KEY` / `S3_SECRET_KEY` / `S3_BUCKET` | `http://localhost:9000` / `itportal` / `minio_dev_2024` / `itportal` |

If you ever change a password/port in `docker-compose.yml`, update `.env` (and `.env.example`) to match, and vice versa — nothing auto-syncs between them.

---

## Common operations

```bash
# Start everything
docker compose up -d

# Start only what you need (e.g. skip Redis/RabbitMQ/MinIO for a quick auth-only session)
docker compose up -d postgres openldap phpldapadmin pgadmin

# Stop everything, keep data (containers removed, named volumes untouched)
docker compose down

# Full reset — WIPES every named volume (Postgres data, LDAP directory, MinIO objects, etc.), not just one service
docker compose down -v

# Check status / health
docker compose ps

# Tail logs for one service
docker compose logs -f postgres
```

`npm run infra:up` / `npm run infra:down` / `npm run infra:reset` (root `package.json`) are shortcuts for the three commands above.

---

## Access & credentials — web UIs

None of these are needed for the app to run day-to-day; they're for inspecting state directly.

| UI | URL | Login |
|---|---|---|
| **pgAdmin** | http://localhost:5050 | `admin@admin.com` / `pgadmin_dev_2024` — see below to actually connect to Postgres from inside it |
| **phpLDAPadmin** | http://localhost:8090 | Login DN: `cn=admin,dc=poulina,dc=local` · Password: `admin_ldap_2024` |
| **MinIO console** | http://localhost:9001 | `itportal` / `minio_dev_2024` |
| **RabbitMQ management** | http://localhost:15672 | `itportal` / `rabbit_dev_2024` (virtual host: `itportal`) |

### pgAdmin — connecting to Postgres

pgAdmin doesn't auto-discover the database. Add a server manually (right-click **Servers** → **Register** → **Server…**):

- **General → Name:** anything, e.g. `itportal-dev`
- **Connection → Host name/address:** `postgres` (the Docker Compose **service name**, not `localhost` — pgAdmin runs inside the same Docker network and reaches Postgres by its service name on the container-internal port)
- **Connection → Port:** `5432` (container-internal — *not* the `5433` host port used everywhere else)
- **Connection → Username / Password:** `itportal` / `itportal_dev_2024`

---

## LDAP (mock Active Directory)

Seed data lives in `infra/ldap/seed.ldif` — 25 accounts total, deterministic `Capitalized@123` passwords. Full list: `apps/backend/scripts/seed/demo-credentials.js`. A few to know:

- **Employee**: CIN `12345678` / password `Employee@123`
- **Manager**: CIN `87654321` / password `Manager@123`
- **IT Admin**: CIN `11223344` / password `ITAdmin@123`
- **Dual-role AdminManager** (routes/manages the request catalog, doesn't personally fulfill requests): CIN `15000002` / password `ItDick@123`

These accounts only exist in **LDAP** until something creates their Postgres row — run `npm run seed:all` (backend) after a fresh `db:reset`; its first step logs every seeded account in once via a real LDAP login to bootstrap the `User` table (see `docs/base-docs/implementation_plan.md` § Quick start).

### Re-seeding LDAP (after editing `seed.ldif`)

`seed.ldif` is only auto-imported on a container's **first** start (fresh volume) — editing the file alone does nothing to an already-running container.

```bash
docker compose down -v            # wipes ALL volumes, not just LDAP — see Common operations above
docker compose up -d openldap phpldapadmin
```

Then verify the new/changed entries in phpLDAPadmin (see credentials above).

Alternative, without wiping every other service's data (Linux/macOS/Git Bash): run `bash infra/ldap/init.sh` against the already-running LDAP container to re-apply `seed.ldif` directly.

---

## MinIO (object storage)

Backs signatures, request PDFs, and admin-uploaded template images (`apps/backend/src/lib/object-storage.js`) — always accessed through an authenticated backend route, never a raw bucket URL. The `itportal` bucket is created automatically on backend boot if it doesn't exist yet (idempotent) — no manual setup needed beyond having the container running. Use the web console (see credentials above) to browse objects during debugging.

---

## RabbitMQ

Container and management UI are up and healthy, but **no application code produces or consumes messages yet** — this is Sprint 3 scope (email notifications). Safe to skip entirely (`docker compose up -d` without `rabbitmq`) until that work starts.

---

## Redis (optional cache)

```bash
docker exec -it itportal_redis redis-cli
# Inside redis-cli:
KEYS *           # list all cache keys
GET admin:stats  # inspect a specific key
TTL admin:stats  # check remaining TTL in seconds
FLUSHALL         # clear all cache (useful during dev)
```

### Running without Redis (recommended for everyday dev)

If you don't need cached stats or department lists, skip the container entirely:

```bash
# Start infra without Redis
docker compose up -d postgres openldap phpldapadmin pgadmin

# In apps/backend/.env
REDIS_ENABLED=false
```

With `REDIS_ENABLED=false`, the backend bypasses Redis silently — no connection errors, no retry spam. Stats and department filters still work; they just hit PostgreSQL on every request instead of the cache.
