---
name: TraeCode CLI
summary: 字节跳动 TRAE 的本地编程 Agent，支持交互式终端、脚本与 CI 非交互执行，通过 ACP 接入编辑器，并提供会话管理、工具扩展和权限控制。
type: project
topic: runtime-and-orchestration
role: agent-harness
delivery: self-hosted
aliases: [TRAE CLI, TraeCode, traecli, 字节编程智能体]
keywords: [Coding Agent, Agent Harness, 编程智能体, ACP, 非交互执行, CI, MCP]
url: https://docs.trae.cn/cli_about-trae-code-cli-2
anchor: resource-trae-code-cli
order: 30
links:
  - label: 产品官网
    url: https://www.trae.cn/
  - label: CLI 概述
    url: https://docs.trae.cn/cli_about-trae-code-cli-2
  - label: 快速开始
    url: https://docs.trae.cn/cli_get-started-with-trae-cli
  - label: 命令行与自动化
    url: https://docs.trae.cn/cli_command-line-parameters
  - label: ACP 接入
    url: https://docs.trae.cn/cli_agent-client-protocol
maintainer: 字节跳动 TRAE 团队
form: 商业编程产品的本地 CLI 与 ACP 服务端
updatedAt: '2026-12-14'
reviewedAt: '2026-09-28'
status:
  label: CLI 2.0 限企业版旗舰版套餐客户
  source: https://docs.trae.cn/cli_about-trae-code-cli-2#使用限制
  checked: '2026-12-03'
capabilities:
  - id: session-state
    scope: CLI 2.0 支持对话回溯和历史浏览，并提供独立的工作区变更回退功能；不可等同于任意文件的备份服务。
    source: https://docs.trae.cn/cli_basic-usage
  - id: human-review
    scope: CLI 2.0 提供目录信任及按权限策略审批的机制，工作区范围外操作需按配置审查；自动评审不等同于人工授权。
    source: https://docs.trae.cn/cli_permission-and-sandbox
---

## 背景与目标

TraeCode CLI 将 TRAE 的编程 Agent 能力带到本地终端，围绕项目代码完成理解、修改、命令执行和变更评审。它提供交互式对话与程序化任务入口，方便团队将编程 Agent 接入日常开发和自动化流程。[CLI 概述](https://docs.trae.cn/cli_about-trae-code-cli-2)

官方 CLI 2.0 文档注明当前仅 TRAE 企业版旗舰版套餐客户可使用；其他版本及套餐的能力范围应另行确认。[使用限制](https://docs.trae.cn/cli_about-trae-code-cli-2)

## 核心能力

- **代码任务执行**：读取工作区、修改代码、运行项目命令，根据测试结果继续处理任务。[能力介绍](https://docs.trae.cn/cli_about-trae-code-cli-2)
- **非交互自动化**：`traecli exec` 可由脚本和 CI 调用，支持 JSONL 事件输出及按 JSON Schema 约束最终响应。[命令行参数](https://docs.trae.cn/cli_command-line-parameters)
- **会话与运行控制**：支持恢复、分叉会话，配置工具访问、审批与沙箱策略，并可在 Git worktree 中开展任务。[命令行参数](https://docs.trae.cn/cli_command-line-parameters)
- **扩展与编辑器接入**：通过插件、Skills 和 MCP 接入外部能力，通过 ACP 向兼容客户端提供 Agent 执行服务。[概述](https://docs.trae.cn/cli_about-trae-code-cli-2) · [ACP 文档](https://docs.trae.cn/cli_agent-client-protocol)

## 核心概念与工作方式

同一 CLI 可以承担终端交互、一次非交互任务，或编辑器背后的 Agent 服务端。ACP 模式将交互界面与执行进程分开：客户端启动或连接 CLI，由它在工作区内执行任务并返回过程与结果。[ACP 接入](https://docs.trae.cn/cli_agent-client-protocol)

在自动化场景中，调用方传入任务并消费结构化输出；会话、工具范围和运行策略由 CLI 参数及配置控制。[自动化参数](https://docs.trae.cn/cli_command-line-parameters)

## 使用场景与接入方式

适用于代码修复、测试与评审任务、研发流水线和编辑器集成。安装后在项目目录运行 `traecli`，脚本使用 `traecli exec`，ACP 客户端使用 `traecli acp serve`。[快速开始](https://docs.trae.cn/cli_get-started-with-trae-cli) · [ACP 接入](https://docs.trae.cn/cli_agent-client-protocol)

官方文档当前将 CLI 2.0 的使用范围限定为 TRAE 企业版旗舰版套餐客户；接入前需确认账号权限。本条介绍 CLI 的执行能力，TRAE 的 IDE 和插件属于同一产品体系的其他入口。[使用范围](https://docs.trae.cn/cli_about-trae-code-cli-2#使用限制)

### 让 CI 分别收下过程、结论和证据

准备一个故意缺少日期边界测试的小仓库。希望任务结束时拿到两样东西，供人阅读的修改解释，以及可以独立复跑的测试。按 [TRAE CLI 命令行参数](https://docs.trae.cn/cli_command-line-parameters)先决定保存什么。

| 输出 | 适合交给谁 | 不能单凭它判断什么 |
| --- | --- | --- |
| `exec --json` 的 JSONL 事件 | 进度面板和排查脚本 | 某条消息说通过，未必覆盖最后一次改动 |
| `--output-last-message` 保存的最后一条消息 | 评审者 | 一段说明不能还原真实差异 |
| `--output-schema` 约束的最终结构 | 后续读取程序 | 结构正确仍可能引用不存在的测试 |

给验收程序一个反例，准备一份符合结构的结果，其中声称新增了一个测试，工作区却没有对应差异。验收程序应当指出缺少证据。再换成真正修改过的工作区，由 CI 在相同基线上独立复跑，匹配用例名称、退出状态和提交版本。

使用 `--ephemeral` 的一次性任务还要单独保存本次必要产物，不能依赖事后重新打开本地会话。保存过程日志前检查是否含有不应进入构建产物的内容。
