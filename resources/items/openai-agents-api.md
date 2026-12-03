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
