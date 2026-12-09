#!/usr/bin/env bash
# Boot real SoR APIs from Drive-exported OS trees (engineering F1).
# Requires: pnpm, local Postgres, extracted zips.
set -euo pipefail

HDJ_ROOT="${HDJ_DRONE_OS_ROOT:-/tmp/hdj-drone-os/HDJ-DRONE-OS}"
ECC_ROOT="${ENTERPRISE_CC_ROOT:-/tmp/enterprise-cc/Enterprise-Command-Center}"

export PASS_JY="${PASS_JY:-}"
export PASS_HANIF="${PASS_HANIF:-}"
export PASS_SHERMYN="${PASS_SHERMYN:-}"
export SESSION_SECRET="${SESSION_SECRET:-dev-fallback-secret}"

echo "Starting Postgres (if needed)…"
sudo pg_ctlcluster 16 main start 2>/dev/null || true
sudo -u postgres psql -tc "SELECT 1 FROM pg_roles WHERE rolname='hub'" | grep -q 1 || \
  sudo -u postgres psql -c "CREATE USER hub WITH PASSWORD 'hub' SUPERUSER;"
sudo -u postgres psql -tc "SELECT 1 FROM pg_database WHERE datname='hdj_drone'" | grep -q 1 || \
  sudo -u postgres psql -c "CREATE DATABASE hdj_drone OWNER hub;"
sudo -u postgres psql -tc "SELECT 1 FROM pg_database WHERE datname='enterprise_cc'" | grep -q 1 || \
  sudo -u postgres psql -c "CREATE DATABASE enterprise_cc OWNER hub;"

echo "Push schemas…"
( cd "$HDJ_ROOT" && DATABASE_URL=postgresql://hub:hub@127.0.0.1:5432/hdj_drone pnpm --filter @workspace/db run push )
( cd "$ECC_ROOT" && DATABASE_URL=postgresql://hub:hub@127.0.0.1:5432/enterprise_cc pnpm --filter @workspace/db run push )

echo "Build + start APIs on :18080 (ECC/Prospek) and :18081 (HDJ)…"
echo "Run in two terminals:"
echo "  cd $ECC_ROOT && DATABASE_URL=postgresql://hub:hub@127.0.0.1:5432/enterprise_cc PORT=18080 pnpm --filter @workspace/api-server run start"
echo "  cd $HDJ_ROOT && DATABASE_URL=postgresql://hub:hub@127.0.0.1:5432/hdj_drone PORT=18081 pnpm --filter @workspace/api-server run start"
