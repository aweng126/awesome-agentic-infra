---
name: OpenAI Agents API
summary: 基于 Codex Harness 的托管 Agent 执行服务，统一管理会话、编排、上下文压缩和恢复，应用可选择托管或自有执行环境，并通过事件接收任务进展。
type: project
topic: deployment-and-scheduling
role: hosted-runtime
delivery: managed
aliases: ["OpenAI Agents API", "Managed Codex Harness"]
keywords: ["托管 Agent", "Agent Runtime", "Codex Harness", "持久会话", "沙箱", "事件流"]
url: https://developers.openai.com/api/docs/guides/agents-api/overview
anchor: resource-openai-agents-api
order: 13
links:
  - label: API 概览
    url: https://developers.openai.com/api/docs/guides/agents-api/overview
  - label: 架构说明
    url: https://developers.openai.com/api/docs/guides/agents-api/architecture
  - label: 快速开始
    url: https://developers.openai.com/api/docs/guides/agents-api/quickstart
  - label: 发布说明
    url: https://openai.com/index/introducing-the-agents-api/
maintainer: OpenAI
form: 托管 Agent Harness 与运行服务 API
status:
  label: 公开 Beta
  source: https://help.openai.com/en/articles/20001551-agents-api-beta-faq
  checked: '2026-12-03'
updatedAt: '2026-12-30'
reviewedAt: '2026-12-03'
capabilities:
  - id: managed-harness
    scope: OpenAI 提供并托管 Codex Harness，应用负责提交授权范围内的任务与接收结果；并非自带代码托管服务。
    source: https://developers.openai.com/api/docs/guides/agents-api/architecture
  - id: session-state
    scope: 服务维持任务会话，支持后续交互及上下文延续；独立执行环境中的文件状态依所选模式管理。
    source: https://developers.openai.com/api/docs/guides/agents-api/overview
  - id: execution-events
    scope: 应用可接收任务过程及状态事件，支持流式输出与状态通知；接入方仍负责结果核验。
    source: https://developers.openai.com/api/docs/guides/agents-api/architecture
  - id: execution-environment-choice
    scope: 可选择托管环境、自有环境或无独立环境；自有环境模式不会转移 Harness 服务的托管责任。
    source: https://developers.openai.com/api/docs/guides/agents-api/architecture
---

## 背景与目标

Agents API 将 [Codex Harness](codex.md) 的执行能力作为云端服务开放给开发者，面向需要持续处理任务、跨轮次交互与产物交付的应用。它于 2026 年 9 月 10 日以公开 Beta 方式推出。应用提供业务工具和任务配置，OpenAI 负责 Harness 的运行；这与在应用内部运行 Codex SDK 的集成方式不同。[官方发布说明](https://openai.com/index/introducing-the-agents-api/)

## 核心能力

- **持久会话**：保留任务上下文，支持后续交互，由服务处理上下文压缩和执行恢复。[API 概览](https://developers.openai.com/api/docs/guides/agents-api/overview)
- **执行环境选择**：可以使用 OpenAI 托管沙箱、接入自有沙箱，或在不需要文件和计算的任务中省略沙箱。[架构说明](https://developers.openai.com/api/docs/guides/agents-api/architecture)
- **工具与事件接入**：应用可配置函数工具与 MCP 服务，通过事件流或 Webhook 获得执行进展与结果。[架构说明](https://developers.openai.com/api/docs/guides/agents-api/architecture)

## 核心概念与工作方式

Agent 保存模型、指令和可用工具等定义；Environment 描述可选的工作环境；Session 是持续处理任务的实例；事件和输出项用于传递输入、过程与结果。Harness 始终由 OpenAI 托管，自有沙箱模式只改变工具执行环境的归属，环境的资源供给、连接与关闭由接入方负责。[架构说明](https://developers.openai.com/api/docs/guides/agents-api/architecture)

## 使用场景与接入方式

适用于文档处理、数据分析和内部业务助手等需要异步推进、会话连续性与产物交付的场景。开发者可从 API 快速开始了解 Agent 定义、任务提交和结果接收；应结合具体任务评估工具权限、环境选择及数据管理要求。[快速开始](https://developers.openai.com/api/docs/guides/agents-api/quickstart)

### 从无需工作区的任务开始

假设客服系统提供一个返回订单合计的函数。第一期只要读结果并解释差额，应用可以先不分配运行命令的环境。按[架构文档](https://developers.openai.com/api/docs/guides/agents-api/architecture)，没有执行环境时仍可让 Harness 使用远程 MCP 或由应用处理函数工具。此时缺少内建工作区文件和命令执行能力。

官方架构用下面的配置片段表达无环境模式。它仅是选项示例，创建实际任务还要按[快速开始](https://developers.openai.com/api/docs/guides/agents-api/quickstart)准备账户、Agent 和会话。

```json
{
  "environment": {"type": "none"}
}
```

如果第二期改为“读取三份表格，运行校验并生成带公式的工作簿”，需要判断这些动作由应用已有服务承担，还是给 Agent 分配能处理文件与执行代码的环境。把入口从只读查询扩展到文件操作时，补查结果保存位置和清理责任。

### 一次报告交付要保留哪些记录

| 记录 | 用来回答的问题 |
| --- | --- |
| 应用任务号与会话标识 | 重连后应该查哪项工作 |
| 工具调用与业务回执 | 本次订单查询或写入是否已经执行 |
| 工作区标识与文件摘要 | 最终交付的是哪份文件，是否已经转存 |
| 终态与接收方确认 | 生成、保存和用户收到分别发生在什么时候 |

先用不含客户数据的模拟工具做一轮测试。在应用已取得结果、用户界面尚未显示时刷新页面。恢复后按原任务展示已生成的报告，并验证工具没有再次提交。若接入自有环境，再检查断开后由谁负责释放资源。

### 切换到 Bedrock 时哪些设置要重查

[AWS 的 BMA 预览](amazon-bedrock-managed-agents-openai.md)也使用 Codex Harness。对照 [AWS 的接口差异表](https://docs.aws.amazon.com/bedrock/latest/userguide/bedrock-managed-agents-openai-differences.html)，保留原测试中的会话消息和预期结果，逐项核对身份签名、模型标识、环境配置和远程工具。原来通过 HTTP 地址连接的远程 MCP 服务，在 BMA 中要经过 AgentCore Gateway。能读回一段对话后，还要检查工具确实在预期身份下读取了正确的文件。

[托管运行时专题](../../notes/managed-agent-runtime-landscape.md)列出了执行循环、会话、工具与计算环境的责任。若要在自己启动的进程中直接控制执行流程，可对照 [Codex](codex.md)。本页没有发起付费 API 调用。
