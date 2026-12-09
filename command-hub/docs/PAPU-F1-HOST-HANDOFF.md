# Papu · F1 Named Host Handoff

Asia/Kuala_Lumpur · Command Hub federation needs **public named HTTPS** for Prospek + HDJ.

## Engineering F1 (already done on agent VM)

Drive zips restored and booted locally (separate Postgres DBs):

| SoR | Source zip | Local API |
|-----|------------|-----------|
| HDJ | `HDJ-DRONE-OS.zip` | `http://127.0.0.1:18081/api/healthz` |
| Prospek commercial bridge | `Enterprise-Command-Center.zip` | `http://127.0.0.1:18080/api/healthz` |

Hub writes: ECC `POST /api/tasks`; HDJ login + `POST /api/tasks`. Defence never POSTs to ECC.

Laravel Prospek Business AI (`:8000`) still not present in this workspace — handbook only. ECC stands in as commercial task SoR until Laravel host is published.

Standing Rules: do **not** reopen customer-facing HDJ OS testing without JY notify. Local engineering boot ≠ operational go-live.

## Acceptance (production F1)

| Check | Pass when |
|-------|-----------|
| Prospek OS | Named HTTPS host (not `prospekcerah.com` marketing) returns health or login |
| HDJ OS | Named HTTPS host (not `hdjuav.com` GoDaddy marketing) returns health or login |
| DNS | Prefer stable name on Mac mini / VPS — not a disposable agent tunnel |
| Defence | HDJ Staff responses omit defence / JY-only amounts |
| Write | Both expose `POST /api/command-hub/write` **or** document alternate paths for Hub adapters |

## What Hub already expects

```bash
# command-hub/.env.local
VITE_PROSPEK_OS_HOST=https://<prospek-os-named-host>
VITE_HDJ_OS_HOST=https://<hdj-os-named-host>
```

Dev bridge (not production):

```bash
npm run sor:prospek   # :18080
npm run sor:hdj       # :18081
npm run test:gates
```

## Standing Rules

HDJ OS testing was paused until Boss JY notifies to resume. Do not reopen public HDJ testing without that notice.

## Asset boundary

HDJ / Blek independent assets stay out of the Prospek company Drive index. Federation shell aggregates Attention; it does not merge databases.

## After hosts are live

1. Put URLs in `.env.local`
2. `npm run sor:probe` (or hit `/health` on each host)
3. Hub SoR strip should show LIVE without `fixture: true` (or fixture cleared)
4. Tell JY — Command Hub Attention「写回 SoR」should return `live/<sor>`
