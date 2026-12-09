# Federated mock SoRs (F1 bridge)

Two **separate** HTTP processes stand in for Prospek OS and HDJ OS until Papu publishes real named hosts.

| SoR | Port | Store |
|-----|------|-------|
| Prospek | `18080` | `data/prospek/records.json` |
| HDJ | `18081` | `data/hdj/records.json` |

They never share a file. Classified / defence writes are refused by Prospek.

```bash
npm run sor:prospek   # :18080
npm run sor:hdj       # :18081
```

Then in `.env.local`:

```
VITE_PROSPEK_OS_HOST=http://127.0.0.1:18080
VITE_HDJ_OS_HOST=http://127.0.0.1:18081
```

Restart Vite. Hub SoR strip should show LIVE; Attention 「写回 SoR」 hits live POST.

**Not production.** Replace hosts with real HTTPS OS when available. Standing Rules still pause real HDJ OS testing until JY notifies.
