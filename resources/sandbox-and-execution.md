# Sandbox & Execution

收录 Agent 代码执行、文件操作与浏览器交互所需的沙箱环境与服务、云浏览器，以及容器执行和隔离底座；也关注执行环境的状态检查点、回滚与分支机制。

### 先问代码在哪里运行

一次代码修复会改变目录、下载依赖、启动子进程，还可能留下后台服务。把这些操作直接放到接收用户请求的应用里，清理一次失败就可能影响其他任务。单独管理执行环境，应用便能明确每个任务拿到哪些初始文件、可使用多少资源、结束后哪些产物要带走。

设想修复日期解析器。开发者原本在编辑另一处代码，助手需要切换依赖版本。准备独立工作目录可以分开文件变更，但同一台机器上的两个进程仍可能争用端口、缓存或资源。先列出哪些内容需要分开，再选择执行技术。

### 隔离底座与服务怎么选

| 层次 | 先解决什么问题 | 从哪里读起 |
| --- | --- | --- |
| 通用容器 | 怎样打包依赖、启动进程并挂载工作目录 | [Docker Engine](items/docker-engine.md) |
| 运行时与虚拟化 | 应用如何与宿主内核交互，哪些依赖需要验证兼容性 | [gVisor](items/gvisor.md)、[Firecracker](items/firecracker.md) |
| 沙箱编排 | 怎样批量创建、预热、分配和回收环境 | [Agent Sandbox](items/agent-sandbox.md)、[Cube Sandbox](items/cube-sandbox.md) |
| 程序化服务 | 应用如何在指定环境里执行命令、读写文件、保存状态 | [E2B](items/e2b.md)、[Daytona](items/daytona.md) |
| 专用浏览器 | 怎样管理网页交互会话并核对操作结果 | [Browserbase](items/browserbase.md) |

