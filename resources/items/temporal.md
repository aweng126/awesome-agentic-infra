---
name: Temporal
summary: 通用持久执行平台，通过 Workflow 与 Activity 组织任务，支持失败重试及等待外部事件后继续执行。官方提供 Agent 循环、工具调用和人工审批的集成示例。
type: project
topic: runtime-and-orchestration
aliases: ["Temporal Workflow"]
keywords: ["持久执行", "Durable Execution", "Workflow", "Activity", "失败恢复", "人工审批"]
role: workflow-engine
delivery: hybrid
url: https://docs.temporal.io/ai
anchor: resource-temporal
order: 9
links:
  - label: 官网
    url: https://temporal.io/
  - label: 服务端仓库
    url: https://github.com/temporalio/temporal
  - label: 文档
    url: https://docs.temporal.io/
  - label: Agent 场景
    url: https://docs.temporal.io/ai
  - label: 快速开始
    url: https://docs.temporal.io/quickstarts
maintainer: Temporal Technologies 与社区
form: 开源持久执行平台与托管云服务
license: MIT（服务端）
updatedAt: '2026-12-14'
reviewedAt: '2026-12-03'
capabilities:
  - id: workflow-definition
    scope: 使用代码表达工作流定义，工作流负责流程控制，外部操作由 Activity 承担。
    source: https://docs.temporal.io/workflows
  - id: workflow-recovery
    scope: 根据已保存的事件历史重建工作流执行状态，不等同于恢复进程内存快照。
    source: https://docs.temporal.io/workflows
---

## 背景与目标

Temporal 为长时间运行的应用提供持久执行能力，使业务流程可以跨越进程失败、网络问题和外部等待继续推进。项目源自 Uber Cadence，提供开源服务端、多语言 SDK 和 Temporal Cloud 托管服务。[项目介绍](https://github.com/temporalio/temporal)

它面向通用业务流程。在 Agent 应用中，可以用它组织模型调用、工具操作和人工审批，把需要持续推进的任务放进可追踪的工作流；具体 Agent 推理逻辑仍由应用或接入的框架提供。[Agent 场景](https://docs.temporal.io/ai)

## 核心能力

- **代码定义流程**：通过 Workflow 表达分支、等待和多步骤任务，服务记录执行历史，支持中断后继续推进。[Workflow 概览](https://docs.temporal.io/workflows)
- **外部操作管理**：把模型 API、业务服务或其他有副作用的操作放入 Activity，配置超时和重试策略。[Activity 概览](https://docs.temporal.io/activities)
- **任务分发与执行**：Worker 从 Task Queue 获取工作，用不同队列和 Worker 配置承载不同工作负载。[Worker 概览](https://docs.temporal.io/workers)
- **Agent 流程集成**：官方 AI Cookbook 提供模型调用、工具执行、结构化输出、人工审批等示例，Durable AI 文档同时覆盖 Agent 状态与共享平台中的任务调度。[Durable AI](https://docs.temporal.io/ai)

## 核心概念与工作方式

Workflow 定义任务的推进逻辑，Activity 承担具体操作，Worker 执行应用代码，Temporal Service 保存历史并协调任务分发。客户端发起 Workflow 后，Worker 持续处理相应任务，操作结果回到工作流并决定下一步。[Workflow](https://docs.temporal.io/workflows)、[Worker](https://docs.temporal.io/workers)

例如 Agent 可在 Workflow 中循环选择下一步，将模型请求和工具调用封装为 Activity，并在需要批准时等待外部事件。Activity 可能因失败而重试，因此涉及写入、发消息等操作时，应用需要按业务定义幂等处理。[Activity 说明](https://docs.temporal.io/activities)

## 使用场景与接入方式

可用于跨分钟或数天的 Agent 任务、带人工审批的业务自动化，以及需要失败恢复的处理流水线。开发者选择 SDK，编写 Workflow、Activity 和 Worker，连接本地开发服务、自建集群或 Temporal Cloud；云服务承载协调层，应用 Worker 按所选部署方式运行。[快速开始](https://docs.temporal.io/quickstarts)、[执行模型](https://docs.temporal.io/workers)

## 一张工单怎样跨过两次进程退出

把一次报表交付拆成计算、等待审核、创建工单和通知四步。发起者只需要一个能长期查询的业务标识。执行器可以更换，审批可能延后两天，已经完成的计算应尽量复用。

| 位置 | 适合放什么 | 本例中的可观察结果 |
| --- | --- | --- |
| Workflow | 分支、等待、重试后的决策 | 现在等哪一版报告的审批 |
| Activity | 外部计算、读写文件、创建工单 | 报告引用、工单编号或明确的失败 |
| 业务存储 | 报告内容与版本 | 不同时刻读取同一版本得到相同产物 |
| 目标系统 | 工单和它的业务关联 | 能独立核对工单是否真实存在 |

[工作流历史与重放](https://docs.temporal.io/workflow-execution)解释了为什么替换一个执行器后还能恢复流程。把“重放工作流代码”和“重新发起外部请求”分开看。某个 Activity 的结果已经写入历史时，重放可以使用该结果。如果目标已经处理了请求，Activity 却没有成功报告完成，新的尝试仍可能再次操作目标。[Activity 的幂等性要求](https://docs.temporal.io/activity-definition#idempotency)

### 等待审批时怎样与外界交互

[消息传递文档](https://docs.temporal.io/encyclopedia/workflow-message-passing)区分 Query、Signal 和 Update。三者适合不同的界面语义。

- **查询状态**。展示“仍在等 v3 审核”时，可用 Query 读取状态。查询本身不应改变流程。
- **送达决定**。只需要异步通知执行中的流程时，可考虑 Signal。发送完成后，界面仍需核对决定是否已经被业务逻辑采纳。
- **需要处理结果**。调用端想知道审批是否被接受，或是否因版本过期被拒绝时，可以评估 Update，明确客户端要等到哪个阶段。

假设 v3 的审批到达时已有 v4。接收方先核对报告版本和任务状态，保存过期原因，再决定是否需要新审批。即便消息送达可靠，也只有业务逻辑能判断这个决定还适不适用。

### 三个故障点的验收顺序

下面是本地开发环境的测试设计，使用模拟工单服务。先按[快速开始](https://docs.temporal.io/quickstarts)选择 SDK，启动开发服务和一个 Worker。把模拟工单存储放在 Worker 进程外，记录每次尝试及最终工单数。

1. 报表计算完成、流程等待审批时退出 Worker。重新启动并送达审批，核对报告版本和计算调用次数。
2. 让模拟工单服务在保存记录后丢弃响应。观察 Activity 尝试次数和目标记录数量。相同业务键再次出现时让模拟服务返回原编号，再与每次都新建的实现比较。
3. 保留一份在途历史，在测试环境验证修改后的流程能否处理原有事件顺序。升级节点名、改变分支或调整步骤前，先核对对应 SDK 的重放兼容约束。

完成测试后停止专用 Worker 与开发服务，清理模拟工单数据。不要仅凭客户端收到了成功通知结束验收。把尝试、持久化结果和实际工单逐一对齐，可以定位重复交付到底发生在哪一层。

如果当前的主要问题是如何让图中断并继续，可以先运行 [LangGraph 的跨进程审批实验](langgraph.md#实验在另一个进程里继续审批)。若难点在跨服务操作结果不确定，先试[工单回执演练](../../notes/durable-execution.md)，再选择恢复机制。
