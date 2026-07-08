# infra/

This directory contains infrastructure support files for the development environment.

```
infra/
├── ldap/
│   ├── seed.ldif     # OpenLDAP initial data (mock AD users and groups)
│   └── init.sh       # Auto-import script run on container first start
└── volumes/          # Git-ignored — Docker named volume bind mounts (if any)
```

All services are orchestrated via `docker-compose.yml` at the project root.

---

## Services

| Service | Container | Port(s) | Purpose |
|---|---|---|---|
| PostgreSQL + pgvector | `itportal_postgres` | `5432` | Primary database |
| OpenLDAP | `itportal_ldap` | `389`, `636` | Mock Active Directory (LDAP auth) |
| phpLDAPadmin | `itportal_phpldapadmin` | `8090` | LDAP web UI |
| pgAdmin | `itportal_pgadmin` | `5050` | Database web UI |
| **Redis** | `itportal_redis` | `6379` | Cache layer (stats, grouped queries) |
| **RabbitMQ** | `itportal_rabbitmq` | `5672`, `15672` | Message queue (email notifications — Sprint 3) |

## Quick Start

```bash
# Start all services
docker compose up -d

# Start only specific services
docker compose up -d postgres openldap redis

# Check service health
docker compose ps
```

## LDAP users (dev)

LDAP seed is in `infra/ldap/seed.ldif`. Notable accounts:

- **Employee**: CIN `12345678` / password `Employee@123`
- **Manager**: CIN `87654321` / password `Manager@123`
- **IT Admin**: CIN `11223344` / password `ITAdmin@123`
- **Dispatcher (IT)**: CIN `15000004` / password `Dispatcher@123` (job title: `IT Dispatcher`)

## Re-seeding LDAP (after seed.ldif changes)

LDAP seed is only auto-imported on the **first** container start (fresh volume).
To apply changes to `seed.ldif`, reset the LDAP volume and restart:

```bash
docker compose down -v
docker compose up -d openldap phpldapadmin
```

Then verify in phpLDAPadmin at `http://localhost:8090`.

Alternative (Linux/macOS/Git-Bash): run `bash infra/ldap/init.sh` against a running LDAP container.

## RabbitMQ Management UI

Available at http://localhost:15672 once the container is healthy.

- **User**: `itportal`
- **Password**: `rabbit_dev_2024`
- **Virtual host**: `itportal`

Use the UI to inspect queues, exchanges, and messages during Sprint 3 development.

## Redis

Connect via `redis-cli` for inspection:

```bash
docker exec -it itportal_redis redis-cli
# Inside redis-cli:
KEYS *           # list all cache keys
GET admin:stats  # inspect a specific key
TTL admin:stats  # check remaining TTL in seconds
FLUSHALL         # clear all cache (useful during dev)
```

### Running without Redis (recommended for everyday dev)

If you don't need cached stats or department lists, skip the Redis container and disable the client in the backend:

```bash
# Start infra without Redis
docker compose up -d postgres openldap phpldapadmin pgadmin

# In apps/backend/.env
REDIS_ENABLED=false
```

With `REDIS_ENABLED=false`, the backend bypasses Redis silently — no connection errors, no retry spam. Stats and department filters still work; they just hit PostgreSQL on every request instead of the cache.