普通 Linux 容器共享所在系统的内核。[gVisor](https://gvisor.dev/docs/) 提供用户态应用内核，[Firecracker](https://github.com/firecracker-microvm/firecracker) 的 KVM 路径则运行带独立客户机内核的微虚拟机。对照[容器基础](https://docs.docker.com/get-started/docker-concepts/the-basics/what-is-a-container/)时，留意“宿主”可能也是一台虚拟机。选定底座后，环境池、调度、存储和回收仍要有人负责。

已有 Kubernetes 集群的团队可以先检查现有运行时和存储能力，再看编排方案能否提供按任务领取环境的接口。只需要远程浏览器时，先用一段真实网页流程核对登录态、并发和回放记录，比先部署完整的通用沙箱更容易明确需求。

### 并行开发要在哪里汇合

先看[两个任务是否共用工作目录和运行环境](../notes/sandbox-execution-landscape.md#两个任务共用仓库哪些东西仍会碰到一起)，再用[两份补丁](items/e2b.md#两个沙箱都通过了为什么补丁合不起来)试一次交接。即使各自的测试都通过，两个助手仍可能修改同一行，交付时还要带回各自新增的测试。

### 暂停之后要找回什么

假设测试通过后，用户隔天才回来确认。若只需阅读差异，保存补丁、基线提交和测试报告可能已经足够。如果还要接着分析内存里的数据，就要核对暂停模式、保存期限和恢复时的进程行为。想从同一现场尝试两种修法，则应看能否生成独立实例，以及两个实例是否会写入同一个外部目录。

```mermaid
flowchart TD
  accTitle: 根据中断后需要取回的对象选择保存方式
  accDescr: 只看结果时导出版本化文件。要继续进程时先核对内存与磁盘。要试多条路径时从同一快照复制环境。三种做法都要另查任务进度与回执。
  A[任务需要暂停] --> B{下一次需要什么}
  B -->|只看结果| C[导出文件与版本]
  B -->|继续进程| D[核对内存与磁盘保存]
  B -->|尝试多条路径| E[从同一快照创建副本]
  C --> F[独立核对任务进度和外部回执]
  D --> F
  E --> F
```

同一种沙箱也能有不同的会话边界。[Sakana 的两种接入方式](items/e2b.md#同一份报表聊天和-api-为什么接不上)都能从模板启动。只有知道原文件由哪个会话保存，才能判断第二次请求能否接着改图。

### 用一份小任务验收

先用 [Docker 卷实验](items/docker-engine.md#实验换一个容器报告还在吗)确定哪些文件能复用，再看 [gVisor 的进程恢复对照](items/gvisor.md#程序能运行和程序能恢复要分开测)。把这两种结果分别记在验收表里。

1. **启动**。固定镜像、依赖和资源规格，分别记录请求到实例可用、实例可用到第一条测试成功的时间。冷启动和预热命中分开统计。
2. **暂停**。在工作目录写入一份文件，同时让测试程序在内存里维护一个计数器。恢复后分别核对文件摘要、计数器和外部连接。若[自动暂停只保存了磁盘](items/e2b.md#自动暂停后进程为什么不见了)，把实存状态与原配置分别记录。
3. **分支**。从相同起点准备两份工作区，一份改日期逻辑，另一份补测试。核对文件是否串写、结果是否能追溯到各自的基线。
4. **回收**。释放本次测试创建的实例，确认需要保留的报告仍可读取，再检查快照、卷和临时目录是否按预期处理。

替换沙箱服务时再加一组对照。用新接入点创建一个环境，然后凭原来的 ID 找回另一个环境。把“能新建”和“能接回”分别记录，具体案例见[阿里云沙箱迁移](items/alibaba-cloud-agentrun.md#旧沙箱接入该查哪份迁移指南)。

想画清组件关系，先读[沙箱全景](../notes/sandbox-execution-landscape.md)。需要处理服务端已收到补丁、本地却没有交付回执的情况，转到[长任务恢复](../notes/durable-execution.md)。准备选型时，带着上面四次观察去看各个项目的适用范围。

延伸阅读 · [技术演进：从轻量虚拟机到可回退的试算环境](../notes/agentic-infra-evolution.md#沙箱与执行环境)

<!-- resources:start -->

## Projects & Platforms

- <a id="resource-browserbase"></a> [Browserbase](https://docs.browserbase.com/welcome/introduction) — 承载 Agent 网页交互任务的云浏览器平台，可通过 API 创建、控制和观察浏览器会话，并接入 Playwright、Puppeteer 和 Selenium。 [项目介绍](items/browserbase.md)
- <a id="resource-daytona"></a> [Daytona](https://www.daytona.com/docs) — 为 Agent 工作流提供可编程虚拟机沙箱的平台，新版支持 Linux、Windows、macOS 和 GPU 环境，以及文件、进程、代码执行、环境快照和生命周期管理。 [项目介绍](items/daytona.md)
- <a id="resource-e2b"></a> [E2B](https://docs.e2b.dev/) — 面向 Agent 的沙箱平台，通过 SDK 和环境模板管理 Linux microVM，支持暂停恢复和状态快照；提供 E2B Cloud 托管服务及开源单节点自托管 E2B Embed。 [项目介绍](items/e2b.md)
- <a id="resource-firecracker"></a> [Firecracker](https://github.com/firecracker-microvm/firecracker) — 基于 Linux KVM 的微虚拟机监控器，提供精简设备模型、独立客户机内核及 Jailer 权限限制，可作为自建 Agent 代码执行平台的隔离底座。 [项目介绍](items/firecracker.md)
- <a id="resource-gvisor"></a> [gVisor](https://gvisor.dev/docs/) — 通过用户态应用内核处理工作负载系统调用的隔离运行时，可隔离 Agent 生成的代码及其依赖，通过 OCI 运行时 `runsc` 接入容器工具链。 [项目介绍](items/gvisor.md)
- <a id="resource-cube-sandbox"></a> [Cube Sandbox](https://github.com/TencentCloud/CubeSandbox) — 腾讯云开源的 Agent 沙箱服务，基于 RustVMM 与 KVM 提供 MicroVM 执行环境，支持自部署、E2B 兼容接口，以及环境模板、暂停恢复、快照克隆与回滚。 [项目介绍](items/cube-sandbox.md)
- <a id="resource-docker-engine"></a> [Docker Engine](https://docs.docker.com/engine/) — 通用容器引擎，通过镜像、容器、网络和卷组织执行环境，可作为 Agent 代码与工具执行的基础组件；普通 Linux 容器共享其宿主内核，权限和挂载由环境配置控制。 [项目介绍](items/docker-engine.md)
- <a id="resource-docker-sandboxes"></a> [Docker Sandboxes](https://docs.docker.com/ai/sandboxes/) — 面向 AI 编码 Agent 的沙箱产品，通过 sbx CLI 管理本地或 Docker 托管云端环境；本地采用 microVM 与独立 Docker daemon，支持工作目录接入、网络策略和环境留存，云端另提供 API 与 SDK。 [项目介绍](items/docker-sandboxes.md)
- <a id="resource-cloudflare-sandboxes"></a> [Cloudflare Sandboxes（Sandbox SDK）](https://developers.cloudflare.com/sandbox/) — Cloudflare Workers 平台的沙箱执行能力，提供基于 microVM 的 Linux Containers 与 Dynamic Workers；Sandbox SDK 1.0 配合 Durable Objects 管理容器、文件及生命周期。 [项目介绍](items/cloudflare-sandboxes.md)
- <a id="resource-aws-lambda-microvms"></a> [AWS Lambda MicroVMs](https://docs.aws.amazon.com/lambda/latest/dg/lambda-microvms-guide.html) — AWS Lambda 提供的无服务器沙箱计算服务，基于 Firecracker 提供独立微虚拟机，支持从预初始化镜像启动、暂停恢复、独立任务端点及生命周期管理。 [项目介绍](items/aws-lambda-microvms.md)

## Papers

- <a id="resource-deltabox"></a> [DeltaBox: Millisecond-Scale Sandbox Checkpoint and Rollback for Stateful AI Agents](https://arxiv.org/abs/2605.22781)（2026，ACM SIGOPS ATC（最佳论文奖））— 面向 Agent 树搜索与强化学习采样中的高频状态探索，通过 DeltaFS 管理文件状态、DeltaCR 从冻结的进程模板快速恢复，并由协调器保证文件系统与内存检查点的一致性。获得 [ATC 2026 最佳论文奖](https://atc.sigops.org/2026/accepted.html)。 [论文导读](items/deltabox.md)

<!-- resources:end -->

## 方案总览

- [Sandbox & Execution 全景：隔离底座、执行服务与状态管理](../notes/sandbox-execution-landscape.md) — 分层理解容器、微虚拟机、沙箱编排、托管服务、浏览器与状态恢复。

[返回首页](../README.md)
