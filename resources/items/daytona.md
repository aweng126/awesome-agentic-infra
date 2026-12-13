---
name: Daytona
summary: 为 Agent 工作流提供可编程虚拟机沙箱的平台，新版支持 Linux、Windows、macOS 和 GPU 环境，以及文件、进程、代码执行、环境快照和生命周期管理。
type: project
topic: sandbox-and-execution
aliases: []
keywords: ["沙盒", "沙箱", "代码执行", "文件系统", "进程管理", "快照", "托管环境"]
role: sandbox-service
delivery: managed
url: https://www.daytona.com/docs
anchor: resource-daytona
order: 2
links:
  - label: 官网
    url: https://www.daytona.com/
  - label: 文档与快速开始
    url: https://www.daytona.com/docs/quickstart
  - label: 新版沙箱文档
    url: https://www.daytona.com/docs/sandboxes
  - label: 快照文档
    url: https://www.daytona.com/docs/snapshots
  - label: 客户端仓库
    url: https://github.com/daytona/clients
  - label: 原公开仓库
    url: https://github.com/daytonaio/daytona
maintainer: Daytona Platforms
form: 托管沙箱平台与公开客户端工具
license: SDK 与 API 客户端 Apache-2.0；CLI AGPL-3.0
status:
  label: 核心开发已转入私有代码库；原公开仓库已归档
  source: https://github.com/daytonaio/daytona
  checked: '2026-12-03'
updatedAt: '2026-12-14'
reviewedAt: '2026-12-03'
capabilities:
  - id: environment-lifecycle
    scope: 平台提供虚拟机沙箱的生命周期管理，不同环境类型与资源选项以实际服务为准。
    source: https://www.daytona.com/docs/sandboxes
  - id: execution-state-preservation
    scope: 快照可保存运行时的内存、进程与磁盘状态用于恢复；不同沙箱类型支持范围不同。
    source: https://www.daytona.com/docs/snapshots
  - id: execution-isolation
    scope: 沙箱运行在硬件虚拟化环境，拥有独立内核、文件系统与网络栈。支持的硬件与系统组合按沙箱类型核对。
    source: https://www.daytona.com/docs/sandboxes
---

## 背景与目标

