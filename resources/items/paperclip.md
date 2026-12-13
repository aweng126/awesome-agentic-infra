---
name: Paperclip
summary: 组织级多 Agent 协作平台，提供任务分配与委派、事件唤醒、审批和预算管理，通过 Adapter 对接已有 Agent Runtime 并衔接跨运行会话。接入方式见 [Adapter 文档](https://docs.paperclip.ing/reference/adapters/overview/)。
type: project
topic: runtime-and-orchestration
aliases: ["Paperclip AI"]
keywords: ["组织协作", "多 Agent", "任务委派", "审批", "预算", "Heartbeat", "Adapter"]
role: collaboration-platform
delivery: self-hosted
url: https://github.com/paperclipai/paperclip
anchor: resource-paperclip
order: 7
links:
  - label: 官网
    url: https://paperclip.ing/
  - label: 代码仓库
    url: https://github.com/paperclipai/paperclip
  - label: 文档
    url: https://docs.paperclip.ing/
  - label: 快速开始
    url: https://docs.paperclip.ing/guides/getting-started/five-minute-path/
  - label: Adapter 文档
    url: https://docs.paperclip.ing/reference/adapters/overview/
maintainer: Paperclip Labs 与社区
form: 开源组织级 Agent 协作平台
license: MIT
updatedAt: '2026-12-14'
reviewedAt: '2026-12-03'
capabilities:
  - id: human-review
    scope: 组织治理层为需审批的决策提供待办队列，用户可同意、拒绝或要求修订；不替代接入 Runtime 的工具级权限控制。
    source: https://docs.paperclip.ing/guides/day-to-day/approvals/
  - id: task-activity-view
    scope: 组织仪表盘显示成员与任务状态、待审批事项和近期活动，供负责人检查进度与异常；具体产物正确性仍需人工验收。
    source: https://docs.paperclip.ing/guides/day-to-day/dashboard/
  - id: budget-governance
    scope: 费用与预算模块记录已知运行支出并约束组织资源使用；部分计费数据可能为估算、未知或待入账，不等同于个人支付预算。
    source: https://docs.paperclip.ing/guides/day-to-day/costs/
  - id: session-state
    scope: 部分适配器支持已有会话的延续，实际历史保存与恢复行为取决于所接入的 Runtime 和版本，平台不保证任意运行环境状态可恢复。
    source: https://docs.paperclip.ing/reference/adapters/overview/
---

## 背景与目标

Paperclip 面向同时管理多个 Agent 的场景，把目标、成员职责、任务进展和成本放进同一个工作界面。项目提供 Node.js 服务端与 React 界面，让用户为已有 Agent 分配工作、观察产出并参与审批。[项目介绍](https://github.com/paperclipai/paperclip)

在本仓库的分类中，它位于运行时与编排的组织协作层：管理谁承担任务、何时执行及如何审查结果，实际模型推理和工具执行由接入的 Agent Runtime 承担。[Adapter 职责](https://docs.paperclip.ing/reference/adapters/overview/)

## 核心能力

- **目标与任务管理**：使用 Company、Project、Goal 和任务关联工作背景，让任务分配与组织目标保持联系。[核心概念](https://docs.paperclip.ing/guides/welcome/key-concepts/)
- **成员与运行协调**：为 Agent 设置角色和汇报关系，通过 Heartbeat 唤醒处理工作，并记录每次运行的结果及会话信息。[核心概念](https://docs.paperclip.ing/guides/welcome/key-concepts/)
- **审批与预算**：提供审批关口、组织/项目/Agent 层级预算及成本记录，用户可以检查进度、干预工作或暂停成员。[项目能力](https://github.com/paperclipai/paperclip)
- **连接与权限**：连接外部业务服务时，可以分别管理人员访问、Agent 使用资格与操作审批；任务产出也可集中预览与反馈。[项目能力](https://github.com/paperclipai/paperclip)
- **多种执行端接入**：通过 Adapter 连接本地 Agent、命令行程序或 HTTP 服务，也支持独立开发适配插件。[Adapter 文档](https://docs.paperclip.ing/reference/adapters/overview/)

## 核心概念与工作方式

Company 是一组目标、成员、任务和预算的组织边界，Agent 是其中承担职责的成员；一次 Heartbeat 对应一次唤醒和执行机会。任务板保存工作上下文，用户可以看到任务分配、评论和产出，而不必只依赖某个终端中的对话。[核心概念](https://docs.paperclip.ing/guides/welcome/key-concepts/)

Adapter 在运行前检查环境，启动或调用实际执行端，传递任务与唤醒上下文，再收集结果、会话状态和使用量。执行端如何启动及继续会话，由具体适配器实现。[Adapter 文档](https://docs.paperclip.ing/reference/adapters/overview/)

## 使用场景与接入方式

适合把多个编程或业务 Agent 组织为持续协作团队，也可用于需要审批和费用可见性的自动化工作。安装服务后，创建 Company、配置成员及其 Adapter，设置目标与预算，再从任务板发起工作；官方入门示例从创建组织和首位负责协调的 Agent 开始。[快速开始](https://docs.paperclip.ing/guides/getting-started/five-minute-path/)

### 一张任务卡跨了两次运行，进度接在哪里？

编辑员负责把两份材料整理成草稿，复核员只能给意见。第一次运行只处理完材料 A，第二次运行收到“材料 B 已补齐”的事件。调试时同时记录三种标识。

| 标识 | 例子 | 回答的问题 |
| --- | --- | --- |
| 组织中的任务 | 稿件 17 | 谁承担交付责任、完成条件是什么 |
| 执行记录 | 运行 1 与运行 2 | 哪次被唤醒、用了多久、产出了什么 |
| 外部会话与产物 | 编辑会话 S、草稿 v1 | 运行时可以接着读什么，成果在哪里 |

[Adapter 的职责说明](https://docs.paperclip.ing/reference/adapters/overview/)包括启动运行、收集结果、会话状态与用量。不同适配器能保留的上下文不同。准备两次演练，一次保留外部会话，一次只交给新的运行一份可读草稿和剩余清单。

两条路径都要保留材料 A，补齐 B 后只生成一个待复核版本。若复核员驳回，再看原因能否回到同一任务。平台的[审批入口](https://docs.paperclip.ing/guides/day-to-day/approvals/)与这份稿件具体采用的业务复核流程要分别确认，避免把一次运行成功当成审批已经完成。
