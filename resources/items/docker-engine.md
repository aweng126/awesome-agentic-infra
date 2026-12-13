---
name: Docker Engine
summary: 通用容器引擎，通过镜像、容器、网络和卷组织执行环境，可作为 Agent 代码与工具执行的基础组件；普通 Linux 容器共享其宿主内核，权限和挂载由环境配置控制。
type: project
topic: sandbox-and-execution
aliases: ["Docker", "Docker 容器引擎", "dockerd"]
keywords: ["容器", "容器沙箱", "沙盒", "代码执行", "镜像", "卷", "环境管理", "cgroups"]
role: isolation-runtime
delivery: self-hosted
url: https://docs.docker.com/engine/
anchor: resource-docker-engine
order: 8
links:
  - label: 官方文档
    url: https://docs.docker.com/engine/
  - label: 安装指南
    url: https://docs.docker.com/engine/install/
  - label: API 与 SDK
    url: https://docs.docker.com/reference/api/engine/
  - label: 容器基础
    url: https://docs.docker.com/get-started/docker-concepts/the-basics/what-is-a-container/
  - label: 安全机制
    url: https://docs.docker.com/engine/security/
  - label: Engine 许可证
    url: https://github.com/moby/moby/blob/master/LICENSE
maintainer: Docker 与开源社区
form: 开源容器引擎与执行环境管理组件
license: Apache-2.0（Docker Engine）；Docker Desktop 使用独立产品条款
updatedAt: '2026-12-14'
reviewedAt: '2026-12-03'
capabilities:
  - id: execution-isolation
    scope: Linux 容器使用命名空间隔离进程等资源视图，但共享宿主内核；不等同于硬件虚拟化隔离。
    source: https://docs.docker.com/engine/security/
  - id: resource-limits
    scope: 使用 Linux 控制组计量并限制工作负载资源消耗；资源配额本身不代替访问控制。
    source: https://docs.docker.com/engine/security/
  - id: filesystem-persistence
    scope: 挂载 Docker 卷后，在容器移除时保留卷内的数据，后续容器需显式挂载同一个卷。
    source: https://docs.docker.com/engine/storage/volumes/
---

## 背景与目标

Docker Engine 是用于构建和运行容器化应用的开源引擎，管理镜像、容器、网络与卷。本仓库关注它作为 Agent 执行基础组件的用途：将代码依赖和工具环境封装为镜像，再由上层程序创建、运行和清理容器。[官方概览](https://docs.docker.com/engine/)

## 核心能力

- **环境管理**：以镜像组织应用与依赖，管理容器生命周期，并通过网络和卷连接服务与数据。[Engine 概览](https://docs.docker.com/engine/)
- **程序化控制**：提供 Engine API、命令行以及 Go、Python SDK，可将容器操作接入 Agent 的工具执行流程。[API 与 SDK](https://docs.docker.com/reference/api/engine/)
- **资源与权限配置**：利用命名空间划分进程和网络视图，通过 cgroups 计量与限制资源，并配置容器的 Linux capabilities。[安全机制](https://docs.docker.com/engine/security/)

## 核心概念与工作方式

`dockerd` 接收客户端或 API 请求，创建和管理容器对象。普通 Linux 容器是共享宿主内核的隔离进程；若 Engine 运行在虚拟机内，共享的是该虚拟机的内核。容器的访问范围还受权限、挂载和守护进程配置影响。[容器与虚拟机](https://docs.docker.com/get-started/docker-concepts/the-basics/what-is-a-container/) · [安全机制](https://docs.docker.com/engine/security/)

容器内进程权限与 Engine 控制权限是两类不同的配置。控制守护进程的程序可以创建容器并指定宿主目录挂载，挂载又决定容器能够访问哪些宿主文件。[守护进程控制接口](https://docs.docker.com/engine/security/#docker-daemon-attack-surface)

Engine 可在 Linux 上单独安装，也可随 Docker Desktop 提供。Desktop 是包含 Engine 的发行产品，使用其独立产品条款；Engine 的 Apache-2.0 许可不能代指 Desktop。[安装方式](https://docs.docker.com/engine/install/) · [Engine 许可](https://docs.docker.com/engine/#licensing) · [Desktop 许可](https://docs.docker.com/subscription-billing/desktop-license/)

## 使用场景与接入方式

可用于自建 Agent 的代码运行、工具进程和测试环境，由上层程序组织任务与环境回收。接入从受支持的 Linux 安装方式开始，再通过 CLI、API 或 SDK 管理环境。[安装指南](https://docs.docker.com/engine/install/) · [API 文档](https://docs.docker.com/reference/api/engine/)

需要组合其他隔离机制时，官方快速开始提供将 [gVisor](gvisor.md) 的 `runsc` 配置为 Docker 运行时的方式。[gVisor 接入说明](https://gvisor.dev/docs/user_guide/quick_start/docker/) 面向 Agent 的本地与云沙箱产品则见 [Docker Sandboxes](docker-sandboxes.md)。

### 实验：换一个容器，报告还在吗？

报告生成器留下了两份文件，正式结果写到挂载卷，排版草稿写进容器自己的临时目录。现在移除生成器，用另一个容器验收。先预测哪份文件还在，再运行这组命令。

在可运行 Linux 容器的本地 Docker 环境使用 POSIX shell，将下面整段保存为 `volume.sh`，执行 `sh volume.sh`。需要使用 Docker 引擎的权限。首次获取镜像需要联网。脚本使用全新卷，不挂载宿主机的工作目录，两次容器运行均禁用网络。

```sh
set -eu
image=busybox@sha256:a46257e06c82ad85242d0d38077d0a52d9896389ca60a1a59d3463db586e5fa4
volume=$(docker volume create)
trap 'docker volume rm "$volume" >/dev/null' EXIT

docker run --rm --network none \
  --mount "type=volume,src=$volume,dst=/work" "$image" \
  sh -ec 'echo report-v3 >/work/result; echo scratch >/tmp/attempt'

docker run --rm --network none --read-only \
  --mount "type=volume,src=$volume,dst=/work,readonly" "$image" \
  sh -ec 'cat /work/result; test ! -e /tmp/attempt; echo scratch-absent'
```

在 Docker Engine 29.9.1、Linux arm64 和 BusyBox 1.38.0 上，第二个容器依次输出 `report-v3` 和 `scratch-absent`。第二次把同一个卷以只读方式挂入，检验方无法改写报告。`--rm` 移除容器，脚本退出时再移除本次新建的卷。预先获取的镜像仍留在本机。

这里验证了[卷的生命周期](https://docs.docker.com/engine/storage/volumes/)。如果第一步在报告写到一半时退出，下一个容器仍可能读到半份文件。生产任务可以先写临时文件，校验内容后再发布最终版本，交付记录中保留版本与摘要。若还要恢复正在排版的进程，继续看 [gVisor 的检查点实验设计](gvisor.md#程序能运行和程序能恢复要分开测)。
