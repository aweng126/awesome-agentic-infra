---
name: Codex（Agent Harness）
summary: OpenAI 的可复用 Agent Harness，通过 CLI、SDK 与 App Server 提供工具执行、会话状态、流式事件及审批接口，可接入自有产品和自动化流程。
type: project
topic: runtime-and-orchestration
aliases: ["Codex", "Codex CLI", "Codex SDK", "Codex App Server"]
keywords: ["Agent Harness", "Coding Agent", "会话管理", "审批", "SDK", "JSON-RPC"]
role: agent-harness
delivery: self-hosted
url: https://developers.openai.com/blog/codex-as-a-platform
anchor: resource-codex
order: 21
links:
  - label: Harness 介绍
    url: https://developers.openai.com/blog/codex-as-a-platform
  - label: SDK 文档
    url: https://learn.chatgpt.com/docs/codex-sdk
  - label: App Server 文档
    url: https://learn.chatgpt.com/docs/app-server
  - label: 开源组件说明
    url: https://learn.chatgpt.com/docs/open-source
maintainer: OpenAI
form: 开源 Agent Harness、CLI、SDK 与 App Server
updatedAt: '2026-12-30'
reviewedAt: '2026-09-28'
capabilities:
  - id: session-state
    scope: App Server 以线程及轮次组织会话，支持读取已保存历史、恢复和分支；对话恢复不代表项目文件同步回滚。
    source: https://learn.chatgpt.com/docs/app-server
  - id: execution-events
    scope: App Server 提供轮次及交互项的状态通知，用于客户端展示消息、进度及完成状态。
    source: https://learn.chatgpt.com/docs/app-server
  - id: human-review
    scope: 依据权限配置发出操作确认请求，由客户端呈现给用户并反馈决定；接入方仍须落实授权与最小权限。
    source: https://learn.chatgpt.com/docs/app-server#approvals
---

## 背景与目标

Codex 的 Harness 是终端、编辑器等产品界面背后的执行系统，负责组织模型上下文、工具调用和连续任务。OpenAI 将 CLI、SDK 与 App Server 作为开源组件提供，供开发者把 Agent 接入已有产品；模型访问与托管服务另行提供。[平台介绍](https://developers.openai.com/blog/codex-as-a-platform) · [开源范围](https://learn.chatgpt.com/docs/open-source)

## 核心能力

- **任务执行**：运行工具并流式返回过程事件，保存会话状态，让应用继续或恢复任务。
- **执行边界**：使用配置的沙箱与审批策略，向客户端发出需要确认的操作请求。
- **程序化控制**：SDK 面向任务自动化，App Server 提供会话、轮次、中断与审批接口，应用可接入自有工具和界面。[Harness 能力](https://developers.openai.com/blog/codex-as-a-platform)

## 核心概念与工作方式

App Server 用 `Thread` 表示会话，`Turn` 表示一次输入及后续执行，`Item` 表示消息、命令或工具调用等内容。客户端通过双向 JSON-RPC 创建或恢复会话、启动轮次，并消费事件；遇到审批请求时回传决定。[App Server 协议](https://learn.chatgpt.com/docs/app-server)

官方提供 TypeScript 与 Python SDK，用于控制本地 Codex。TypeScript SDK 可启动和续接线程；Python SDK 通过 JSON-RPC 控制本地 App Server。[SDK 文档](https://learn.chatgpt.com/docs/codex-sdk)

## 使用场景与接入方式

可用于 CI 任务、代码维护、内部工具和嵌入式 Agent 产品。一次性自动化可使用 `codex exec`；应用代码可使用 SDK；需要自定义会话界面、流式展示和审批交互时可接入 App Server。[集成入口](https://developers.openai.com/blog/codex-as-a-platform)

如果模型与工具之间的循环交给 [Bedrock Managed Agents for OpenAI](amazon-bedrock-managed-agents-openai.md) 预览服务，团队还可以在自己的环境中运行 `codex exec-server` 来处理命令和文件。对照 [AWS 的接入说明](https://aws.amazon.com/blogs/machine-learning/introducing-amazon-bedrock-managed-agents-for-openai-preview/)，先画出客户端、会话和工作目录分别在哪里，再决定重连后去哪里取结果。

## 把一次执行接到产品界面

考虑一个代码评审侧栏。用户选中某次测试失败，要求定位原因，稍后追加“只改解析器，不改调用方”。两条输入可以放在同一个线程里。每个轮次要单独显示进度，每个可见动作也要与发起它的轮次绑定。多开两个侧栏时，页面当前选中的仓库不一定是刚返回结果的仓库。

[平台介绍](https://developers.openai.com/blog/codex-as-a-platform)区分一次性命令、程序化 SDK 和双向客户端。选择时先看应用是否需要在任务进行中接受新输入。夜间检查可以将最终结果当作作业产物。需要展示命令进度、响应审批和处理中断的侧栏，可以先画出客户端和 App Server 间的事件顺序。

| 宿主动作 | 要保存的关联 | 界面何时更新 |
| --- | --- | --- |
| 打开修复任务 | 业务任务、仓库、线程 ID | 确认会话已建立 |
| 发送补充要求 | 输入版本、轮次 ID | 当前轮次开始后 |
| 接收工具进度 | 操作项 ID、所属轮次、最新状态 | 更新对应项，保留历史轮次 |
| 接到结束事件 | 终态、结果引用、验证记录 | 分开展示执行结束和独立验收 |

### 离线练习：两个轮次交错时如何展示

以下 JavaScript 是本站简化的界面状态示例。保存为 `view.mjs`，用 Node.js 22 以上执行 `node view.mjs`。样本已归一化，实际客户端需要按[协议文档](https://learn.chatgpt.com/docs/app-server)映射消息。示例只消费本地数组，不调用模型。

```js
const events = [
  ["fix", "turn-1", "test", "执行中"],
  ["docs", "turn-2", "test", "执行中"],
  ["fix", "turn-1", "test", "完成"],
];
const rows = new Map();
for (const [thread, turn, item, state] of events) {
  rows.set(JSON.stringify([thread, turn, item]), state);
}
console.log([...rows.values()].join(" / "));
```

预期输出为“完成 / 执行中”。如果只按工具名称更新，最后一个事件会把另一个任务也标成完成。真实客户端还要处理同一操作的多段增量、重复通知和重连后缺失的消息。展示层可以合并相邻进度，验收层仍然需要检查完整结果。

## 续接线程前先核对工作区

[TypeScript SDK](https://learn.chatgpt.com/docs/codex-sdk) 提供 `startThread` 和 `resumeThread`。应用保存线程标识时，可同时记下仓库位置、源提交、最后一次验收用到的测试命令和补丁位置。线程能继续对话，仍然需要单独确认当前目录里有没有上轮写入的内容。

建议先用一次性测试仓库验证四种情况。第一轮只读，第二轮修改一处测试数据，中途关闭界面，再从同一线程回来。依次核对旧消息、未结束的动作、工作区差异和最终测试结果。最后换一份干净副本，检查应用能否识别缺失的补丁并提示重建。把回合结束误当成交付完成，会在第四步暴露出来。

若只需要在自己的脚本里等待最终结果，先阅读 SDK 自动化入口。若希望由自有客户端掌握确认、取消和进度展示，再阅读 [Agent Harness 中的接入对照](../../notes/agent-harness.md#三种接入方式如何取舍)。
