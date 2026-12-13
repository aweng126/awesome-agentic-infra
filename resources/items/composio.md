---
name: Composio
summary: 为 Agent 提供应用工具集、认证和按用户组织的会话，支持工具搜索、执行与事件触发，包含托管工具服务、配套 SDK 和框架适配器。
type: project
topic: tools-and-protocols
aliases: []
keywords: ["工具连接器", "OAuth", "认证", "Toolkit", "MCP", "外部应用"]
role: tool-integration
delivery: managed
url: https://github.com/ComposioHQ/composio
anchor: resource-composio
order: 1
links:
  - label: SDK 仓库
    url: https://github.com/ComposioHQ/composio
  - label: 官网
    url: https://composio.dev/
  - label: 文档
    url: https://docs.composio.dev/docs/sessions
  - label: 快速开始
    url: https://docs.composio.dev/docs/quickstart
maintainer: Composio 团队与社区
form: 托管工具服务、开源 SDK 与框架适配器
license: MIT（SDK 仓库）
updatedAt: '2026-12-14'
reviewedAt: '2026-12-03'
capabilities:
  - id: tool-discovery
    scope: 以 Toolkit 组织应用工具，提供目录与按会话发现接口；只应向任务开放必要工具。
    source: https://docs.composio.dev/docs/sessions
  - id: account-connection
    scope: 在会话中选择已授权的用户账户及认证配置；账户的实际权限由外部服务和应用共同约束。
    source: https://docs.composio.dev/docs/sessions/connections
  - id: tool-scope-control
    scope: 按会话配置可用工具集与具体工具，应结合最小权限和实际业务授权。
    source: https://docs.composio.dev/docs/sessions/tool-access
  - id: human-review
    scope: 工具审批设置当前为实验性功能，允许选定操作等待人工确认；审批与可用工具范围是不同控制。
    source: https://docs.composio.dev/docs/sessions/tool-access
  - id: mcp-tool-interface
    scope: 提供会话级 MCP 接入方式，连接使用对应协议的客户端；使用方仍负责工具范围和授权管理。
    source: https://docs.composio.dev/docs/sessions-via-mcp
---

## 背景与目标

Composio 面向 Agent 接入外部应用时重复出现的工作：发现可用工具、连接用户账户、处理认证并执行操作。它把这些能力组织成可复用的服务与开发接口，使应用能够通过统一入口访问邮件、协作工具和业务系统。[项目介绍](https://github.com/ComposioHQ/composio)

## 核心能力

- **工具发现与调用**：按应用组织 Toolkit，并提供搜索与执行工具的接口，Agent 可以在运行时发现所需操作。[会话与工具](https://docs.composio.dev/docs/sessions)
- **账户连接**：将外部应用连接关联到用户，处理 OAuth 流程及凭据刷新，也支持配置自己的认证应用。[认证概念](https://docs.composio.dev/docs/sessions)
- **范围配置**：按会话限制可用工具集、具体工具和连接账户，适配不同用户与任务。官方提供可复用的会话策略及实验性的工具审批设置；应按任务最小权限明确配置，而非仅依靠默认范围。[会话配置](https://docs.composio.dev/docs/sessions/tool-access)
- **框架接入**：提供 Python、TypeScript SDK、多种框架适配器和会话级 MCP 接入方式。[SDK 与适配器](https://github.com/ComposioHQ/composio#providers)

## 核心概念与工作方式

Session 把一次任务中的用户标识、可用工具、认证配置和连接账户关联起来。Toolkit 表示某个应用的一组操作，Tool 则是具有输入与输出结构的具体动作。Agent 可以先搜索工具，在需要时引导账户授权，再通过同一 Session 执行；多轮任务可以复用已有会话。会话与连接账户分别管理：后者归属于用户，可跨会话复用，应用不应把它与一次任务的执行状态混淆。[工作方式](https://docs.composio.dev/docs/sessions)

框架适配器负责把工具转换成对应 Agent 框架的格式，模型与主任务流程仍由应用组织。公开仓库提供 SDK、CLI 和适配器，其 MIT 许可不代表托管工具服务本身可以按同样方式自行部署。[仓库组成与许可](https://github.com/ComposioHQ/composio)

## 使用场景与接入方式

需要代表用户查询邮件、处理工单或操作协作系统的助手，可以使用 Composio 管理连接与工具调用。接入时创建项目并配置 API 密钥，为应用用户建立会话，再选择 SDK 适配器或 MCP 入口。明确任务需要的工具范围后，可以在会话配置中绑定相应账户和工具集。[快速开始](https://docs.composio.dev/docs/quickstart) · [配置说明](https://docs.composio.dev/docs/sessions/tool-access)

### 查对了记录，却用了另一个账号

同一个测试用户连接两套演示工单系统。两边都有编号 42，A 返回“等待复核”，B 返回“已归档”。助手若只回答“找到了 42”，恰好掩盖了选错账户的问题。

先按[连接账户选择规则](https://docs.composio.dev/docs/sessions/connections)明确指定测试连接，再按[工具访问配置](https://docs.composio.dev/docs/sessions/tool-access)将任务限制为查询。把会话编号、所选连接的内部别名、命中的数据标记与操作结果放在一行记录里。

| 只改一个条件 | 观察结果 |
| --- | --- |
| 连接 A 换成 B | 仍查询 42，但状态必须来自 B |
| 用 A 新开会话 | 取回 A 的状态，不能复用 B 的结果缓存 |
| 要求修改工单 | 只读任务应在操作前停止，两边工单均无变化 |

如果工具显示成功却返回旧状态，分别检查连接选择和应用缓存键。以用户号与工单号作为唯一缓存键会忽略同一用户的两个连接。把连接范围也纳入键，再交换 A、B 的访问次序重测。试验使用隔离的模拟数据，不连接生产工单。
