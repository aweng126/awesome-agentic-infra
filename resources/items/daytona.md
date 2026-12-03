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
reviewedAt: '2026-12-03'
capabilities:
  - id: environment-lifecycle
    scope: 平台提供虚拟机沙箱的生命周期管理，不同环境类型与资源选项以实际服务为准。
    source: https://www.daytona.com/docs/sandboxes
  - id: execution-state-preservation
    scope: 快照可保存运行时的内存、进程与磁盘状态用于恢复；不同沙箱类型支持范围不同。
    source: https://www.daytona.com/docs/snapshots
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
