---
name: Pi Agent Harness
summary: 可扩展的开源 Agent Harness，提供终端编码 Agent、TypeScript SDK 与 RPC 接口，组合工具执行、会话管理和上下文压缩，可嵌入自有应用。
type: project
topic: runtime-and-orchestration
aliases: ["Pi", "pi-mono", "pi-coding-agent", "pi-agent-core"]
keywords: ["Agent Harness", "Coding Agent", "会话管理", "上下文压缩", "SDK", "RPC"]
role: agent-harness
delivery: library
url: https://docs.pi.dev/latest
anchor: resource-pi
order: 20
links:
  - label: 官网与文档
    url: https://docs.pi.dev/latest
  - label: 代码仓库
    url: https://github.com/earendil-works/pi
  - label: SDK 文档
    url: https://docs.pi.dev/latest/sdk
  - label: RPC 文档
    url: https://docs.pi.dev/latest/rpc
maintainer: Earendil 与社区
form: 开源 Agent Harness、终端 CLI 与可嵌入 SDK
license: MIT
updatedAt: '2026-12-14'
reviewedAt: '2026-09-28'
capabilities:
  - id: session-state
    scope: 本地会话保存对话历史，支持恢复、分支及上下文压缩；会话分支不意味着工作目录文件随之回滚。
    source: https://docs.pi.dev/latest/sessions
  - id: execution-events
    scope: SDK 提供消息更新和运行生命周期事件，供宿主应用展示进展；不等同于集中式审计服务。
    source: https://docs.pi.dev/latest/sdk
---

## 背景与目标

Pi 将模型、工具和会话组合成可扩展的 Agent 执行系统。用户可以直接在终端中让它阅读项目、编辑文件和运行命令，也可以复用同一套能力构建自有应用。原 `badlogic/pi-mono` 仓库已迁至 `earendil-works/pi`，代码采用 MIT 许可证。[项目仓库](https://github.com/earendil-works/pi) · [许可证](https://github.com/earendil-works/pi/blob/main/LICENSE)

## 核心能力

- **工具与模型**：提供文件和命令工具，支持多种模型提供方，并允许通过扩展加入工具与自定义行为。
- **会话与上下文**：保存会话历史，支持继续、分支和上下文压缩；SDK 可订阅消息、工具调用及运行生命周期事件。
- **扩展资源**：通过技能、提示词模板和扩展定制任务执行与交互方式。[功能概览](https://docs.pi.dev/latest) · [SDK 文档](https://docs.pi.dev/latest/sdk)

## 核心概念与工作方式

`pi-agent-core` 提供有状态的 Agent 循环、工具执行与事件流；`pi-coding-agent` 在其上组合终端交互、会话和扩展资源。SDK 的 `AgentSession` 管理一次会话中的模型、工具、消息与上下文状态，应用通过提交输入和监听事件驱动执行。[Agent Core](https://github.com/earendil-works/pi/blob/main/packages/agent/README.md) · [会话生命周期](https://docs.pi.dev/latest/sdk)

## 使用场景与接入方式

可用于编码自动化、自定义 Agent 界面及后台任务。TypeScript SDK 将 Pi 嵌入 Node.js 或 Bun 进程；其他语言可通过 RPC 控制常驻子进程，以标准输入输出交换 JSONL 命令和事件。两种方式分别面向进程内集成与跨语言控制，工作目录、工具和会话存储由接入方配置。[SDK 接入](https://docs.pi.dev/latest/sdk) · [RPC 接入](https://docs.pi.dev/latest/rpc)

### 实验：同一段对话的两个分支

用户先要求生成报表，后来分别考虑 CSV 和 PDF。保存过三条消息，为什么模型下一轮可能只收到其中两条？可以直接观察 [SessionManager](https://docs.pi.dev/latest/sdk) 的会话树及其选中的路径。

把代码保存为 `branches.mjs`，放到新建的空目录。安装需要联网，运行只操作内存中的三条消息，不请求模型。

```js
import { SessionManager } from '@earendil-works/pi-coding-agent'

const tree = SessionManager.inMemory()
const add = content => tree.appendMessage({
  role: 'user', content, timestamp: Date.now()
})
const active = () => tree.buildSessionContext().messages
  .map(message => message.content).join(' → ')

const start = add('生成报表')
const csv = add('导出 CSV')
tree.branch(start)
add('导出 PDF')
console.log(tree.getEntries().length, active())
tree.branch(csv)
console.log(tree.getEntries().length, active())
```

```sh
npm init -y
npm install --ignore-scripts @earendil-works/pi-coding-agent@1.10.0
node branches.mjs
```

在 Node.js 24.22.0 下运行，输出为

```text
3 生成报表 → 导出 PDF
3 生成报表 → 导出 CSV
```

两行开头都是 3，说明回到旧分支时新分支仍保留在树中。后面的文字来自当前选择的路径。这里没有触发上下文压缩，也没有真的写文件，进程退出后内存树就消失了。实验结束可以移除该目录。

把这个机制用到代码任务时，切换谈话分支并不会自动撤掉另一条路线已经写入的文件。先记录各自的提交或差异，再决定是否需要两份独立工作目录。对照 [ZCode 的恢复检查](zcode.md#让会话记录和仓库版本各自可追溯)。
