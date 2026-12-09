# JY Command Hub

Boss JY 集团指挥壳：一个入口看见 **Prospek Cerah**、**HDJ**、**Internal**。

融合裁决：**壳融合 · SoR 联邦**（不并库）。契约见 `src/federation.ts`。

## 架构

```
JY Phone → Command Hub (this app)
              ├─ Prospek portal → Prospek OS SoR (commercial / HR / books)
              ├─ HDJ portal     → HDJ OS SoR (lanes / Defence ACL)
              └─ Internal       → read aggregate (CEO OS + future HR/Accounting)
```

- Attention 只聚合，每条带 `owner` + `ownerRecordId`
- Staff 响应省略 Defence / JY-only 金额（不发送再隐藏）
- SoR 挂了显示 `DOWN` / `STALE`，不另造 OS 外账本

## 阶段

| Phase | 状态 | 内容 |
|-------|------|------|
| F0 | partial | 壳联邦已锁；员工签 HDJ/Prospek 仍开放（shell-first 默认） |
| F1 | blocked | 两边 named HTTPS OS host 未发布（本探针 2026-12-09 MYT） |
| F2 | in progress | 本壳：SoR 健康条、Attention、深链占位 |
| F3 | planned | Prospek Auth SSO + `company_context` |
| F4 | planned | 写代理回各自 OS |
| F5 | optional | Defence 隔离证明后才谈深合并 |

## P0 UI（已有）

- Gate → Hub 三门户（Prospek logo 发光）
- Prospek / HDJ / Internal 门户 + DEMO 图表
- JY \| Staff 角色省略
- 非关闭 DEMO 条

## Dev

```bash
cd command-hub
npm install
npm run dev
npm run build
```

## Brand

Prospek：`#00E5C9` `#00B8A9` `#0077B6` `#4B2E83` · Barlow Condensed  
HDJ：amber / sky · Internal：copper
