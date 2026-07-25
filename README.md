# DPG Connect

Internal IT Service Management Platform for DICK - subsidiary of Poulina Group Holding — LDAP auth, user management, and a full request/approval workflow engine (contract templates, multi-step approval chains, PDF archival, dispatcher-managed routing).

**Stack:** React 19 + Vite + Ant Design (frontend) · Node/Express + Prisma/PostgreSQL (backend) · LDAP (mock AD), Redis, MinIO, RabbitMQ, Docker.

## Quick start

```bash
npm install                # root — npm workspaces (apps/frontend, apps/backend)
npm run infra:up           # Postgres, LDAP, Redis, MinIO, RabbitMQ via Docker

cd apps/backend
npm run db:reset           # migrate + root-template bootstrap
npm run dev                # keep running (separate terminal)
npm run seed:all           # LDAP sweep + signatures + catalog + demo requests

cd ../frontend
npm run dev                # http://localhost:5173
```

See [`docs/base-docs/implementation_plan.md`](docs/base-docs/implementation_plan.md) for full setup details, test accounts, and Docker service ports.

## Where to go next

| Need | Doc |
|---|---|
| Project state, tech stack, module status, how to add a module | [`docs/base-docs/implementation_plan.md`](docs/base-docs/implementation_plan.md) |
| What's still open to build | [`docs/base-docs/open-tasks.md`](docs/base-docs/open-tasks.md) |
| Coding conventions & principles | [`docs/base-docs/conventions.md`](docs/base-docs/conventions.md) |
| Request/approval business rules | [`docs/base-docs/request-domain-reference.md`](docs/base-docs/request-domain-reference.md) |
| What each seeded demo request showcases | [`docs/base-docs/demo-data-reference.md`](docs/base-docs/demo-data-reference.md) |
| Product vision | [`docs/base-docs/project-description.md`](docs/base-docs/project-description.md) |
| Docker/infra workflow | [`infra/README.md`](infra/README.md) |
