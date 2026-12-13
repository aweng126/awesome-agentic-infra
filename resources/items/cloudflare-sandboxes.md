---
name: Cloudflare Sandboxes（Sandbox SDK）
summary: Cloudflare Workers 平台的沙箱执行能力，提供基于 microVM 的 Linux Containers 与 Dynamic Workers；Sandbox SDK 1.0 配合 Durable Objects 管理容器、文件及生命周期。
type: project
topic: sandbox-and-execution
role: sandbox-service
delivery: managed
aliases: ["Cloudflare Sandbox SDK", "Cloudflare Sandbox", "@cloudflare/sandbox"]
keywords: ["沙箱", "代码执行", "Durable Objects", "Containers", "Dynamic Workers", "文件快照"]
url: https://developers.cloudflare.com/sandbox/
anchor: resource-cloudflare-sandboxes
order: 10
links:
  - label: 官方文档
    url: https://developers.cloudflare.com/sandbox/
  - label: Sandbox SDK 仓库
    url: https://github.com/cloudflare/sandbox-sdk
  - label: 环境选型
    url: https://developers.cloudflare.com/sandbox/concepts/
  - label: 快速开始
    url: https://developers.cloudflare.com/sandbox/get-started/
  - label: SDK 1.0 发布说明
    url: https://developers.cloudflare.com/changelog/post/2026-09-30-sandbox-sdk-1-0/
maintainer: Cloudflare 团队与社区
form: 托管沙箱环境与开源 Sandbox SDK
license: Apache-2.0（Sandbox SDK）
status:
  label: Sandbox SDK 1.0 已发布；容器文件快照与 Durable Object 调度策略处于公开 Beta
  source: https://developers.cloudflare.com/changelog/post/2026-09-30-sandbox-sdk-1-0/
  checked: '2026-12-03'
updatedAt: '2026-12-14'
reviewedAt: '2026-12-03'
capabilities:
  - id: environment-lifecycle
    scope: Linux 容器实例与管理它的 Durable Object 生命周期不同；实例停止后需要单独处理保留状态。
    source: https://developers.cloudflare.com/sandbox/concepts/lifetime/
  - id: filesystem-persistence
    scope: 支持文件系统快照（公开 Beta）与独立对象存储；容器快照不保存运行进程或内存。
    source: https://developers.cloudflare.com/sandbox/concepts/lifetime/
  - id: execution-isolation
    scope: Linux 沙箱的容器实例运行于独立 microVM，具有自己的内核和网络。此记录限该执行路径。
    source: https://developers.cloudflare.com/sandbox/
---

## 背景与目标

Cloudflare Sandboxes 将与应用进程隔离的代码执行环境接入 Workers 平台。它既支持使用完整 Linux 环境的任务，也支持在 Workers 运行时执行受控模块的任务。2026 年 9 月 30 日发布的 Sandbox SDK 1.0 将容器控制交给应用自己的 Durable Object，SDK 则补充文件传输、对象存储挂载等能力。[官方文档](https://developers.cloudflare.com/sandbox/) · [SDK 1.0 发布说明](https://developers.cloudflare.com/changelog/post/2026-09-30-sandbox-sdk-1-0/)

## 核心能力

- **Linux 容器沙箱**：基于 microVM 的执行实例具有独立内核，支持运行长时间进程，应用可管理镜像、资源与实例生命周期。[官方概览](https://developers.cloudflare.com/sandbox/)
- **文件与状态管理**：SDK 支持文件流传输、对象存储挂载与目录备份；容器文件快照可用于重新创建环境，但与保存进程内存的虚拟机快照不同。[SDK 仓库](https://github.com/cloudflare/sandbox-sdk) · [沙箱生命周期](https://developers.cloudflare.com/sandbox/concepts/lifetime/)
- **轻量模块执行**：Dynamic Workers 在独立的 Workers 运行环境中执行 JavaScript、Python 或 WebAssembly 模块，与完整 Linux 沙箱的使用边界不同。[环境选型](https://developers.cloudflare.com/sandbox/concepts/)

## 核心概念与工作方式

Worker 承接应用请求；Durable Object 组织某个任务或会话对应的持久状态与容器生命周期；Cloudflare Containers 承载实际 Linux 工作负载。Sandbox SDK 1.0 与容器 API 配合使用，不替代应用对任务、权限和数据流的管理。[SDK 1.0 发布说明](https://developers.cloudflare.com/changelog/post/2026-09-30-sandbox-sdk-1-0/)

与 [Cloudflare Agents](cloudflare-agents.md) 的关系是：Agents SDK 面向 Agent 应用与会话编排，Sandbox SDK 面向执行环境；两者可以配合，但各自具有独立的文档和职责。[官方概览](https://developers.cloudflare.com/sandbox/)

## 使用场景与接入方式

适用于数据分析、开发测试和需要隔离运行代码的 Agent 应用。开发者可在 Workers 项目中选择所需环境，通过平台提供的接口管理执行与数据访问。已有 Sandbox SDK 0.x 项目应先核对迁移说明；托管环境受 Cloudflare 账户及服务计划约束。[快速开始](https://developers.cloudflare.com/sandbox/get-started/) · [官方文档](https://developers.cloudflare.com/sandbox/)

## 同一个名字还能读到同一个目录吗

[Linux 沙箱生命周期](https://developers.cloudflare.com/sandbox/concepts/lifetime/)把 Durable Object 的存储与容器实例的运行期分开。可以先用测试名称启动任务，在对象存储状态里写入会话编号，再在容器目录中写入一份测试文件。让实例停止后仍用原名称接入，分别核对两份数据。相同的对象标识能找到原有的协调状态，实例本地磁盘则需要单独的保留或重建路径。

对照组在停止前显式保存需要的目录，记录备份版本，恢复后比较文件摘要。若开发服务器能够重新访问，再核对它是自动重新启动还是延续原进程。不要把文件恢复时间、服务启动时间和首次页面响应合成一个含义不明的“恢复耗时”。
