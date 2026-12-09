# F1 named-host / federation evidence

Probed **Asia/Kuala_Lumpur 2026-12-09 ~11:46**.

## Single fusion named HTTPS (Hub shell)

| Surface | URL |
|---------|-----|
| JY Command Hub (Cloudflare quick tunnel) | `https://obtained-banners-flexibility-cool.trycloudflare.com` |
| Prospek SoR via Hub | `…/sor/prospek/api/healthz` → `{"status":"ok"}` |
| HDJ SSO via Hub | `…/sor/hdj/api/auth/login` → JY CHUA / ceo |

Quick tunnel is **ephemeral** (dies with VM). Production still needs Papu / Mac mini stable DNS.

## Local engineering surface

| Surface | URL | Notes |
|---------|-----|-------|
| JY Command Hub | `http://127.0.0.1:5175/` | Vite `allowedHosts: true` for tunnel Host |
| Prospek SoR (ECC) | Hub `/sor/prospek` → `:18080` | Postgres `enterprise_cc` |
| HDJ SoR | Hub `/sor/hdj` → `:18081` | Postgres `hdj_drone` |
| Prospek UI | Hub `/ui/prospek` → `:18180` | command-center |
| HDJ UI | Hub `/ui/hdj` → `:18181` | hdj-air |

## F3 / F4 isolation checks

- HDJ `[DEFENCE JY]` tasks stay on HDJ SoR only
- Prospek/ECC task list has **zero** defence/classified titles
- ECC writes stamp `assignee` + `X-Hub-*` + `company_context`
- Laravel Prospek adapter ready (`VITE_PROSPEK_API_TOKEN` + `/site` detect) — binary still absent on Drive

## Caveats

- Laravel Prospek Business AI not in Drive `11_产品与源代码备份` (only ECC + HDJ OS zips)
- Standing Rules v17: customer HDJ testing paused until Boss JY notifies
- Asset boundary: HDJ / Blek independent assets stay out of Prospek company Drive
