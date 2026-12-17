---
name: Claude Managed Agents
summary: Anthropic 提供的预装配 Agent Harness 与运行服务，支持有状态会话、可配置工具及云端或自有沙箱；也提供需单独申请的完整服务自托管方式。
type: project
topic: deployment-and-scheduling
role: hosted-runtime
delivery: hybrid
aliases: ["Claude Managed Agents", "Anthropic Managed Agents", "CMA"]
keywords: ["托管 Agent", "Agent Runtime", "Agent Harness", "持久会话", "自托管", "沙箱", "事件流"]
url: https://platform.claude.com/docs/en/managed-agents/overview
anchor: resource-claude-managed-agents
order: 14
links:
  - label: 产品概览
    url: https://platform.claude.com/docs/en/managed-agents/overview
  - label: 快速开始
    url: https://platform.claude.com/docs/en/managed-agents/quickstart
  - label: 完整服务自托管
    url: https://platform.claude.com/docs/en/managed-agents/self-hosted
  - label: 平台更新记录
    url: https://platform.claude.com/docs/en/release-notes/overview
maintainer: Anthropic
form: Agent 托管运行服务与按申请提供的自托管服务端
license: 自托管服务端遵循 Claude Managed Agents Server 软件许可协议
status:
  label: Beta
  source: https://platform.claude.com/docs/en/managed-agents/overview
  checked: '2026-12-03'
updatedAt: '2026-12-17'
reviewedAt: '2026-12-03'
capabilities:
  - id: managed-harness
    scope: 提供预装配、可配置的 Agent Harness 运行服务，产品当前为 Beta，不等同于直接调用模型 API。
    source: https://platform.claude.com/docs/en/managed-agents/overview
  - id: session-state
    scope: Beta 服务保存会话的交互与历史状态；不同托管模式及云平台的具体行为需要分别核对。
    source: https://platform.claude.com/docs/en/managed-agents/overview
  - id: execution-events
    scope: Beta 服务提供用户输入、状态及执行结果的事件记录和查询，应用仍需独立验收业务结果。
    source: https://platform.claude.com/docs/en/managed-agents/overview
  - id: execution-environment-choice
    scope: Beta 产品支持 Anthropic 管理的环境或自有执行环境；使用自有环境仍不等同于完整服务自托管。
    source: https://platform.claude.com/docs/en/managed-agents/overview
  - id: self-hosted-service-option
    scope: 另有完整服务自托管选项，涵盖 API、执行循环及状态存储；需通过官方客户团队申请，运维与安全责任由使用方承担。
    source: https://platform.claude.com/docs/en/managed-agents/self-hosted
---

## 背景与目标

Claude Managed Agents 将 Agent 执行循环和运行环境包装成面向开发者的服务，用于较长时间的多步任务及异步业务应用。与 [Claude Agent SDK](claude-agent-sdk.md) 相比，开发者可以把会话与运行管理交给 Managed Agents，而不需要在应用进程中自行组织整个执行系统。[产品概览](https://platform.claude.com/docs/en/managed-agents/overview)

## 核心能力

- **会话管理**：持续保存交互历史和任务状态，支持提交后续指令、读取事件及中断任务。[产品概览](https://platform.claude.com/docs/en/managed-agents/overview)
- **可配置的执行环境**：支持 Anthropic 云端沙箱与接入方管理的沙箱，工具和权限可按应用配置。[产品概览](https://platform.claude.com/docs/en/managed-agents/overview)
- **不同托管边界**：官方在 2026 年 11 月推出完整服务自托管选项，除了工具执行环境，API、Agent 循环与状态存储也由接入方部署；该能力需要通过 Anthropic 客户团队申请。[自托管文档](https://platform.claude.com/docs/en/managed-agents/self-hosted)

## 核心概念与工作方式

Agent 定义模型、指令和扩展配置；Environment 定义任务环境；Session 引用相应配置开展工作；Events 用于表达输入、输出及状态变化。托管模式由服务管理执行及历史，自托管沙箱模式仅转移工具执行环境的管理责任。完整服务自托管则具有自己的服务端和数据库，模型请求仍由选定的推理提供方处理。[产品概览](https://platform.claude.com/docs/en/managed-agents/overview) · [自托管说明](https://platform.claude.com/docs/en/managed-agents/self-hosted)

为什么工具可以换到自己的网络里执行？[Anthropic 的架构复盘](https://www.anthropic.com/research/managed-agents)记录了早期原型的限制。执行循环和文件都在同一个容器里，把文件移进客户网络，原来的本地调用就不再适用。对照[拆分前后的组件关系](../../notes/agentic-infra-evolution.md#容器不再保存全部状态)，假设换掉执行进程，分别找出读取会话和找回报告文件的路径。

## 使用场景与接入方式

适合持续的文档工作、业务助手和受控的自动化任务。可通过 API 或官方 SDK 与会话交互。除 Claude API 外，官方还记录了不同云平台上的接入方式；2026 年 12 月 1 日新增 Amazon Bedrock 的 Beta 支持，各平台具体能力可能不同。接入前应按所选部署方式核对权限、数据处理与服务可用范围。[快速开始](https://platform.claude.com/docs/en/managed-agents/quickstart) · [平台更新记录](https://platform.claude.com/docs/en/release-notes/overview)

在 Bedrock 预览方案中，AWS 负责执行循环、模型调用及会话历史。内置工具通过接入方账户中的 AgentCore Runtime 或自行管理的执行进程运行，应用提供的自定义工具仍由应用执行。会话历史、事件和显式挂接的跨会话记忆可分别纳入数据保留评估。[AWS 预览说明](https://aws.amazon.com/blogs/machine-learning/introducing-claude-managed-agents-for-amazon-bedrock-preview/)

### 同一份报表，三种运维分工

假设团队需要把几份库存清单合并成周报。业务要求在指定网络内读取数据，结果要能在下一次会话前从业务存储下载。先在架构图上分别标出执行循环、工具运行位置、会话数据和模型请求，再讨论具体接入方式。

| 接入方式 | 接入方重点核对的部分 |
| --- | --- |
| 托管服务与云端沙箱 | 哪些输入允许上传，结果何时从工作区导出 |
| 托管服务与自管沙箱 | 工具进程由谁启动和停止，哪些结果进入托管会话 |
| 完整服务自托管 | 服务部署、状态数据、升级与备份，以及模型请求发往哪家提供方 |

参照[产品概览](https://platform.claude.com/docs/en/managed-agents/overview)和[自托管说明](https://platform.claude.com/docs/en/managed-agents/self-hosted)逐项核对。把沙箱移到自己的网络，仍要核查发送给执行循环的消息里包含哪些内容。完整服务自托管时也要单独确认推理提供方和数据路径。选择其他云平台入口时，以该平台提供的功能和限制为准。

### 交付前验证一次中断

用两份合成清单，第一份有 3 个库存项，第二份有 2 个，其中 1 个编号重复。事先约定按编号去重后应有 4 项。请助手生成表格并保留来源行，在文件已生成但尚未被业务存储确认接收时中断客户端。

重新打开后，先核对会话事件和工作区文件，再核对业务存储的结果版本。若文件还存在，检查来源行与去重结果，随后仅补做未完成的交付。若文件已经清理，按相同输入版本重建并比较内容，避免直接发布两个版本。

这是一项验收设计，未申请完整服务自托管或使用云端模型。若需要由本地程序接收执行事件并控制流程，可对照 [Claude Agent SDK](claude-agent-sdk.md)。若关注 AWS 上由谁管理工具容器，再看 [AgentCore Runtime](amazon-bedrock-agentcore-runtime.md)。
