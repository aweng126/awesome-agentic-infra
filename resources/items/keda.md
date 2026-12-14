---
name: KEDA
summary: 根据队列或其他外部事件驱动 Kubernetes 工作负载伸缩，通过 ScaledObject、ScaledJob 和事件触发器为异步 Agent 任务处理进程提供弹性资源。
type: project
topic: deployment-and-scheduling
aliases: ["Kubernetes Event-driven Autoscaling"]
keywords: ["事件驱动伸缩", "Kubernetes", "HPA", "消息队列", "ScaledObject", "ScaledJob", "缩容到零"]
role: autoscaling
delivery: self-hosted
url: https://keda.sh/docs/latest/concepts/
anchor: resource-keda
order: 7
links:
  - label: 官网
    url: https://keda.sh/
  - label: 代码仓库
    url: https://github.com/kedacore/keda
  - label: 文档
    url: https://keda.sh/docs/latest/concepts/
  - label: 安装指南
    url: https://keda.sh/docs/latest/deploy/
maintainer: KEDA 社区
form: 开源 Kubernetes 事件驱动伸缩组件
license: Apache-2.0
status:
  label: CNCF 毕业项目
  source: https://keda.sh/
  checked: '2026-12-03'
updatedAt: '2026-12-14'
reviewedAt: '2026-12-03'
capabilities:
  - id: event-driven-scaling
    scope: ScaledObject 连接 Kubernetes 工作负载与外部指标，按配置调节副本容量；不是业务工作流引擎。
    source: https://keda.sh/docs/latest/concepts/
  - id: job-scaling
    scope: ScaledJob 为独立批处理任务管理 Kubernetes Job 容量；实际任务逻辑及结果验收由应用负责。
    source: https://keda.sh/docs/latest/concepts/
---

## 背景与目标

KEDA 让 Kubernetes 工作负载根据消息队列、数据库或外部 API 的实际负载伸缩。项目由 Microsoft 与 Red Hat 发起，目前是 CNCF 毕业项目。对于以队列接收任务的 Agent 服务，它可以把等待处理的工作量转化为执行进程数量，连接任务入口与集群计算资源。[官方概览](https://keda.sh/docs/latest/concepts/)、[项目状态](https://keda.sh/)

## 核心能力

- **事件驱动副本伸缩**：使用 ScaledObject 把 Deployment 等工作负载连接到外部指标，可配置上下限、触发条件及空闲时缩容行为。[工作负载伸缩](https://keda.sh/docs/latest/concepts/scaling-deployments/)
- **批处理任务伸缩**：通过 ScaledJob 根据事件创建 Kubernetes Job，适用于独立执行并结束的后台任务。[Jobs](https://keda.sh/docs/latest/concepts/scaling-jobs/)
- **事件源与认证接入**：内置多种 Scaler，支持队列、数据库和监控指标，并通过认证资源配置对事件源的访问。[概念说明](https://keda.sh/docs/latest/concepts/)

## 核心概念与工作方式

Scaler 负责读取某种外部事件源的指标；ScaledObject 指定需要伸缩的工作负载及触发器；TriggerAuthentication 保存触发器使用的认证配置。用户将这些资源提交到 Kubernetes 后，KEDA 控制器开始监测事件并管理伸缩对象。[资源模型](https://keda.sh/docs/latest/concepts/scaling-deployments/)

对普通副本型工作负载，启用缩容至零时，KEDA 负责零副本与一个副本之间的启停；其余副本伸缩由 HPA 使用 KEDA 提供的外部指标处理。ScaledJob 则按照事件和伸缩策略创建批处理 Job。任务领取、处理与确认仍由消费者程序和消息系统完成。[启停与伸缩](https://keda.sh/docs/latest/concepts/scaling-deployments/#activating-and-scaling-thresholds) · [Job 处理流程](https://keda.sh/docs/latest/concepts/scaling-jobs/)

## 使用场景与接入方式

它适合异步 Agent 任务消费者、批量工具执行进程以及根据队列积压调节并发的服务。应用把任务放入选定事件源，执行进程处理任务，KEDA 根据观测到的工作量调整运行实例；具体任务恢复机制可以独立于伸缩配置组织。例如 KEDA 2.21 文档提供 [Temporal Scaler](https://keda.sh/docs/2.21/scalers/temporal/)，可读取 Temporal 任务队列积压或指定 Worker Deployment 版本的积压指标。仅依赖积压判断可能在任务尚在执行时提前缩容，需结合运行任务数量及缩容策略评估。

接入时在集群安装 KEDA，为工作负载选择对应 Scaler，配置触发阈值、认证和副本范围，再创建 ScaledObject 或 ScaledJob。缩容到零依赖能够在无运行副本时继续观测的事件源，CPU、内存触发器本身无法提供这一唤醒信号。[部署入口](https://keda.sh/docs/latest/deploy/)、[伸缩机制](https://keda.sh/docs/latest/concepts/)

### 队列空了，为什么还有任务在跑

设想有 40 份文档等待摘要，消费者每次领取一份。前十份已经被取走，队列对外显示 30 份可领取。最后一批被拿走时，可领取数量变成零，但模型可能还在生成内容。若业务以“报告已经保存”为完成条件，队列长度只回答了部分问题。

| 时刻 | 等待领取 | 正在处理 | 报告已保存 |
| --- | ---: | ---: | ---: |
| 刚提交 | 40 | 0 | 0 |
| 第一批开始 | 30 | 10 | 0 |
| 最后一批已领取 | 0 | 10 | 30 |
| 全部完成 | 0 | 0 | 40 |

这是没有重试、按可见消息计数的合成例子。真实队列可能将处理中消息计入某些指标，先查所用 Scaler 和消息系统的口径。将队列指标同消费者的在途计数、报告记录对齐，再决定缩容条件。

### 选择持续消费者还是独立 Job

长驻消费者可以复用加载好的模型或连接池，按[副本伸缩机制](https://keda.sh/docs/latest/concepts/scaling-deployments/)检查事件唤醒、HPA 和缩容。若单份报告耗时很长、每次需要独立分配资源，按 [ScaledJob 指南](https://keda.sh/docs/latest/concepts/scaling-jobs/)检查新 Job 的创建方式和已运行 Job 如何计数。实际完成数量仍要从处理结果核对。

### 做一次缩容演练

1. 用十份带唯一编号的测试材料从零副本启动，记录首个事件到第一个消费者真正开始工作的时间。
2. 给最后一份增加可控延迟，在队列可见数量为零时查看消费者、容器终止流程和任务回执。观察终止时是否仍有未提交的工作。
3. 让一份已产生结果的测试材料重新投递。最终应有十份可追溯的报告，重试有记录，重复消费不应再发布一份报告。

想知道积压要等多久，可以记录同一时间段内的到达率与实际完成率，带入[100 份表格的容量演练](../../notes/deployment-capacity.md)。单看队列长度还缺少处理速度和执行中的任务数。

若有任务失踪，对照[长任务恢复](../../notes/durable-execution.md)检查先保存结果还是先确认消息。需要为一次用户请求组合多个在线服务时，参阅 [Ray Serve](ray-serve.md)。
