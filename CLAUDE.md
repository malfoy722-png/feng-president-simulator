# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## 项目概述

冯行长模拟器 — 银行贷审会剧场式决策游戏。React 19 + Vite 7 纯前端单页应用，无路由、无后端。

## 常用命令

```bash
npm run dev       # 开发服务器 (localhost:5173)
npm run build     # 生产构建
npm run preview   # 预览构建产物
```

没有测试、lint、类型检查。

## 架构

```
src/
├── main.jsx         # 入口，挂载 <App>
├── App.jsx          # 全部游戏逻辑 + 全部 UI 组件（~1000 行单文件）
├── projects.json    # 10 个贷款案例数据
└── styles.css       # 全局样式（~2000 行，含移动端响应式）
```

**状态管理**：纯 React `useState` + `useMemo`，无外部状态库。核心状态集中在 `App` 组件：
- `projectOrder` — 洗牌后的项目播放顺序
- `currentIndex` — 当前进度
- `stats` — 四项指标（badLoans / riskScore / performanceScore / reputation）
- `pendingFeedback` — 未结算的决策队列
- `history` — 全部审批记录
- `lastFeedback` — 最近一轮结算结果，传入下一场 ScenePlayer 展示

**游戏循环**：
1. `ScenePlayer` 播放剧情步骤（开场 → 回访消息 → 审查报告 → 财务指标 → 风险提示 → 委员发言）
2. 玩家三选一（同意 / 否决 / 附条件通过），结果入 `pendingFeedback`
3. 每 2 笔或全部审完后触发结算 → `SettlementScene` 展示回访结果
4. 结算后 `lastFeedback` 保留，下一场 `ScenePlayer` 的开场白之后播报庭后消息
5. 全部审完 → `EndScreen` 判定结局

**存档**：`localStorage`（key: `feng-president-save`），存储 projectOrder / currentIndex / stats / pendingFeedback / history / lastFeedback。每次决策和结算后自动写入。"重开"时清除。

**项目数据**（`projects.json`）每个案例结构：
- `financials` — 四项财务指标
- `riskHints` — 表面风险标签
- `clues` — 尽调线索（比 riskHints 更深入，暗示 hiddenFactors）
- `hiddenFactors` — 底层风险标签（当前仅通过 clues 间接展示）
- `committeeOpinions` — 5 位委员的发言（风控派/业务派/老油条/技术派/拍马屁型）
- `outcomes` — 三种决策各自的四维数值结果和文案

## 注意事项

- `src/App.jsx` 是整个应用的唯一逻辑文件，改动前先通读相关组件
- CSS 有完整的 860px / 520px 两档移动端断点，新增 UI 要在两个断点下都验证
- `decisionLocked` 的 760ms 延迟用于播放盖章动画，不要缩短
- 决算结算的 `settlementActive` 状态切换会触发 ScenePlayer 重新挂载（靠 `key={currentProject.id}`），步骤索引会归零
