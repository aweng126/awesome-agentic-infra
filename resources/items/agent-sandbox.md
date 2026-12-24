---
name: Agent Sandbox
summary: 通过 Kubernetes 自定义资源与控制器管理有状态的单实例执行环境，为 Agent 和代码执行工作负载提供稳定身份、持久存储、生命周期管理与预热池。底层隔离由 RuntimeClass 对接的沙箱运行时提供。
type: project
topic: deployment-and-scheduling
aliases: ["Kubernetes Agent Sandbox"]
keywords: ["沙盒", "沙箱", "Kubernetes", "CRD", "预热池", "执行环境", "生命周期"]
role: workload-orchestration
delivery: self-hosted
url: https://github.com/kubernetes-sigs/agent-sandbox
anchor: resource-agent-sandbox
order: 1
links:
  - label: 官网
    url: https://agent-sandbox.sigs.k8s.io/
  - label: 代码仓库
    url: https://github.com/kubernetes-sigs/agent-sandbox
  - label: 文档
    url: https://agent-sandbox.sigs.k8s.io/docs/
  - label: 安装与入门
    url: https://github.com/kubernetes-sigs/agent-sandbox#installation
maintainer: Kubernetes SIG Apps 与 Agent Sandbox 社区
form: 开源 Kubernetes CRD、控制器与客户端 SDK
license: Apache-2.0
updatedAt: '2026-12-24'
reviewedAt: '2026-12-03'
capabilities:
  - id: declarative-workload
    scope: 以 Kubernetes 自定义资源描述有状态单实例环境，控制面与底层隔离运行时职责分开。
    source: https://agent-sandbox.sigs.k8s.io/docs/
  - id: environment-lifecycle
    scope: 控制器负责声明的沙箱环境生命周期管理，具体状态保留能力依赖所选存储及运行时。
    source: https://agent-sandbox.sigs.k8s.io/docs/
  - id: environment-template
    scope: 可复用 SandboxTemplate 定义平台批准的运行环境配置，供受控的资源申请流程使用。
    source: https://agent-sandbox.sigs.k8s.io/docs/
  - id: filesystem-persistence
    scope: 1.0.15 可让模板创建的持久卷声明随沙箱删除或保留，默认删除。保留声明不含进程内存，底层卷另按集群规则回收。
    source: https://github.com/kubernetes-sigs/agent-sandbox/releases/tag/v1.0.15
  - id: execution-state-preservation
    scope: 在符合前提的 GKE gVisor 环境中，通过 PodSnapshotSandboxClient 手动保存、恢复沙箱；仅挂载持久卷无法证明内存已恢复。
    source: https://agent-sandbox.sigs.k8s.io/docs/sandbox/snapshots/
---

## 背景与目标

