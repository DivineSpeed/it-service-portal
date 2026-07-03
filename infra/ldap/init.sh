#!/bin/bash
# =============================================================================
# LDAP Manual Re-seed Utility
# =============================================================================
# Use this script to manually re-import the seed data into a running
# OpenLDAP container. Useful after: docker compose down -v (volume reset).
#
# Usage (from project root):
#   bash infra/ldap/init.sh
#
# The seed is imported AUTOMATICALLY on first container start via the
# bootstrap ldif mount in docker-compose.yml. This script is only needed
# for manual re-seeding after a volume reset.
# =============================================================================

set -e

CONTAINER="itportal_ldap"
ADMIN_DN="cn=admin,dc=poulina,dc=local"
ADMIN_PASSWORD="admin_ldap_2024"
SEED_FILE="$(dirname "$0")/seed.ldif"

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  IT Portal — LDAP Manual Seed Import"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

# Check that the container is running
if ! docker ps --format '{{.Names}}' | grep -q "^${CONTAINER}$"; then
  echo "❌  Container '${CONTAINER}' is not running."
  echo "    Start it first with: npm run infra:up"
  exit 1
fi

echo "📂  Seed file : ${SEED_FILE}"
echo "🐳  Container : ${CONTAINER}"
echo ""
echo "⏳  Importing seed data..."

docker exec -i "$CONTAINER" ldapadd \
  -x \
  -H ldap://localhost \
  -D "$ADMIN_DN" \
  -w "$ADMIN_PASSWORD" \
  < "$SEED_FILE"

echo ""
echo "✅  Seed import complete."
echo ""
echo "🔍  Verify at: http://localhost:8090"
echo "    Login DN  : cn=admin,dc=poulina,dc=local"
echo "    Password  : admin_ldap_2024"
echo ""
