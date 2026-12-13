---
name: gVisor
summary: 通过用户态应用内核处理工作负载系统调用的隔离运行时，可隔离 Agent 生成的代码及其依赖，通过 OCI 运行时 `runsc` 接入容器工具链。
type: project
topic: sandbox-and-execution
aliases: ["runsc"]
keywords: ["隔离", "应用内核", "OCI", "容器运行时", "Sentry", "Gofer", "系统调用"]
role: isolation-runtime
delivery: self-hosted
url: https://gvisor.dev/docs/
anchor: resource-gvisor
order: 5
links:
  - label: 官网
    url: https://gvisor.dev/
  - label: 代码仓库
    url: https://github.com/gvisor/gvisor
  - label: 文档
    url: https://gvisor.dev/docs/
  - label: Docker 快速开始
    url: https://gvisor.dev/docs/user_guide/quick_start/docker/
  - label: 兼容性说明
    url: https://gvisor.dev/docs/user_guide/compatibility/
  - label: CNCF 项目页
    url: https://www.cncf.io/projects/gvisor/
maintainer: gVisor 项目维护者与社区（CNCF）
form: 开源应用内核与 OCI 容器运行时
license: Apache-2.0
status:
  label: CNCF Sandbox 项目
  source: https://www.cncf.io/projects/gvisor/
  checked: '2026-12-03'
updatedAt: '2026-12-14'
reviewedAt: '2026-12-03'
capabilities:
  - id: execution-isolation
    scope: 用户态应用内核隔离工作负载与宿主系统接口，与微虚拟机及普通共享内核容器机制不同。
    source: https://gvisor.dev/docs/architecture_guide/intro/
  - id: execution-state-preservation
    scope: 支持容器进程检查点与恢复，具体兼容性、数据边界和运行时集成条件以文档为准。
    source: https://gvisor.dev/docs/user_guide/checkpoint_restore/
---

## 背景与目标

gVisor 在应用与宿主操作系统之间提供额外隔离层，面向需要运行不可信代码或多租户容器的环境。它以用户态应用内核实现 Linux 系统接口，并通过 OCI 运行时 `runsc` 接入现有容器工具链。Agent 平台可以用它承载模型生成的代码及其依赖。[项目概览](https://gvisor.dev/docs/)

Google 于 2018 年开源 gVisor；2026 年 9 月 28 日 CNCF 接收该项目为 Sandbox 成熟度级别，项目逐步转向社区维护者治理，代码仓库也已迁到独立的 `gvisor` GitHub 组织。[捐赠公告](https://gvisor.dev/blog/2026/10/02/gvisor-cncf/) · [CNCF 项目页](https://www.cncf.io/projects/gvisor/)

## 核心能力

- **系统接口隔离**：应用的系统调用由 gVisor 内核处理，宿主访问限制在实现这些功能所需的受控操作中。[安全架构](https://gvisor.dev/docs/architecture_guide/intro/)
- **容器工具兼容**：通过 `runsc` 运行 OCI 容器，可以接入 [Docker Engine](docker-engine.md)、containerd 与 Kubernetes。[文档入口](https://gvisor.dev/docs/)
- **环境访问控制**：在容器配置指定的文件系统、网络和资源范围内运行工作负载，结合宿主的命名空间与权限限制形成执行边界。[运行方式](https://gvisor.dev/docs/architecture_guide/intro/)
- **检查点与恢复**：支持保存应用进程状态并在新容器恢复；具体限制及运行时集成方式见官方文档。[Checkpoint/Restore](https://gvisor.dev/docs/user_guide/checkpoint_restore/)

## 核心概念与工作方式

Sentry 是沙箱中的应用内核，负责系统调用、进程、内存与网络等功能；Gofer 为需要访问宿主文件系统的操作提供中介；`runsc` 则负责按照 OCI 配置创建、启动和管理沙箱。应用通常保持原有 Linux 二进制形式，在这组组件提供的环境中运行。[组件概览](https://gvisor.dev/docs/)

gVisor 通过不同的平台机制截获系统调用和缺页事件，再交给 Sentry 处理。是否依赖硬件虚拟化取决于选用的平台。它的兼容范围由已实现的系统接口决定，接入具体语言运行时、依赖库或设备前，可以先查看官方兼容性列表。[平台机制](https://gvisor.dev/docs/architecture_guide/intro/)、[应用兼容性](https://gvisor.dev/docs/user_guide/compatibility/)

## 使用场景与接入方式

在 Agent 系统中，gVisor 适合作为代码执行容器的隔离运行时，配合上层沙箱管理服务使用。任务分配、用户身份、环境留存与工具接口由平台层组织，容器中的程序通过配置好的文件和网络入口访问外部资源。

本地入门可以安装 `runsc`，把它注册为 Docker 运行时，再选择该运行时启动容器。部署到 Kubernetes 时，则需要先配置相应容器运行时，再通过集群侧运行时设置为工作负载启用隔离。[Docker 快速开始](https://gvisor.dev/docs/user_guide/quick_start/docker/)

### 程序能运行和程序能恢复要分开测

以一个批量排版任务为例，进程会加载字体、生成中间页、合并结果。先在选定的版本上做[兼容性验证](https://gvisor.dev/docs/user_guide/compatibility/)。同一镜像、同一份三页输入，在基准环境和 `runsc` 下各执行一次。逐页核对文字与页码，再比较耗时。PDF 元数据可能包含时间，单看整个文件的哈希会把时间变化也计作失败。

1. 第一轮只测试正常完成。若某个字体加载器无法工作，缩小到单页，记录依赖版本、报错以及文件是否可读。
2. 第二轮让程序在完成第二页后停在一个明确的等待点。将页码写入日志，另在内存中保留一个不落盘的随机标识。
3. 按[检查点与恢复说明](https://gvisor.dev/docs/user_guide/checkpoint_restore/)在受支持的配置上保存状态文件，再从同一组文件恢复到新容器。核对内存标识、首个继续处理的页码和最终页数。

单独做一次只重新挂载工作目录的对照。若只能重读前两页、内存标识已经变化，证明的是文件可以复用。外部文件与未完成的远端操作都要各自核对，不能仅凭最终生成了三页就认定进程从中断点继续了。