Daytona 为 AI 生成代码和 Agent 工作流提供可通过程序管理的计算环境。应用可以创建带有文件系统、网络和计算资源的沙箱，让执行环境与调用它的 Agent 服务分别管理。新版 Daytona v2 提供硬件虚拟化隔离的 Linux、Windows、macOS 和 GPU 沙箱；其中 Linux 默认使用 [Firecracker](firecracker.md) microVM。旧版 Daytona v0 的文档仍可查阅，两代产品的接口和环境类型应分别理解。[新版官方概览](https://www.daytona.com/docs) · [旧版文档](https://www.daytona.io/docs/en/)

项目形态需要区分：官方在 2026 年 6 月将核心开发迁移到私有代码库，原公开仓库于 10 月 3 日归档；当前托管平台继续通过 SDK、API 和 CLI 提供访问。公开客户端仓库中的 SDK、API 客户端采用 Apache-2.0，CLI 采用 AGPL-3.0。[原仓库说明](https://github.com/daytonaio/daytona)、[客户端许可](https://github.com/daytona/clients#license)

## 核心能力

- **代码与进程执行**：在沙箱中执行代码、运行命令和管理文件，供编码 Agent、数据处理等流程调用。[平台能力](https://www.daytona.com/docs)
- **环境生命周期**：创建、查询、停止和删除沙箱，并按工作负载选择环境类型与资源。[Sandboxes](https://www.daytona.com/docs/sandboxes)
- **环境复用**：快照可捕获运行环境的内存与磁盘状态，供新沙箱恢复使用；具体支持范围取决于沙箱类型。[Snapshots](https://www.daytona.com/docs/snapshots)

## 核心概念与工作方式

Sandbox 是代码实际运行的环境，调用方通过其标识和客户端对象操作文件、进程及执行接口。应用先选择环境与资源配置，再创建沙箱，把生成的代码送入环境执行，并收集输出和产物。[沙箱管理](https://www.daytona.com/docs/sandboxes)

新版区分 Image 与 Snapshot：镜像定义沙箱启动的文件系统，快照则捕获实际运行环境的状态。选择快照时应核对可保存的状态范围与恢复条件。[新版概览](https://www.daytona.com/docs) · [快照文档](https://www.daytona.com/docs/snapshots)

## 使用场景与接入方式

Daytona 可用于编码助手执行测试、Agent 操作项目文件，以及需要反复创建相同工具环境的任务。新版文档提供 Python、TypeScript 和 Go SDK，以及 REST API 与 CLI 的接入说明；应按所使用的平台版本选择对应文档。[快速开始](https://www.daytona.com/docs/quickstart)

应用负责选择生命周期与保存方式，例如任务完成后删除临时环境，或为后续操作保留需要的环境状态。公开 SDK 的许可与托管平台的服务条款分别适用。[客户端仓库](https://github.com/daytona/clients)

## 将预热成本和恢复成本分开测

假设在同一代码库上验证二十种候选补丁。每次创建环境都要安装依赖、建立索引、启动测试服务。此时先记录各阶段的耗时，找出可以安全复用的最后一个时刻。

[沙箱文档](https://www.daytona.com/docs/sandboxes)列出不同系统与硬件环境的能力差异。[快照文档](https://www.daytona.com/docs/snapshots)说明，完整快照捕获运行中的内存和磁盘状态，恢复会创建新的沙箱。进程可以从保存的时点继续执行。具体类型和源环境需要满足对应条件，不能把某一种 Linux 配置的实验结果直接外推到其他类型。

| 起点 | 应当已经具备 | 每个新任务还应完成 |
| --- | --- | --- |
| 基础镜像 | 语言运行时、固定工具 | 拉取任务代码，准备依赖 |
| 定制镜像 | 可复用的工具链和依赖 | 核对依赖锁文件，启动服务 |
| 预热后的完整快照 | 文件和已加载的进程状态 | 建立独立任务身份，核对外部连接和未完成工作 |

### 一次可复查的实验设计

准备同一提交、相同规格和同一组只读测试。先从镜像启动，记录首次请求、环境可访问、依赖准备完成、测试服务就绪和第一次断言返回的时间。用同样的工作负载在测试服务就绪时保存快照。待捕获完成后，从该快照启动两个新实例，分别运行不同的样例。

对于每次任务，记录“从发起创建到拿到第一条有效结果”的完整用时。再单独报告生成快照耗时、快照存储和失效频率。如果构建快照需要 120 秒，每次从快照启动节省 15 秒，在忽略存储费用且所有快照都能复用的假设下，八次复用才抵消准备时间。这组数字只用于说明算法，未对 Daytona 平台进行计时。

### 哪些结果需要重新验证

1. 快照之后原实例发生的文件变更不属于旧起点。用固定文件摘要核对实际加载的是哪一份。
2. 两个新实例可能继承相同的内存变量。为每次运行重新分配任务号、结果目录和日志标识，核对是否意外共用外部资源。
3. 依赖升级后重新构建起点。对比旧快照和新镜像时先确保工具版本一致，否则无法判断差异来自恢复路径还是依赖变化。
4. 清理本次创建的新实例，再根据[快照删除条件](https://www.daytona.com/docs/snapshots)检查快照是否仍有引用。源实例、恢复出的实例和快照应分别记账。

如果手头只有一个正在等待用户的任务，先确认继续同一实例能否满足要求。并行评估更看重从同一起点复制多份独立环境。需要确保重复提交不会创建多条外部记录时，还要单独设计[任务恢复策略](../../notes/durable-execution.md)。
