---
name: Claude Agent SDK（Claude Code）
summary: 将 Claude Code 的执行循环、内置工具和上下文管理开放给 Python 与 TypeScript 应用，提供会话、权限、Hooks、MCP 与子 Agent 接口。
type: project
topic: runtime-and-orchestration
aliases: ["Claude Code SDK", "Claude Agent", "Claude Code"]
keywords: ["Agent Harness", "Coding Agent", "会话管理", "权限控制", "Hooks", "MCP"]
role: agent-harness
delivery: library
url: https://code.claude.com/docs/en/agent-sdk/overview
anchor: resource-claude-agent-sdk
order: 22
links:
  - label: 官方文档
    url: https://code.claude.com/docs/en/agent-sdk/overview
  - label: 快速开始
    url: https://code.claude.com/docs/en/agent-sdk/quickstart
  - label: Python SDK 仓库
    url: https://github.com/anthropics/claude-agent-sdk-python
  - label: TypeScript SDK 仓库
    url: https://github.com/anthropics/claude-agent-sdk-typescript
maintainer: Anthropic
form: 运行 Claude Code 执行组件的 Python / TypeScript SDK
license: Python SDK 源码为 MIT；Agent SDK 使用受 Anthropic 商业条款约束，各组件许可分别适用
updatedAt: '2026-12-24'
reviewedAt: '2026-09-28'
capabilities:
  - id: session-state
    scope: SDK 保存对话历史，支持继续、恢复及分支；会话持久化与文件检查点是不同机制。
    source: https://code.claude.com/docs/en/agent-sdk/sessions
  - id: human-review
    scope: SDK 提供权限确认及用户输入接口，接入应用需负责呈现确认内容、取得真实用户决定并处理拒绝。
    source: https://code.claude.com/docs/en/agent-sdk/user-input
  - id: execution-events
    scope: 可消费完整消息和结果，按选项额外接收流式片段，宿主负责区分增量与完整消息。
    source: https://code.claude.com/docs/en/agent-sdk/streaming-output
---

## 背景与目标

