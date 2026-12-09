# F1 named-host / federation evidence

Probed **Asia/Kuala_Lumpur 2026-12-09 ~11:41**.

## Engineering fusion surface (same-origin Hub)

| Surface | URL | Notes |
|---------|-----|-------|
| JY Command Hub | `http://127.0.0.1:5175/` | Federated shell |
| Prospek SoR (ECC) | Hub `/sor/prospek` → `:18080` | Separate Postgres `enterprise_cc` |
| HDJ SoR | Hub `/sor/hdj` → `:18081` | Separate Postgres `hdj_drone` |
| Prospek UI deck | Hub `/ui/prospek` → `:18180` | `@workspace/command-center` |
| HDJ UI deck | Hub `/ui/hdj` → `:18181` | `@workspace/hdj-air` |

Health via Hub proxy:

```
GET /sor/prospek/api/healthz → {"status":"ok"}
POST /sor/hdj/api/auth/login → JY CHUA / ceo (cookie Path=/)
GET /sor/hdj/api/auth/me → ok
```

Live Attention pull (browser): `prospek=6 · hdj=5` tasks into Group Attention.

## Cloudflare quick tunnel

Ephemeral Hub tunnel may be started with:

```bash
cloudflared tunnel --url http://127.0.0.1:5175 --no-autoupdate
```

Quick tunnels die with the VM — **not** Papu production named HTTPS.

## Caveats

- Laravel Prospek Business AI still absent (Drive「Prospek OS 收件箱 / 系统」empty; asset sheet: 正式入口待 Papu 核). ECC is commercial task SoR stand-in.
- Standing Rules v17: customer HDJ OS testing paused until Boss JY notifies.
- Asset boundary: HDJ / Blek independent assets stay out of Prospek company Drive.
