---
name: Cloudflare Agents
summary: 基于 Durable Objects 的有状态 Agent SDK，在 Cloudflare 托管环境中提供持久身份、SQLite 状态、事件驱动执行和定时任务，可与 Workflows 组合使用。
type: project
topic: runtime-and-orchestration
aliases: ["Cloudflare Agents SDK"]
keywords: ["Durable Objects", "Workers", "SQLite", "持久状态", "WebSocket", "定时任务"]
role: agent-framework
delivery: managed
url: https://developers.cloudflare.com/agents/runtime/agents-api/
anchor: resource-cloudflare-agents
order: 3
links:
  - label: 文档
    url: https://developers.cloudflare.com/agents/
  - label: 代码仓库
    url: https://github.com/cloudflare/agents
  - label: Agents API
    url: https://developers.cloudflare.com/agents/runtime/agents-api/
  - label: 快速开始
    url: https://github.com/cloudflare/agents#cloudflare-agents
maintainer: Cloudflare 与社区
form: 开源 SDK 与 Cloudflare 托管运行环境
license: MIT（SDK）
updatedAt: '2026-12-14'
reviewedAt: '2026-12-03'
capabilities:
  - id: instance-state
    scope: Agent 实例状态保存在 SQLite，并可与已连接客户端同步；实例状态并非独立业务工作流检查点。
    source: https://developers.cloudflare.com/agents/agent-class/state/
---

## 背景与目标

Cloudflare Agents 面向需要持续保留会话状态、接收外部事件并执行后台工作的 Agent 应用。它基于 Durable Objects，为每个 Agent 提供身份、存储和生命周期，使聊天、定时任务及外部渠道能够围绕同一实例协作。[产品概览](https://developers.cloudflare.com/agents/)

SDK 是应用代码中的开发组件，实际部署依托 Cloudflare 的托管环境。开发者定义 Agent 行为，平台承载实例和相关基础设施；模型选择与任务循环仍可由应用自行组织。[项目介绍](https://github.com/cloudflare/agents)

## 核心能力

- **持久状态与实时同步**：提供实例级状态、SQLite 查询和客户端同步，让网页能够订阅 Agent 的状态变化。[状态管理](https://developers.cloudflare.com/agents/runtime/lifecycle/state/)
- **通信与工具接入**：支持 HTTP、WebSocket、可调用方法和 MCP，可连接聊天界面、外部系统及工具服务。[Agents API](https://developers.cloudflare.com/agents/runtime/agents-api/)
- **Harness 接入**：官方将 Agent loop 与 Durable Object Runtime 分层，文档列出 Pi、OpenCode 和 Think 等 Harness 入口；SDK 提供持久状态与运行能力，而非限定模型循环的实现。[组成说明](https://developers.cloudflare.com/agents/)
- **后台工作**：支持延迟、一次性和周期调度，并可组合 Cloudflare Workflows 处理多步任务及等待人工输入。[任务调度](https://developers.cloudflare.com/agents/runtime/execution/schedule-tasks/)、[能力列表](https://github.com/cloudflare/agents)

## 核心概念与工作方式

开发者继承 `Agent` 类，将业务方法与状态放入实例。请求经路由映射到指定 Agent，状态更新可以同步给连接的客户端；实例内部可查询 SQLite、调用模型、执行工具或安排后续任务。[Agents API](https://developers.cloudflare.com/agents/runtime/agents-api/)

官方把应用分为通信渠道、Agent Harness、SDK Runtime 和工具四部分：渠道负责输入输出，Harness 组织模型与工具循环，Runtime 提供身份、状态、连接和调度，工具提供浏览器或沙箱等操作能力。[组成说明](https://developers.cloudflare.com/agents/)

## 使用场景与接入方式

可用于长期会话助手、实时协作界面、定期处理任务及连接外部事件的自动化应用。可从官方 starter 创建项目，或在现有 Workers 项目中安装 `agents`，配置 Durable Object 绑定及 SQLite migration，再进行本地开发和部署。面向聊天应用，原 SDK 中的 AI Chat 入口已逐步迁移至独立的 `@cloudflare/ai-chat` 包，新项目也可评估更高层的 `@cloudflare/think`。[包说明](https://github.com/cloudflare/agents) SDK 的 MIT 许可适用于代码，托管运行资源使用 Cloudflare 服务。[仓库示例](https://github.com/cloudflare/agents)

### 两个浏览器窗口应当看见同一份进度吗？

把一个 Agent 实例对应到一份协作报表。A 和 B 是有权查看该报表的两个客户端，C 属于另一份报表。先用合成数据做三轮试验。

1. 在服务端把已处理行数从 79 更新到 80。让 A、B 显示修订号和行数，同时检查 C 仍是原来的数值。
2. 断开 B，继续处理到 90。B 重新接入后，比较它看到的修订号与服务端当前值，观察界面会不会短暂显示旧记录。
3. 将必须留在服务端的调试标记写入独立记录，核对客户端收到的状态里没有这段内容。

[State API](https://developers.cloudflare.com/agents/runtime/lifecycle/state/)说明，一份 Agent 状态由 SQLite 保存并同步给连接的客户端。因此，设计实例的归属范围时，要先写清楚哪些人可以看到同一份状态。需要保留在服务端的中间记录可另用 [Agent 的 SQL 接口](https://developers.cloudflare.com/agents/runtime/agents-api/)管理。

如果两台设备都能改进度，测试两次基于第 79 行的更新。由业务逻辑校验版本和行数，避免迟到的更新把已完成进度退回。
