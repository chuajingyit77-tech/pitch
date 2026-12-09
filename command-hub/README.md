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
| F1 | blocked | 两边 named HTTPS OS host 未发布 |
| F2 | done | SoR 健康条、Attention、深链占位 |
| F3 | in progress | mock session + company_context + leak harness |
| F4 | in progress | writeProxy mock/live；拒绝 defence→Prospek |
| F5 | optional | Defence 隔离证明后才谈深合并 |

## Live hosts

复制 `.env.example` → `.env.local`：

```bash
VITE_PROSPEK_OS_HOST=https://os.example-prospek.local
VITE_HDJ_OS_HOST=https://os.example-hdj.local
```

未设置时使用浏览器内 mock SoR（分 key，不并库）。

## Dev

```bash
cd command-hub
npm install
npm run build
npm run dev
```

## Brand

Prospek：`#00E5C9` `#00B8A9` `#0077B6` `#4B2E83` · Barlow Condensed  
HDJ：amber / sky · Internal：copper