Agent Sandbox 面向需要稳定身份、持久文件和独立生命周期的单实例工作负载。Agent 执行环境、云开发空间和交互式代码会话往往需要组合 Pod、存储和网络对象；该项目将这些需求封装为 Kubernetes 中的声明式沙箱资源，方便平台统一创建和管理。[项目定位](https://github.com/kubernetes-sigs/agent-sandbox)

## 核心能力

- **有状态环境管理**：为单个沙箱提供稳定身份、可配置的持久存储及创建、暂停、恢复、定期清理等生命周期操作。[文档概览](https://agent-sandbox.sigs.k8s.io/docs/)
- **快照与恢复**：官方的 PodSnapshotSandboxClient 指南使用 GKE gVisor 的 Pod Snapshot 资源保存环境状态，目前该快照封装仅提供 Python SDK；普通持久卷与完整运行环境快照是不同能力。[快照文档](https://agent-sandbox.sigs.k8s.io/docs/sandbox/snapshots/)
- **模板与预热池**：通过可复用模板定义环境，预先准备可分配的沙箱，再根据用户申请分配实例。[扩展资源](https://github.com/kubernetes-sigs/agent-sandbox#extensions)
- **运行时接入**：通过 Pod 的 RuntimeClass 等配置对接 [gVisor](gvisor.md)、Kata Containers 等隔离运行时；底层隔离能力由所选运行时提供。[职责范围](https://github.com/kubernetes-sigs/agent-sandbox#agent-sandbox)

## 核心概念与工作方式

`Sandbox` 描述一个具有稳定身份的有状态执行环境，控制器持续协调它与底层 Pod 等资源。`SandboxTemplate` 保存环境模板，`SandboxWarmPool` 维持预热实例，`SandboxClaim` 表达使用者的申请，使调用方可以领取环境而无需逐项创建底层对象。[资源关系](https://agent-sandbox.sigs.k8s.io/docs/)

平台管理员负责准备集群、存储、网络和隔离运行时，并定义可供使用的模板。应用随后通过 Kubernetes API 或 Python、Go、TypeScript 客户端创建和管理沙箱。项目提供执行环境编排，Agent 的模型决策、任务流程和业务状态仍在相应应用组件中组织。[客户端与安装](https://github.com/kubernetes-sigs/agent-sandbox#installation)

## 使用场景与接入方式

官方示例覆盖代码执行、编码 Agent、浏览器操作、开发环境和强化学习评估沙箱。在本仓库中，它属于部署与调度主题，连接上层 Agent 请求与集群中的执行环境。[场景示例](https://agent-sandbox.sigs.k8s.io/docs/use-cases/)

当前核心 Sandbox API 使用 v1beta1，项目的安装说明要求 Kubernetes 1.25 及以上并启用 CRD CEL 校验，建议 1.29 或以上。接入时先安装核心 CRD 与控制器，再按需要安装模板、申请和预热池扩展。初次使用可从指定镜像的单个 Sandbox 开始，之后再增加持久卷和预热池配置；需要较强执行隔离时，同步为节点与 Pod 配置相应运行时。[安装与入门](https://github.com/kubernetes-sigs/agent-sandbox#installation)

### 预热池能省下哪段时间？

团队在整点集中领取排版环境。模板已经固定，但新任务偶尔要等很久。可以按[扩展资源的分工](https://github.com/kubernetes-sigs/agent-sandbox#extensions)从一次 SandboxClaim 开始记时，先分清“领到环境”和“排好第一页”。

| 时点 | 记录什么 | 用这一段排查什么 |
| --- | --- | --- |
| 提交申请 | 申请标识、模板版本、当时可用数量 | 区分已有余量与突发超量 |
| 环境已可用 | 关联的 Sandbox 标识、就绪时刻 | 等待分配或启动的用时 |
| 第一页可读 | 首次成功读回结果的时刻、输入版本 | 字体加载、文件准备和应用初始化 |

读就绪记录时留意条件值。在 [1.0.13 的状态变化](https://github.com/kubernetes-sigs/agent-sandbox/releases/tag/v1.0.13)中，没有对应 Pod 时 `PodScheduled` 条件仍可存在，值为 `False`，原因为 `PodAbsent`。先核对状态和原因，再计入已调度数量。调度完成后，还要等第一次生成结果才能判断工作区可用。

先单个领取，再让同时申请的数量超过已准备好的环境数。分别统计就绪时间和首个结果时间。如果第二段稳定偏慢，单纯增加预热实例可能无助于排版。还要记录空闲资源占用，按任务释放申请并核对回收结果。

另做恢复试验时，分别保留文件和进程内计数。只领到一份同模板的新环境无法证明任务恢复。要验证内存能否接续，按[官方快照示例](https://agent-sandbox.sigs.k8s.io/docs/sandbox/snapshots/)核对 GKE 与 gVisor 前提，并单独记录恢复后的计数。

### 控制器升级后，原来的快照客户端还能用吗

[1.0.14 发布说明](https://github.com/kubernetes-sigs/agent-sandbox/releases/tag/v1.0.14)要求注意两个不同的字段。控制器管理的 Service 用沙箱 UID 选择 Pod，而 Sandbox 的 `status.selector` 同时列出名称哈希和 UID。自行解析后者时，只读一个键值对会漏掉条件。

在测试集群按下面的顺序检查。凡是使用 GKE 快照且仍在用旧版 Python SDK 的客户端，例如 0.5.x，按官方说明先升级到 1.0.0 或以上。使用 Cilium 身份排除配置时，还需先核对发布说明里的额外前提。

1. **留好基线。** 在旧环境 A 写入文件标记 A1，保留 UID、镜像版本及内存计数。在适用的测试环境用兼容客户端走通一次快照恢复。
2. **升级并刷新。** 按发布说明切换控制器，避免新旧版本同时运行。刷新此前缓存的选择器，对照一次 API 当前值与客户端读取值。路由收敛期间的暂时断连单独计时。
3. **分开验收。** 重连 A 查 A1，再新建 B 写入 B1。最后重复一次与基线相同的快照操作，读回文件和内存计数。若 B 能创建、快照操作却在解析选择器时报错，先核对客户端版本，暂时无法据此判断保存的数据是否完整。

### 沙箱删了，报告文件还在吗

周报写到第 37 行，临时环境准备回收。要把这份文件交给下一班，先确认它写到了挂载的卷上，再查沙箱与持久卷声明（PVC）的关系。保留一个目录名无法证明文件已经写入卷。

[Agent Sandbox 1.0.15](https://github.com/kubernetes-sigs/agent-sandbox/releases/tag/v1.0.15) 为 `Sandbox` 和 `SandboxTemplate` 新增 `spec.persistentVolumeClaimRetentionPolicy.whenDeleted`，适用于控制器根据 `volumeClaimTemplates` 创建的 PVC。下面两组条件只改这一个字段。

| 沙箱回收时 | 控制器如何处理 | 下一班要核对什么 |
| --- | --- | --- |
| `Delete`（默认） | PVC 随沙箱进入回收流程 | 需要交付的报告是否已有独立副本，集群中的声明是否完成回收 |
| `Retain` | PVC 可以在沙箱删除后保留 | 用获准的读取环境挂接原卷，按文件内容和摘要确认仍是第 37 行 |

预热池里未分配的成员仍按 `Delete` 处理。`SandboxClaim` 领取时再采用模板策略。若交接时读不到模板，按发布说明会保留 PVC，并在申请上产生 `PVCsRetainedWithoutTemplate` 告警。排查意外保留的卷时，记得看领取时的事件。

再区分下一层。以后单独删除 PVC，底层卷和实际存储如何处置，取决于 [Kubernetes 卷回收策略](https://kubernetes.io/docs/concepts/storage/persistent-volumes/#reclaiming)。在隔离测试空间用一次性文件验证，记录原声明、卷标识与最终回收结果。生产数据另按备份与留存要求处理。以上是按[控制器变更](https://github.com/kubernetes-sigs/agent-sandbox/pull/2213)设计的检查，未运行集群。
