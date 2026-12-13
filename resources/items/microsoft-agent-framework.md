---
name: Microsoft Agent Framework
summary: Agent 与多 Agent 工作流开发框架，提供 Agent、预装配 Harness Agent、显式工作流与集成组件，支持检查点、流式执行和人工介入。
type: project
topic: runtime-and-orchestration
aliases: ["Microsoft Agent Framework", "微软 Agent Framework"]
keywords: ["Agent SDK", "多 Agent", "工作流", "检查点", "人工介入", "AutoGen 迁移", "Harness Agent"]
role: agent-framework
delivery: library
url: https://github.com/microsoft/agent-framework
anchor: resource-microsoft-agent-framework
order: 6
links:
  - label: 代码仓库
    url: https://github.com/microsoft/agent-framework
  - label: 文档
    url: https://learn.microsoft.com/en-us/agent-framework/overview/
  - label: 工作流概念
    url: https://learn.microsoft.com/en-us/agent-framework/concepts/workflows/
  - label: AutoGen 迁移指南
    url: https://learn.microsoft.com/en-us/agent-framework/migration-guide/from-autogen/
maintainer: Microsoft 与社区
form: 开源 Agent 与工作流开发框架
license: MIT
updatedAt: '2026-12-14'
reviewedAt: '2026-12-03'
capabilities:
  - id: workflow-definition
    scope: 使用图 API 表达显式执行路径；Python 另有实验性函数式工作流 API。
    source: https://learn.microsoft.com/en-us/agent-framework/concepts/workflows/
  - id: workflow-recovery
    scope: 图工作流在 superstep 边界保存检查点；函数式 API 的步骤缓存语义不同。
    source: https://learn.microsoft.com/en-us/agent-framework/concepts/workflows/
  - id: human-review
    scope: 工作流提供请求外部人工输入的接口，应用负责业务审批和权限边界。
    source: https://learn.microsoft.com/en-us/agent-framework/concepts/workflows/
  - id: execution-events
    scope: 工作流和执行器事件可用于呈现执行阶段与活动。
    source: https://learn.microsoft.com/en-us/agent-framework/concepts/workflows/
---

## 背景与目标

Microsoft Agent Framework 为单个 Agent 和多 Agent 工作流提供公共开发基础，面向需要从原型走向应用的团队。框架支持多种模型提供方，并为本地运行和云端部署提供集成方式。AutoGen 官方已将它列为后续迁移方向。[项目介绍](https://github.com/microsoft/agent-framework)、[迁移指南](https://learn.microsoft.com/en-us/agent-framework/migration-guide/from-autogen/)

## 核心能力

- **Agent 开发组件**：组合模型客户端、工具、MCP、会话和上下文提供器，支持流式回复及状态管理。[官方概览](https://learn.microsoft.com/en-us/agent-framework/overview/)
- **Harness Agent**：提供面向长任务的预装配组件，包括计划、上下文压缩和记忆管理等能力；适用于不希望从零组合 Agent 循环的应用。[官方概览](https://learn.microsoft.com/en-us/agent-framework/overview/)
- **多 Agent 工作流**：表达顺序、并行、移交和群组协作，提供检查点、执行事件与人工输入接口。[工作流概念](https://learn.microsoft.com/en-us/agent-framework/concepts/workflows/)
- **应用扩展与观测**：通过中间件介入调用过程，并使用 OpenTelemetry 记录追踪信息；开发界面和示例帮助检查 Agent 与工作流行为。[能力列表](https://github.com/microsoft/agent-framework)

## 核心概念与工作方式

单个 Agent 负责调用模型、使用工具和产生回复，Session 保存交互状态，Context Provider 向模型调用补充记忆或其他上下文。开发者可以更换这些组件，在同一应用接口下组合不同模型和服务。[官方概览](https://learn.microsoft.com/en-us/agent-framework/overview/)

工作流由 Executor 和 Edge 组成：前者接收输入、执行 Agent 或代码并发出结果，后者负责路由；执行过程产生事件并维护工作流状态。图模式通过连线表达分支与汇合，检查点记录推进位置。各语言 SDK 的功能范围有差异：Python 的函数式工作流仍为实验功能，Go SDK 处于公开预览阶段，支持图工作流，但尚未实现函数式工作流。[语言支持](https://learn.microsoft.com/en-us/agent-framework/overview/)[工作流概念](https://learn.microsoft.com/en-us/agent-framework/concepts/workflows/)

## 使用场景与接入方式

可用于混合业务代码与模型决策的流程、带人工审批的 Agent 应用，以及多角色协作。先安装对应 SDK、配置模型客户端和工具，再选择直接运行 Agent 或把它嵌入工作流；需要托管时，可以结合 Microsoft Foundry 等部署方式。[仓库示例](https://github.com/microsoft/agent-framework)

框架本身负责应用开发与执行组织，托管服务则负责承载部署后的应用。已有 AutoGen 项目可按官方映射迁移 Agent、工具、消息与状态，而不必把历史组件名称直接套到新框架上。[迁移指南](https://learn.microsoft.com/en-us/agent-framework/migration-guide/from-autogen/)

### 两路复核怎样汇成一次提交

报销单 E7 的第 3 版要同时经过金额与发票检查。任一失败都应停在复核阶段，不能只看最后到达的消息。可以按[工作流文档](https://learn.microsoft.com/en-us/agent-framework/concepts/workflows/)把两项检查画成并行分支，再用一个汇总步骤决定是否请求人工确认。

给汇总步骤一个明确约定。结果至少带单据号、单据版本、检查类型、结论和依据。按“单据号、版本、类型”对齐，不能以收到两条消息作为完成条件。

| 到达顺序 | 应有的状态 |
| --- | --- |
| 金额通过，发票未返回 | 等待发票检查 |
| 同一笔金额结果又到一次 | 仍缺发票，不能推进 |
| 发票通过，但对应第 2 版 | 记录过期结果，继续等待第 3 版 |
| 两项均为第 3 版且通过 | 生成一次待确认请求 |

这是应用需要实现的汇总规则。若从 [AutoGen](autogen.md#实验迁移前固定一份对话状态)迁移，先保存一组原有对话和工具事件，把这四条用例送进新流程。以最终业务状态和请求次数判断迁移结果，保留旧系统的消息顺序供排查。
