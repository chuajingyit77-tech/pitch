#!/usr/bin/env bash
# Boot OS UI decks for Hub deep-links (separate from SoR APIs).
set -euo pipefail

ECC_ROOT="${ENTERPRISE_CC_ROOT:-/tmp/enterprise-cc/Enterprise-Command-Center}"
HDJ_ROOT="${HDJ_DRONE_OS_ROOT:-/tmp/hdj-drone-os/HDJ-DRONE-OS}"

echo "Prospek UI · command-center on :18180"
( cd "$ECC_ROOT" && BASE_PATH=/ PORT=18180 pnpm --filter @workspace/command-center run dev ) &

echo "HDJ UI · hdj-air on :18181"
( cd "$HDJ_ROOT" && BASE_PATH=/ PORT=18181 pnpm --filter @workspace/hdj-air run dev ) &

wait
