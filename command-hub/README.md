# JY Command Hub

Boss JY 集团指挥壳：一个入口看见 **Prospek Cerah**、**HDJ**、**Internal**。

融合裁决：**壳融合 · SoR 联邦**（不并库）。契约见 `src/federation.ts`，适配器见 `src/adapters.ts`。

## 架构

```
JY Phone → Command Hub (this app)
              ├─ Prospek portal → Prospek OS SoR (commercial / HR/books)
              ├─ HDJ portal     → HDJ OS SoR (lanes / Defence ACL)
              └─ Internal       → read aggregate (CEO OS + F0 mixed HR buckets)
```

- Attention 只聚合，每条带 `owner` + `ownerRecordId`
- Staff 响应省略 Defence / JY-only 金额（`runLeakHarness`）
- SoR 挂了显示 `DOWN` / `STALE`，不另造 OS 外账本
- F4 `writeProxy`：mock 分库存；设 env host 后 POST live

## F0 合同主体（已锁）

**mixed-by-person**：HDJ 编制签 HDJ（Standing Rules：Shermyn）；Prospek 商业编制签 Prospek；Blek 签 Blek。

## 阶段

| Phase | 状态 | 内容 |
|-------|------|------|
| F0 | done | mixed 合同主体 + 壳联邦 |
| F1 | partial | 工程：真 OS API LIVE（ECC+HDJ-DRONE）；生产 public HTTPS 仍缺 |
| F2 | done | SoR 健康条、Attention、深链占位 |
| F3 | in progress | Hub session + HDJ-DRONE-OS `/api/auth/login` SSO |
| F4 | in progress | writeProxy → real `/api/tasks`；拒绝 defence→Prospek |
| F5 | optional | Defence 隔离证明后才谈深合并 |

## Live hosts (real OS from Drive zips)

```bash
# extract HDJ-DRONE-OS.zip + Enterprise-Command-Center.zip, then:
bash scripts/boot-real-os.sh
# start APIs on :18080 (ECC) and :18081 (HDJ) as printed
cp -n .env.example .env.local
npm run sor:probe && npm run test:gates
npm run dev
```

Fallback mock bridge: `npm run sor:prospek` / `sor:hdj`.  
生产：Papu 把 named HTTPS 填进 `VITE_*_OS_HOST`（见 `docs/PAPU-F1-HOST-HANDOFF.md`）。

## Dev

```bash
cd command-hub
npm install
npm run sor:prospek &
npm run sor:hdj &
cp -n .env.example .env.local
npm run test:gates
npm run build
npm run dev
```

Papu production host checklist: `docs/PAPU-F1-HOST-HANDOFF.md`

## Brand

Prospek：`#00E5C9` `#00B8A9` `#0077B6` `#4B2E83` · Barlow Condensed  
HDJ：amber / sky · Internal：copper
