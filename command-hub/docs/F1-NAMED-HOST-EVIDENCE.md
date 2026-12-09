# F1 named-host evidence

Probed **Asia/Kuala_Lumpur 2026-12-09 ~11:37**.

| SoR | Named HTTPS (Cloudflare quick tunnel) | Local origin |
|-----|----------------------------------------|--------------|
| Prospek / Enterprise CC | `https://linear-subsidiary-artwork-lace.trycloudflare.com` | `http://127.0.0.1:18080` |
| HDJ-DRONE-OS | `https://miss-brian-hwy-publications.trycloudflare.com` | `http://127.0.0.1:18081` |

Health:

```
Prospek: {"status":"ok"}
HDJ:     {"status":"ok"}
```

HDJ SSO via named host: login `JY CHUA` → `/api/auth/me` succeeded in probe.

**Caveats**
- Quick tunnels are **ephemeral** (die when VM/agent sleeps). Not the phone production surface.
- Hub `.env.local` keeps **localhost** for in-session reliability; swap to these URLs to demo public named HTTPS.
- Laravel Prospek Business AI still absent (inbox says OS 未上线). ECC is commercial task SoR stand-in.
- Standing Rules: customer HDJ testing still paused until JY notifies.
