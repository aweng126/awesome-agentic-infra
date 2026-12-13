---
name: Firecracker
summary: 基于 Linux KVM 的微虚拟机监控器，提供精简设备模型、独立客户机内核及 Jailer 权限限制，可作为自建 Agent 代码执行平台的隔离底座。
type: project
topic: sandbox-and-execution
aliases: ["Firecracker MicroVM"]
keywords: ["沙盒", "microVM", "虚拟化", "KVM", "隔离", "Jailer", "沙箱底座"]
role: isolation-runtime
delivery: self-hosted
url: https://github.com/firecracker-microvm/firecracker
anchor: resource-firecracker
order: 4
links:
  - label: 官网
    url: https://firecracker-microvm.github.io/
  - label: 代码仓库
    url: https://github.com/firecracker-microvm/firecracker
  - label: 设计文档
    url: https://github.com/firecracker-microvm/firecracker/blob/main/docs/design.md
  - label: 快速开始
    url: https://github.com/firecracker-microvm/firecracker/blob/main/docs/getting-started.md
  - label: 发布记录
    url: https://github.com/firecracker-microvm/firecracker/releases
  - label: 快照与恢复
    url: https://github.com/firecracker-microvm/firecracker/blob/main/docs/snapshotting/snapshot-support.md
maintainer: AWS Firecracker 团队与社区
form: 开源微虚拟机监控器与隔离底座
license: Apache-2.0
updatedAt: '2026-12-14'
reviewedAt: '2026-12-03'
capabilities:
  - id: execution-isolation
    scope: 通过 KVM 微虚拟机提供独立客户机内核和受控执行边界；整套服务的权限、网络与数据治理由集成方负责。
    source: https://github.com/firecracker-microvm/firecracker/blob/main/docs/design.md
  - id: execution-state-preservation
    scope: 提供微虚拟机内存与设备状态快照；磁盘、快照安全及兼容性由集成方管理。
    source: https://github.com/firecracker-microvm/firecracker/blob/main/docs/snapshotting/snapshot-support.md
---

## 背景与目标

Firecracker 起源于 AWS 对多租户函数和容器工作负载的需求，目标是在提供硬件虚拟化隔离的同时，降低单个执行环境的资源开销。它通过精简的虚拟机监控器创建 microVM，可作为自建 Agent 代码执行平台的底层组件。[项目概览](https://github.com/firecracker-microvm/firecracker)

## 核心能力

- **微虚拟机执行**：使用 Linux KVM 运行带有独立客户机内核的轻量虚拟机，并提供必要的虚拟设备。[设计文档](https://github.com/firecracker-microvm/firecracker/blob/main/docs/design.md)
- **程序化配置**：通过 API 指定 vCPU、内存、磁盘、网络接口和启动参数，控制单个 microVM 的运行。[API 与能力](https://github.com/firecracker-microvm/firecracker#features--capabilities)
- **宿主侧权限限制**：配套 Jailer 设置命名空间、资源控制与运行身份，再启动 Firecracker 进程。[Jailer](https://github.com/firecracker-microvm/firecracker/blob/main/docs/jailer.md)
- **状态快照**：支持保存并恢复 microVM 的内存及设备状态；磁盘后备文件需由使用方单独管理，恢复还受宿主和虚拟机版本兼容条件限制。[快照支持](https://github.com/firecracker-microvm/firecracker/blob/main/docs/snapshotting/snapshot-support.md) · [版本兼容性](https://github.com/firecracker-microvm/firecracker/blob/main/docs/snapshotting/versioning.md)

## 核心概念与工作方式

一个 Firecracker 进程负责一个 microVM。客户机内核和根文件系统由使用者提供；宿主上的控制程序调用本地 API，配置所需资源并启动客户机，代码随后在客户机内部执行。虚拟机设备模型保持精简，面向函数与容器类工作负载。[运行设计](https://github.com/firecracker-microvm/firecracker/blob/main/docs/design.md)

Jailer 是启动 Firecracker 的配套工具，负责准备受限的宿主执行环境。围绕 Agent 提供完整沙箱服务时，平台层还需组织镜像、任务分配、环境清理与访问接口；Firecracker 提供的是其中的虚拟化执行单元。[启动与隔离](https://github.com/firecracker-microvm/firecracker/blob/main/docs/jailer.md)

## 使用场景与接入方式

适合需要自行管理隔离环境的平台团队，例如把用户代码、模型生成脚本或函数任务放入独立客户机执行。它在本仓库中属于沙箱与执行环境的基础组件，上层可据此构建面向 Agent 的会话和代码执行 API。

入门需要具备 KVM 的 Linux 主机、对 `/dev/kvm` 的访问权限，以及客户机内核和根文件系统镜像。官方教程演示下载二进制、配置 microVM 和启动客户机；实际部署还需按宿主配置文档设置运行环境。[快速开始](https://github.com/firecracker-microvm/firecracker/blob/main/docs/getting-started.md)、[宿主配置](https://github.com/firecracker-microvm/firecracker/blob/main/docs/prod-host-setup.md)

### 给恢复点做一份清单

假设原任务处理到第 80 行，已经把前 80 行写到数据盘，内存里记着“下一行 81”。运维拿到了同一次导出的内存和设备状态，却挂回昨天只写到第 60 行的磁盘。即使客户机正常恢复，结果也可能直接跳过 20 行。

[Firecracker 快照说明](https://github.com/firecracker-microvm/firecracker/blob/main/docs/snapshotting/snapshot-support.md)把客户机内存、microVM 状态和由使用方管理的磁盘文件分开列出。建议在测试环境为同一个恢复点留一行索引。

| 核对对象 | 样例记录 | 恢复前检查 |
| --- | --- | --- |
| 内存与 microVM 状态 | 同属检查点 C8 | 生成批次、配置及版本兼容性一致 |
| 应用数据盘 | 数据版本 D8，末行 80 | 文件摘要与清单匹配，写入已经完成 |
| 外部进度 | 批次 B8，已交付到第 75 行 | 恢复后先核对 76 至 80 行的交付情况 |

这些编号是本站的测试数据。用一份完整清单做正例，再将记录中的磁盘版本换成 D6，检查编排层能否在启动前拒绝错误组合。验证恢复耗时时还要量到应用完成第一笔有效处理，记录加载调用返回时间和重新开始工作的时间差。
