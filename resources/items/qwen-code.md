---
name: Qwen Code
summary: 阿里 Qwen 团队的开源 Coding Agent，提供本地执行循环、工具与会话管理，可通过非交互 CLI、SDK 和 ACP 接入自动化流程。
type: project
topic: runtime-and-orchestration
role: agent-harness
delivery: self-hosted
aliases: ["Qwen Code CLI", "qwen-code"]
keywords: ["Coding Agent", "Agent Harness", "headless", "SDK", "ACP", "子 Agent"]
url: https://github.com/QwenLM/qwen-code
anchor: resource-qwen-code
order: 26
links:
  - label: 官方仓库
    url: https://github.com/QwenLM/qwen-code
  - label: 官方文档
    url: https://qwenlm.github.io/qwen-code-docs/en/users/overview/
  - label: TypeScript SDK
    url: https://qwenlm.github.io/qwen-code-docs/en/developers/sdk-typescript/
  - label: Python SDK
    url: https://github.com/QwenLM/qwen-code/blob/main/docs/developers/sdk-python.md
maintainer: 阿里 Qwen 团队与社区
form: 开源本地 Coding Agent，附程序化 SDK
license: Apache-2.0（CLI 与 TypeScript SDK）；模型与外部服务分别适用其条款
updatedAt: '2026-12-14'
reviewedAt: '2026-09-28'
capabilities:
  - id: session-state
    scope: TypeScript SDK 通过会话标识关联多轮交互；具体会话恢复及业务状态留存应按实际接口版本核验。
    source: https://qwenlm.github.io/qwen-code-docs/en/developers/sdk-typescript/
  - id: execution-events
    scope: SDK 提供分类的消息与结果流，供宿主显示交互进展；不等同于持久审计。
    source: https://qwenlm.github.io/qwen-code-docs/en/developers/sdk-typescript/
---

## 背景与目标

