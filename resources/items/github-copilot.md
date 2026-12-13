---
name: GitHub Copilot SDK（Copilot CLI）
summary: 将 Copilot CLI 的 Agent 执行能力开放给应用的多语言 SDK，支持会话、流式事件、自定义工具和 MCP，复用任务规划与工具执行能力。
type: project
topic: runtime-and-orchestration
role: agent-harness
delivery: library
aliases: ["GitHub Copilot", "Copilot SDK", "Copilot CLI", "github/copilot-sdk"]
keywords: ["Coding Agent", "Agent Harness", "Agent SDK", "会话", "JSON-RPC", "MCP"]
url: https://github.com/microsoft/copilot-sdk
anchor: resource-github-copilot
order: 25
links:
  - label: SDK 代码仓库
    url: https://github.com/microsoft/copilot-sdk
  - label: SDK 文档
    url: https://docs.github.com/en/copilot/how-tos/copilot-sdk
  - label: SDK 快速开始
    url: https://github.com/microsoft/copilot-sdk/blob/main/docs/getting-started.md
  - label: Copilot CLI 文档
    url: https://docs.github.com/en/copilot/concepts/agents/copilot-cli/about-copilot-cli
  - label: CLI 许可
    url: https://github.com/github/copilot-cli/blob/main/LICENSE.md
maintainer: GitHub
form: 多语言 SDK 与 Copilot CLI 运行组件
license: MIT（SDK）；CLI 使用独立产品许可
status:
  label: SDK 已正式发布
  source: https://github.com/microsoft/copilot-sdk#is-the-sdk-production-ready
  checked: '2026-09-28'
updatedAt: '2026-12-14'
reviewedAt: '2026-09-28'
capabilities:
  - id: session-state
    scope: SDK 提供显式会话对象组织交互；跨进程会话保留、文件状态及业务数据仍需按部署方式验证。
    source: https://github.com/microsoft/copilot-sdk/blob/main/docs/getting-started.md
  - id: execution-events
    scope: SDK 可订阅会话消息和状态事件，用于应用界面的进展展示；完整审计和留存需独立设计。
    source: https://github.com/microsoft/copilot-sdk/blob/main/docs/getting-started.md
---

## 背景与目标

GitHub Copilot SDK 将 Copilot CLI 背后的 Agent 运行能力提供给应用开发者，复用其任务规划、工具调用与文件修改能力。CLI 是面向终端用户的入口，SDK 则支持把同类执行能力集成到自己的应用与服务。[官方仓库](https://github.com/microsoft/copilot-sdk)

SDK 采用 MIT 许可；CLI 使用独立的产品许可，接入的模型与服务另有相应条款。SDK 开源不等于整个 Copilot 产品开源。[SDK 许可](https://github.com/microsoft/copilot-sdk/blob/main/LICENSE) · [CLI 许可](https://github.com/github/copilot-cli/blob/main/LICENSE.md)

## 核心能力

- **会话与事件**：创建会话、发送任务，并订阅流式消息，在应用中展示执行结果。[快速开始](https://github.com/microsoft/copilot-sdk/blob/main/docs/getting-started.md)
- **工具扩展**：注册自己的工具处理函数或接入 MCP，配置自定义 Agent、Skills 及权限处理逻辑。[能力概览](https://github.com/microsoft/copilot-sdk)
- **多语言接入**：提供 TypeScript、Python、Go、.NET、Java 与 Rust SDK。[SDK 列表](https://github.com/microsoft/copilot-sdk)

## 核心概念与工作方式

常规接入由应用调用 SDK，SDK 通过 JSON-RPC 与服务模式的 Copilot CLI 通信，并管理 CLI 进程生命周期。应用创建 Session，配置模型、工具和权限；SDK 将任务交给运行组件，并把消息与工具调用事件交回应用。[架构说明](https://github.com/microsoft/copilot-sdk) · [入门示例](https://github.com/microsoft/copilot-sdk/blob/main/docs/getting-started.md)

也可以连接独立运行的 CLI 服务，或按官方支持方式在应用进程中加载运行组件。[部署方式](https://docs.github.com/en/copilot/how-tos/copilot-sdk/setup)

## 使用场景与接入方式

适合内部开发助手、后台自动化和带工具的业务应用。安装对应语言 SDK，完成认证后创建会话；模型访问可使用 Copilot 账户，也可按 BYOK 配置支持的模型提供方。仅需一次性脚本任务时，可直接使用 CLI 的程序化模式。[SDK 接入](https://github.com/microsoft/copilot-sdk) · [CLI 使用方式](https://docs.github.com/en/copilot/concepts/agents/copilot-cli/about-copilot-cli)

### 流式回答结束时，补丁算完成了吗？

要在编辑器里显示代码助手的工作过程，可以先做一个只读的失败测试解释，再尝试生成补丁。按 [SDK 入门的流式示例](https://github.com/microsoft/copilot-sdk/blob/main/docs/getting-started.md)接收 `assistant.message_delta` 和 `session.idle`，分别记录增量文本和会话进入空闲的时刻。

- **渲染**。把“缺少”“时区”“判断”作为三段模拟增量依次交给界面，最终应只有一条完整回答。若还消费了完整消息，检查内容是否被追加了第二遍。
- **结束**。让界面在收到空闲事件后停止显示生成指示。同时保留错误和取消结果，避免所有结束状态都显示为“成功”。
- **验收**。补丁任务另外记录基线提交、实际差异和独立测试退出状态。若没有文件改动，即使回答是“已修好”，界面也应显示未取得可验收补丁。

一个有用的对照是同一份只读输入分别走等待最终结果和流式路径。检查两种界面对同一组录制事件能否给出一致的完成状态。若重新调用了真实模型，则把内容生成差异与界面拼接错误分开排查。
