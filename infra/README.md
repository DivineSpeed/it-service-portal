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