Qwen Code 将模型调用、仓库上下文和工具执行组织成完整的编码任务循环，可在终端、编辑器或自动化程序中运行。它最初基于 Gemini CLI，后续独立演进；Qwen Code 是执行框架，Qwen Coder 则是可供其调用的模型系列。[官方仓库](https://github.com/QwenLM/qwen-code)

## 核心能力

- **任务执行与扩展**：支持子 Agent、技能、MCP、Hooks 和会话管理，在读取代码、修改文件及执行命令之间持续处理任务反馈。[能力概览](https://github.com/QwenLM/qwen-code)
- **程序化接入**：提供非交互 CLI 及 TypeScript、Python、Java SDK。TypeScript SDK 可接收流式消息、控制会话并自定义工具审批，官方将该 SDK 标为实验性。[SDK 文档](https://qwenlm.github.io/qwen-code-docs/en/developers/sdk-typescript/)

## 核心概念与工作方式

CLI 承担工作区中的 Agent 执行，SDK 将提示、模型选择、权限与 MCP 配置传给执行进程，再消费助手消息和最终结果。TypeScript SDK 默认使用随包提供的 CLI；Python SDK 当前依赖外部 `qwen` 可执行文件。[TypeScript SDK](https://qwenlm.github.io/qwen-code-docs/en/developers/sdk-typescript/)、[Python SDK](https://github.com/QwenLM/qwen-code/blob/main/docs/developers/sdk-python.md)

## 使用场景与接入方式

适合仓库维护、测试修复及 CI 中的批量编码任务。可在项目目录运行 `qwen`，通过 `qwen -p` 发起非交互任务，或把 SDK 嵌入自己的开发工具；官方也提供 ACP 与实验性服务模式入口。[使用入口](https://github.com/QwenLM/qwen-code)

## 接入前要确认什么

- **运行位置**。区分本地 CLI、封装 CLI 的 SDK 和部署在工作进程池中的 Hosted Harness。先记录实际执行程序版本，再检查控制面和客户端支持的接口。
- **中断恢复**。测试切换会话、工作进程失去租约、追踪断开三种情况。对有外部写入的任务，恢复前先核对目标系统中的结果。
- **执行边界**。受限 Shell、分布式追踪等设置有各自的适用范围。上线前分别核对工具权限、运行环境和记录内容。

## TypeScript SDK 与内置 CLI 对照

部分 SDK 发布说明保留了多个历史版本段落。下表保留本站此前核对的对应关系，0.1.45 至 0.1.51 的版本号取自发布包中的 `dist/BUNDLED_CLI_VERSION`。

| SDK | 内置 CLI | 核对依据 |
| --- | --- | --- |
| 0.1.44 | 0.29.3 | [发布说明](https://github.com/QwenLM/qwen-code/releases/tag/sdk-typescript-v0.1.44) |
| 0.1.45 | 0.29.4 | [发布说明](https://github.com/QwenLM/qwen-code/releases/tag/sdk-typescript-v0.1.45) · [npm 发布包](https://registry.npmjs.org/@qwen-code/sdk/-/sdk-0.1.45.tgz) |
| 0.1.46 | 0.29.5 | [发布说明](https://github.com/QwenLM/qwen-code/releases/tag/sdk-typescript-v0.1.46) · [npm 发布包](https://registry.npmjs.org/@qwen-code/sdk/-/sdk-0.1.46.tgz) |
| 0.1.47 | 0.29.6 | [npm 发布包](https://registry.npmjs.org/@qwen-code/sdk/-/sdk-0.1.47.tgz) |
| 0.1.48 | 0.29.7 | [npm 发布包](https://registry.npmjs.org/@qwen-code/sdk/-/sdk-0.1.48.tgz) |
| 0.1.49 | 0.29.8 | [npm 发布包](https://registry.npmjs.org/@qwen-code/sdk/-/sdk-0.1.49.tgz) |
| 0.1.50 | 0.29.9 | [npm 发布包](https://registry.npmjs.org/@qwen-code/sdk/-/sdk-0.1.50.tgz) |
| 0.1.51 | 0.29.10 | [npm 发布包](https://registry.npmjs.org/@qwen-code/sdk/-/sdk-0.1.51.tgz) |

## Managed Agent 兼容性记录

### 会话唤醒与遥测

0.29.9 将 Managed Agent 的追踪上下文传到后台工具调用和自动化任务。会话唤醒时，即使查找原追踪记录失败，恢复流程也会继续，只是新记录缺少与原调用的关联。0.29.10 还会保留已安排下次唤醒的守护进程会话，避免用户切换会话或关闭 Web Shell 标签页后循环任务停止。[0.29.9 发布说明](https://github.com/QwenLM/qwen-code/releases/tag/v0.29.9) · [0.29.10 发布说明](https://github.com/QwenLM/qwen-code/releases/tag/v0.29.10)

0.29.7 的 Managed Agent ACP 端点增加标准会话加载、列举和恢复等能力，并统一 JSON-RPC 错误响应。0.29.8 则为 Managed Agent 执行链路加入默认关闭的可选 OpenTelemetry 分布式追踪。对接时需要确认客户端与运行版本支持的能力，以及遥测采集范围。[0.29.7 发布说明](https://github.com/QwenLM/qwen-code/releases/tag/v0.29.7) · [0.29.8 发布说明](https://github.com/QwenLM/qwen-code/releases/tag/v0.29.8)

### 容量与任务恢复

0.29.6 将恢复后尚未得到执行者的回合纳入 Hosted Harness 容量计算，只在有空闲回合容量时交付新任务，并在原执行者失去所有权时关闭等待请求、拒绝迟到回复。扩展子 Agent 可配置 `maxTurns`，限制单次回合中的模型调用轮数。这些是执行控制与恢复机制，不保证外部副作用仅执行一次。[0.29.6 发布说明](https://github.com/QwenLM/qwen-code/releases/tag/v0.29.6)

0.29.5 修复 Hosted Harness 工作领取停滞后的租约续期和响应丢失后的任务状态恢复，并将回复期限的起点改为请求实际送达时刻。该版本也提供 Hosted Agent Sessions 可选的受限 Shell 配置。它不是默认配置，也不代表所有本地 CLI、工具或整个部署环境都受到相同隔离；仍需核实执行环境和权限边界。[0.29.5 发布说明](https://github.com/QwenLM/qwen-code/releases/tag/v0.29.5)

### 工作进程调度

CLI 0.29.3 为只拉取任务的工作进程池补齐了通过对象存储准备、检查和预览扩展包的流程。0.29.4 将拉取设为唯一调度方式，移除了旧的推送和 HTTP 直连模式。[0.29.3 发布说明](https://github.com/QwenLM/qwen-code/releases/tag/v0.29.3) · [0.29.4 调度变更](https://github.com/QwenLM/qwen-code/releases/tag/v0.29.4)