Claude Agent SDK 将 Claude Code 使用的 Agent 循环、工具和上下文管理提供给应用开发者，支持以 Python 或 TypeScript 构建能够读写文件、执行命令和完成多步任务的 Agent。SDK 在开发者运行的进程环境中调用 Claude Code 执行组件。[产品概览](https://code.claude.com/docs/en/agent-sdk/overview)

## 核心能力

- **执行与上下文**：内置文件操作、命令执行等工具，由执行循环处理模型调用、工具结果与上下文。
- **会话与控制**：支持继续或分支会话，通过权限配置和 Hooks 控制工具使用及运行行为。
- **能力扩展**：接入自定义工具、MCP、技能和子 Agent，流式返回消息与任务结果。[能力说明](https://code.claude.com/docs/en/agent-sdk/overview)

## 核心概念与工作方式

应用通过 `query` 等接口提交输入及运行配置，消费异步消息流；SDK 调用 Claude Code 执行程序，由后者运行工具与 Agent 循环。Python 和 TypeScript 安装包在支持的平台上随包提供所需执行程序，也允许配置已有安装。[快速开始](https://code.claude.com/docs/en/agent-sdk/quickstart)

Python SDK 仓库源码采用 MIT；TypeScript SDK 仓库注明使用受 Anthropic 商业条款约束。官方同样为 Agent SDK 使用规定商业条款，具体组件另有许可证时分别适用。[Python 许可](https://github.com/anthropics/claude-agent-sdk-python/blob/main/LICENSE) · [TypeScript 条款](https://github.com/anthropics/claude-agent-sdk-typescript/blob/main/LICENSE.md)

## 使用场景与接入方式

可用于代码维护、文件处理和业务任务自动化。在自有应用中安装对应 SDK，配置模型访问凭证、工作目录和工具权限，再接收执行消息。Agent SDK 是程序化接入入口；终端交互使用 Claude Code CLI，官方托管执行则属于另一项 Managed Agents 服务。[接入与产品边界](https://code.claude.com/docs/en/agent-sdk/overview)

## 继续最近一次任务，还是指定会话

[会话文档](https://code.claude.com/docs/en/agent-sdk/sessions)区分默认继续、指定标识恢复和从既有会话分支。用两个用户同时处理同一仓库的情况来理解它们的区别。

| 需求 | 先考虑的入口 | 宿主需要保存什么 |
| --- | --- | --- |
| 个人在同一目录里继续刚才的工作 | continue | 目录归属和最近会话是否就是目标任务 |
| 用户从历史列表点开某一条 | resume | 当前用户、业务任务与明确会话 ID 的对应关系 |
| 基于同一段对话探索另一种修复 | fork | 父会话、分支 ID 与各自工作区的关系 |

若后台进程共享一个目录，“最近一次”可能属于另一条任务。在测试中交替运行 A 和 B，再选择 A，核对回复是否接续 A 的要求。跨机器恢复还要按文档检查会话材料是否可用。分支会话与代码分支分别验证，两支对话同时写同一目录仍可能相互影响。

### 将增量消息和最终结果分开

假设一个工具参数分三次到达，前两次还不是完整 JSON。界面可以展示正在生成的状态，执行记录应等到完整对象就绪。启用部分消息后，SDK 会在通常的消息与结果之外提供流式事件。把两类内容直接追加到同一条记录，容易出现文本重复、工具次数翻倍。[流式输出](https://code.claude.com/docs/en/agent-sdk/streaming-output)

以下是归一化后的宿主处理伪代码。消息名不代表实际 SDK 类型，接入时按所选语言版本映射。

```text
片段到达 → 只更新当前内容块的预览
完整块到达 → 替换预览，按块标识写入一次
工具结果到达 → 关联原调用，更新该操作状态
本轮结束 → 记录终态，另行核验产物
```

### 后台任务又触发一轮，第一轮的结果去哪了

把两轮输出区分开。第一轮按约定返回结构化的测试清单，后台工作结束后又触发一轮，最后一句只说“报告已保存”。如果作业只保存最后一段文字，就会丢掉先前用来验收的清单。

[Claude Code 2.1.353](https://github.com/anthropics/claude-code/releases/tag/v2.1.353) 在 `claude -p --output-format json` 的输出中加入 `earlier_results`，保留这种情况下较早回合的回答。该版也修复了使用 `--json-schema` 时，后续回合可能导致 `structured_output` 缺失的问题。分别用单轮和两轮样本复测，检查原清单能否解析、最新回答是否对应实际文件。这里说的是命令行 JSON 输出，使用 SDK 时仍按对应语言的消息类型读取。

若运行记录中连子任务的回报都没有，先查进程何时退出。[2.1.354](https://github.com/anthropics/claude-code/releases/tag/v2.1.354) 修复了 `claude -p` 在后台命令结束等情况下偶尔早于子任务回报退出的问题。把命令结束、子任务回报和主进程退出分别记时。确认回报到达后，再核对上面的 JSON 字段。

### 等待用户时的三个检查点

[用户输入文档](https://code.claude.com/docs/en/agent-sdk/user-input)说明，前面的权限判断可能已决定某次工具调用。需要用户输入的请求才会进入相应回调。验证时准备一项可直接读取的材料、一项需要确认的修改和一个信息不足的问题，分别观察工具事件、确认回调与用户答复。

宿主把等待中的请求绑定到具体会话、操作和输入版本。若用户在另一个标签页取消了任务，迟到的确认需要重新核对当前状态。恢复后应展示仍待处理的决定，并在必要时重新取得确认。测试时单独记录等待耗时，避免误把用户离开页面的时间计入模型生成延迟。

## 命令超时与会话恢复

如果应用要在后台运行耗时的构建命令，先核对 SDK 实际使用的 Claude Code 执行程序版本。Claude Code 2.1.336 为 Agent SDK 和云端会话加入了 `BASH_DEFAULT_BACKGROUND_TIMEOUT_MS`，可按毫秒延长后台 Shell 命令的默认时限。前台命令仍使用原有的超时设置。[Claude Code 2.1.336 发布说明](https://github.com/anthropics/claude-code/releases/tag/v2.1.336)

Claude Code 2.1.337 修复了创建会话分支后会话内周期任务重复运行，以及云端和自托管会话重启后误报工作流丢失的问题。依赖相关运行形态的应用应对照实际执行程序版本，并测试会话分支和重启后的任务交付行为。[Claude Code 2.1.337 发布说明](https://github.com/anthropics/claude-code/releases/tag/v2.1.337)

后续 2.1.339 修复工作树在刚保存改动或仍运行任务时被错误清理、定时任务恢复后漏跑等问题；2.1.340 修复进程在回复期间被终止后恢复会话时遗漏消息；2.1.341 进一步修复后台会话重启时重复首条提示或工具调用、定时任务跨会话重复运行或漏跑。应用不能仅凭会话恢复成功认定外部操作恰好执行一次，仍需在应用层核对任务与产物，并按实际执行版本测试。[2.1.339](https://github.com/anthropics/claude-code/releases/tag/v2.1.339) · [2.1.340](https://github.com/anthropics/claude-code/releases/tag/v2.1.340) · [2.1.341](https://github.com/anthropics/claude-code/releases/tag/v2.1.341)

在 Claude Code 2.1.345 的终端界面中，可在 `/workflows` 按 `p` 恢复失败或手动停止的工作流，已完成的 Agent 会被跳过。2.1.346 修复了删除后台会话时误删其他会话仍在使用的工作树，以及 Agent SDK、`claude -p` 和云端会话中超时设置超过 10 分钟的命令提前结束的问题。[2.1.345 发布说明](https://github.com/anthropics/claude-code/releases/tag/v2.1.345) · [2.1.346 发布说明](https://github.com/anthropics/claude-code/releases/tag/v2.1.346)

## 追踪与提示记录

使用 OpenTelemetry 时，2.1.346 将失败回合的状态标为错误，并在 Span 中补充错误类型、请求设置和工具名称。终端和 SDK 会话默认关闭 `OTEL_LOG_SYSTEM_PROMPTS`。开启后会记录自定义及追加的系统提示，应先检查这些内容能否进入追踪后端。[2.1.346 遥测变更](https://github.com/anthropics/claude-code/releases/tag/v2.1.346)
