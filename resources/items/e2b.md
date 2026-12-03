---
name: E2B
summary: 面向 Agent 的沙箱平台，通过 SDK 和环境模板管理 Linux microVM，支持暂停恢复和状态快照；提供 E2B Cloud 托管服务及开源单节点自托管 E2B Embed。
type: project
topic: sandbox-and-execution
aliases: []
keywords: ["沙盒", "沙箱", "代码执行", "环境模板", "Linux", "暂停恢复", "内存持久化"]
role: sandbox-service
delivery: hybrid
url: https://docs.e2b.dev/
anchor: resource-e2b
order: 3
links:
  - label: 官网
    url: https://e2b.dev/
  - label: 代码仓库
    url: https://github.com/e2b-dev/E2B
  - label: 文档
    url: https://docs.e2b.dev/
  - label: 模板快速开始
    url: https://docs.e2b.dev/template/quickstart
  - label: 更新记录
    url: https://docs.e2b.dev/changelog
  - label: 开源运行时
    url: https://github.com/e2b-dev/runtime
  - label: E2B Embed 发布说明
    url: https://e2b.dev/resources/introducing-e2b-embed
maintainer: E2B 团队与社区
form: 托管沙箱服务、开源 SDK 与单节点自托管运行时
license: Apache-2.0（SDK 与开源 Runtime）
status:
  label: E2B Cloud 与 E2B Embed 均已提供
  source: https://e2b.dev/resources/introducing-e2b-embed
  checked: '2026-12-03'
reviewedAt: '2026-12-03'
capabilities:
  - id: environment-lifecycle
    scope: 提供 Linux 沙箱的创建、暂停、恢复和终止管理，运行与保留期限取决于平台配置。
    source: https://docs.e2b.dev/sandbox
  - id: environment-template
    scope: 模板描述基础镜像与应用依赖，为新环境提供一致的初始状态。
    source: https://docs.e2b.dev/template/quickstart
  - id: execution-state-preservation
    scope: 根据所选暂停模式保存环境状态，完整模式可保留内存和文件系统；外部操作状态须另行核对。
    source: https://docs.e2b.dev/sandbox/persistence
---

## 背景与目标

E2B 为 Agent 提供可通过程序创建和管理的沙箱，用于运行生成的代码、处理数据和调用工具。应用通过 SDK 操作独立的 Linux 执行环境，把代码运行、文件处理和环境生命周期接入自己的 Agent 流程。2026 年 9 月 30 日，E2B 发布 Embed，将开源 Runtime 与管理界面部署到接入方控制的单台机器。[官方介绍](https://docs.e2b.dev/) · [Embed 发布说明](https://e2b.dev/resources/introducing-e2b-embed)

## 核心能力

- **命令与文件操作**：在沙箱内执行命令、读写文件，并把运行结果传回应用。[文件读写](https://docs.e2b.dev/filesystem/read-write)
- **环境模板**：预先定义基础镜像、依赖、环境变量、文件和启动命令，让新沙箱具有需要的工具环境。[模板说明](https://docs.e2b.dev/template/quickstart)
- **暂停与恢复**：默认暂停保留文件系统和内存，也可选择只保存文件系统；支持设置暂停状态保留期限。[持久化说明](https://docs.e2b.dev/sandbox/persistence)
- **状态快照**：保存运行中的沙箱状态，供后续创建新实例使用；快照与暂停现有实例是不同操作。[快照说明](https://docs.e2b.dev/sandbox/snapshots)
- **生命周期管理**：创建、连接、暂停或终止沙箱，并配置超时后的处理方式。[生命周期文档](https://docs.e2b.dev/sandbox)

## 核心概念与工作方式

Sandbox 是具体执行任务的 Linux 虚拟机；Template 是创建沙箱时采用的环境定义。应用可以从现有模板启动沙箱，也可以通过 CLI 或 SDK 构建包含专用依赖的模板，再按需创建实例。[模板快速开始](https://docs.e2b.dev/template/quickstart)

运行中，应用保存沙箱标识，就可以在后续请求中重新连接环境。任务暂时等待时可以暂停沙箱，继续工作时再恢复；完成后则主动终止并释放资源。暂停保留执行状态，终止意味着结束该沙箱的生命周期。[状态与恢复](https://docs.e2b.dev/sandbox/persistence)

## 使用场景与接入方式

E2B 的常见用途包括代码执行助手、数据分析 Agent，以及需要安装工具、操作项目文件的自动化流程。官方仓库提供 Python 和 JavaScript／TypeScript SDK，也收录与多种模型配合的示例。[官方仓库](https://github.com/e2b-dev/E2B)

使用托管服务时，先取得 API Key，在应用中安装 SDK，再创建沙箱并执行命令或代码。需要专用环境时可以补充自定义模板；需要跨请求继续工作时，可以结合沙箱标识和暂停、恢复接口管理执行环境。[接入示例](https://docs.e2b.dev/)

E2B Embed 面向使用方自行运维的单节点环境，提供 Firecracker microVM、模板及管理界面；其功能范围与托管服务不同，不包含官方发布说明列出的部分密钥、卷和身份管理功能。另有由 E2B 运维、部署在客户云账户内的 BYOC 方式。具体功能与部署责任应分别核对。[Embed 官方说明](https://e2b.dev/resources/introducing-e2b-embed) · [部署方式](https://e2b.dev/)
