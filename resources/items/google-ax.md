---
name: Google AX
summary: Google 开源、可自托管的声明式 Agent 工作负载编排平台，通过 Task、Workspace、Model 和 Gateway 管理任务、环境、模型与网络策略，基于 Kubernetes 上的 Agent Substrate 执行。当前核心规范仍在演进，详见 [概念文档](https://github.com/google/ax/blob/main/docs/concepts.md)。
type: project
topic: deployment-and-scheduling
aliases: ["AX", "Agent Executor"]
keywords: ["Google", "声明式编排", "Kubernetes", "Task", "Workspace", "Agent Substrate", "任务生命周期"]
role: workload-orchestration
delivery: self-hosted
url: https://github.com/google/ax
anchor: resource-google-ax
order: 5
links:
  - label: 官网
    url: https://agentexecutor.io/
  - label: 代码仓库
    url: https://github.com/google/ax
  - label: 文档
    url: https://github.com/google/ax/blob/main/docs/concepts.md
  - label: 快速开始
    url: https://github.com/google/ax#quick-start
maintainer: Google 与社区
form: 开源自托管编排平台
license: Apache-2.0
status:
  label: 规范演进中（v1alpha1）
  source: https://github.com/google/ax#ax
  checked: 2026-12-03
updatedAt: '2026-12-14'
reviewedAt: '2026-12-03'
capabilities:
  - id: declarative-workload
    scope: Task 与 Workspace 分别描述工作负载及所需环境，当前规范仍在演进。
    source: https://github.com/google/ax/blob/main/docs/concepts.md
  - id: environment-lifecycle
    scope: 任务资源提供状态查看及生命周期管理；实际运行环境由底层 Agent Substrate 承担。
    source: https://github.com/google/ax/blob/main/docs/concepts.md
---

## 背景与目标

AX 是 Google 开源的 Agent 工作负载编排平台。官方将 Agent 描述为会积累状态、调用模型和工具、需要隔离环境的新型工作负载，并希望用声明式资源统一描述它们的任务和运行条件。用户提交任务定义，平台负责准备环境、启动执行和管理生命周期。[项目介绍](https://agentexecutor.io/)

## 核心能力

- **任务管理**：声明执行镜像、命令及计算资源，查看任务状态，暂停、恢复或删除任务。
- **环境准备**：用 Workspace 配置代码仓库、MCP 服务和技能来源，并让多个任务复用同一份环境定义。
- **模型配置**：集中声明模型提供方、参数及凭据引用，供平台组件和任务环境使用。[概念文档](https://github.com/google/ax/blob/main/docs/concepts.md)
- **网络策略**：Gateway 定义任务允许访问的网络范围，供平台集中管理外部连接。[项目概览](https://agentexecutor.io/)
- **运行检查**：通过 CLI 观察状态变化，并在启用调试的任务中进入沙箱检查文件或执行命令。[CLI 用法](https://github.com/google/ax#cli-usage)

## 核心概念与工作方式

Task 是一次隔离执行的基本单元，可以引用 Workspace；Workspace 描述执行前需要准备的数据、工具和技能；Model 描述模型服务及其参数。任务可以独立完成工作，也可以由 Agent 按需组合成更大的任务集合。[概念文档](https://github.com/google/ax/blob/main/docs/concepts.md)

当前架构使用 PostgreSQL 保存 AX 自身资源与分布式锁，而非此前的 Redis 状态与事件分发设计。ax-server 直接与 Agent Substrate 协调任务执行环境，Actor 的运行状态实时从 Substrate 获取，AX 不保留易产生不一致的副本。AX 部署在 Kubernetes 上，任务资源由自身控制面管理。[架构说明](https://github.com/google/ax/blob/main/DESIGN.md)

## 使用场景与接入方式

AX 面向需要在集群中运行、管理多个 Agent 任务的场景，例如为代码处理任务预备仓库和工具环境，再按声明启动隔离执行。开发者可以使用默认 Runner，也可以按官方约定提供自己的 Runner 镜像。[Runner 文档](https://github.com/google/ax/blob/main/docs/runner.md)

当前支持本地启动方式及在已有 Agent Substrate 的 Kubernetes 集群上部署控制面。新 Task 默认处于暂停状态，提交声明后显式恢复才安排执行。当前接口使用 `v1alpha1`，官方说明核心概念和规范仍在完善，稳定版前可能出现重大变更。[快速开始与项目状态](https://github.com/google/ax#quick-start)

### 别把工作目录准备好当成任务已经运行

一个测试任务需要先把三份表格放入 Workspace，再由进程合并。控制台显示工作区就绪，为什么还没有产物？根据 [Task 条件说明](https://github.com/google/ax/blob/main/docs/concepts.md)，`WorkspaceReady` 表示工作区准备工作完成，准备好之后它可以保持为真。`Ready` 还要求任务正在运行。

| 观察点 | 可以判断什么 | 还需取得的证据 |
| --- | --- | --- |
| 声明已创建 | 控制面收到了 Task | 新任务是否已从暂停状态恢复 |
| `WorkspaceReady` 为真 | 工作区准备完成 | 当前任务的 `Ready` 条件 |
| `Ready` 为真 | 任务已运行，工作区可用 | 业务进度、结果文件与版本 |
| 汇总文件可读 | 有文件产出 | 三份输入是否各处理一次 |

验证时在第二份完成后暂停。记录暂停前后两项条件，确认调用方不会只凭工作区就绪就投递下一批。恢复后再核对已处理文件清单和最终行数。对接过程中保留实际使用的接口版本和条件值，便于在项目升级时重测。
