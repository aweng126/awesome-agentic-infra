# Sandbox & Execution 全景：隔离底座、执行服务与状态管理

Agent 的代码执行、文件处理和网页交互需要可管理的执行环境。本篇从隔离机制、沙箱编排、托管执行和状态恢复四个角度整理代表性方案，帮助读者判断已有工具处在哪一层、需要承担哪些运行与安全责任，再进入对应项目的官方文档。

## 为什么 Agent 需要执行环境

Agent Harness 组织模型推理和工具调用，但模型产生的程序或操作指令应在明确授权的环境中运行。执行环境的职责，是为工作负载提供计算资源、文件系统、网络和生命周期，使应用能够收集执行结果、保留必要产物并释放资源。

不同任务对环境的要求不同。一次数学或数据处理任务可能只需要短时的代码解释环境；编码任务可能需要依赖安装、项目文件和多轮测试；网页测试则需要浏览器会话。不能仅凭产品名称出现“Sandbox”就认为它们都是同一种组件。

## 四个层次如何协作

```mermaid
flowchart TB
    accTitle: Agent 执行环境的分层
    accDescr: Agent 运行时发起授权工具请求，执行服务或编排器选择运行环境，底层容器或微虚拟机提供执行隔离。存储和策略贯穿环境生命周期，业务任务状态仍由 Agent 应用管理。
    Agent[Agent Runtime / Harness]
    Gate[工具服务与授权检查]
    Control[沙箱 API / 编排控制面]
    Env[代码环境 / 浏览器会话]
    Isolation[容器或虚拟机隔离底座]
    Store[文件、卷与环境快照]
    Agent --> Gate --> Control --> Env --> Isolation
    Control --> Store
    Env --> Store
```

| 层次 | 负责什么 | 代表性方案 |
| --- | --- | --- |
| 容器与隔离底座 | 启动工作负载、定义内核与设备边界 | [Docker Engine](../resources/items/docker-engine.md)、[gVisor](../resources/items/gvisor.md)、[Firecracker](../resources/items/firecracker.md) |
| 沙箱编排 | 创建、分配、预热、暂停和回收环境 | [Agent Sandbox](../resources/items/agent-sandbox.md)、[Cube Sandbox](../resources/items/cube-sandbox.md) |
| 执行服务 | 向应用提供可调用的环境与文件、进程操作接口 | [E2B](../resources/items/e2b.md)、[Daytona](../resources/items/daytona.md)、[Cloudflare Sandboxes](../resources/items/cloudflare-sandboxes.md)、[AWS Lambda MicroVMs](../resources/items/aws-lambda-microvms.md) |
| 专用环境 | 围绕编码或浏览器任务提供集成的执行体验 | [Docker Sandboxes](../resources/items/docker-sandboxes.md)、[Browserbase](../resources/items/browserbase.md) |

这些层次并不互斥。沙箱服务往往包含控制面和执行底座；编排器也可以在自建集群中连接不同隔离运行时。Agent Sandbox 是 Kubernetes 工作负载管理组件，底层隔离交给所配的 RuntimeClass，并不是新的虚拟机监控器。

## 隔离技术与交付边界

| 方案 | 执行边界 | 使用方仍要负责 |
| --- | --- | --- |
| [Docker Engine](../resources/items/docker-engine.md) | 容器进程通过操作系统隔离机制组织，普通 Linux 容器共享所在主机的内核 | 容器权限、文件挂载、网络和资源限制；单独评估不可信工作负载的隔离要求 |
| [gVisor](../resources/items/gvisor.md) | 用户态应用内核介入系统调用，提供额外隔离层，通过 OCI 运行时接入容器体系 | 选择适配的工作负载和部署配置，检查兼容性及资源控制 |
| [Firecracker](../resources/items/firecracker.md) | 基于 KVM 提供带独立客户机内核的微虚拟机 | 环境镜像、网络、存储、实例编排与运维；VMM 本身不是完整沙箱平台 |

隔离机制、服务交付和业务授权是三件事。即使使用独立虚拟机，也应限制环境接收的数据和凭证、外部服务访问范围及资源消耗。对于高风险或多租户任务，应根据威胁模型与实际部署验证边界，而不是用隔离类型直接推导安全等级。

AWS 的 [Strands Box 与 AgentCore Runtime 分层部署](https://aws.amazon.com/blogs/machine-learning/deploy-ai-agents-with-layered-policy-governed-isolation-using-strands-box-on-amazon-bedrock-agentcore-runtime/) 是一个组合案例：microVM 约束会话执行环境，Box 在其内部实施更细的访问策略，Gateway 将工具凭据留在执行环境之外，可选的网络控制进一步约束出站路径。各层相互补充，并非由某一个组件单独保障全部访问。该部署不是 Runtime 的普遍默认配置，具体支持的环境和策略应以官方部署要求为准。

## 执行服务与平台对比

下表说明主要定位与已记录的能力，非性能排名；具体区域、功能限制和产品版本以链接中的官方资料为准。交付形态不等同于代码许可。

| 方案 | 主要环境 / 交付 | 状态与使用方式 |
| --- | --- | --- |
| [E2B](../resources/items/e2b.md) | Linux microVM；Cloud 托管、BYOC 与单节点自托管 Embed | 模板、暂停恢复和快照；[Embed](https://e2b.dev/resources/introducing-e2b-embed) 不包含全部云端功能 |
| [Daytona](../resources/items/daytona.md) | 托管虚拟机；v2 支持 Linux、Windows、macOS 和 GPU 环境 | 镜像定义文件环境，快照从已保存状态创建新沙箱；[文档](https://www.daytona.com/docs/snapshots) |
| [Cube Sandbox](../resources/items/cube-sandbox.md) | 开源自部署 MicroVM 服务；提供 E2B 兼容接口 | 支持完整与文件系统快照、克隆和原地回滚；[状态管理](https://cubesandbox.com/guide/snapshot-rollback-clone) |
| [Docker Sandboxes](../resources/items/docker-sandboxes.md) | 编码 Agent 的本地 microVM 或托管云环境 | 本地可保留环境文件、接入工作目录；云端采用独立生命周期；[本地与云端](https://docs.docker.com/ai/sandboxes/cloud/local-vs-cloud/) |
| [Browserbase](../resources/items/browserbase.md) | 托管浏览器会话 | Context 保存浏览器用户数据，适合经授权的跨会话交互；[数据范围](https://docs.browserbase.com/platform/browser/core-features/contexts) |
| [Cloudflare Sandboxes](../resources/items/cloudflare-sandboxes.md) | Workers 托管环境：完整 Linux Containers 与轻量 Dynamic Workers | SDK 与 Durable Objects 配合管理容器生命周期；目录备份不是完整内存快照；[环境说明](https://developers.cloudflare.com/sandbox/) |
| [AWS Lambda MicroVMs](../resources/items/aws-lambda-microvms.md) | 托管 Linux 微虚拟机 | 预初始化镜像、内存与磁盘暂停恢复；[核心概念](https://docs.aws.amazon.com/lambda/latest/dg/microvms-how-it-works.html) |
| [Agent Sandbox](../resources/items/agent-sandbox.md) | Kubernetes 自托管编排控制面 | Sandbox、Template、Claim 和 WarmPool；快照能力依赖底层平台及客户端支持 |

查阅同名产品时先确认运行环境。表中的 Agent Sandbox 运行在 Kubernetes 上。若配置文件里出现的是阿里云 FC Sandbox 接入点，可从[云端沙箱迁移指南对照](../resources/items/alibaba-cloud-agentrun.md#旧沙箱接入该查哪份迁移指南)区分 SDK、管理接口和模板代次。

## 环境状态与任务状态

先问快照拍在什么时候。[早期的启动快照案例](agentic-infra-evolution.md#沙箱与执行环境)把装好依赖的环境分给多次请求。要找回用户刚写到一半的报告，得保存那次请求之后的工作。把同一个“恢复”拆开看。

| 状态形式 | 保存对象 | 需要确认的问题 |
| --- | --- | --- |
| 镜像 / 模板 | 初始文件系统、工具与依赖定义；部分平台包含预热状态 | 每次创建是否独立，初始化成本如何计量？ |
| 持久卷 / 工作目录 | 文件和产物 | 是否独立于实例生命周期，是否存在共享写入？ |
| 暂停 / 恢复 | 某个现有环境的保留状态 | 是否保留进程和内存，多久后删除，外部连接如何恢复？ |
| 快照 / 克隆 | 某个时间点的文件或完整环境状态 | 新建实例还是原地回滚，是否可跨节点或区域？ |
| Agent 任务检查点 | 当前步骤、消息、待执行操作、产物引用 | 如何恢复业务进度，如何避免重复产生外部副作用？ |

例如 E2B 的默认暂停保留文件与内存，[暂停说明](https://docs.e2b.dev/sandbox/persistence)将它与创建快照区分；Daytona v2 的完整快照用于启动新的运行实例；Docker 工作目录持久化则不应被理解为进程快照。应用须独立记录任务进度和外部操作结果，恢复执行环境不等于撤销已经发生的外部操作。

相关研究：[DeltaBox](../resources/items/deltabox.md) 探讨高频状态探索中的文件与进程检查点一致性。它是研究方案，不应据此推断上表中商业平台的实际性能或能力。任务编排和持久执行可另读 [LangGraph](../resources/items/langgraph.md)、[Temporal](../resources/items/temporal.md)。

回到同一份周报。在 [Sakana AI 的案例](https://e2b.dev/customers/sakana-ai)中，用户下一轮想继续改图，先要看[聊天与 API 是否复用环境](../resources/items/e2b.md#同一份报表聊天和-api-为什么接不上)。若用 [Agent Sandbox 1.0.15](https://github.com/kubernetes-sigs/agent-sandbox/releases/tag/v1.0.15) 让另一位同事隔天接手文件，还要查[沙箱回收后卷声明是否保留](../resources/items/agent-sandbox.md#沙箱删了报告文件还在吗)。如果需要接着昨天的第 37 行计算，再核对程序能否从文件或进程状态恢复游标。

### 两个任务共用仓库，哪些东西仍会碰到一起

[单独的工作树](../resources/items/qwen-code.md#子会话读到的是哪一版代码)能让两个助手分别修改文件。若两边的测试还要启动相同端口的本地服务，就要继续检查它们是否共用进程和网络环境。给任务分配独立执行环境后，还要把成果带出来。

| 可以复现的现象 | 检查位置 |
| --- | --- |
| 甲改了文件，乙还读到旧内容 | 两份工作目录的起始提交和未提交改动 |
| 两边测试各自通过，补丁却无法一起应用 | 在第三份干净副本里做[两份补丁的合并检查](../resources/items/e2b.md#两个沙箱都通过了为什么补丁合不起来) |
| 断线后能看到执行记录，却找不到补丁 | 先确认命令实际在哪里运行，再查补丁是否已复制到可交接的位置 |

在 [Bedrock Managed Agents for OpenAI 的预览示例](https://aws.amazon.com/blogs/machine-learning/introducing-amazon-bedrock-managed-agents-for-openai-preview/)中，循环由平台运行，命令可以放到自己的环境。读回会话后仍需到[实际交付位置](../resources/items/amazon-bedrock-managed-agents-openai.md#断线后能找回哪一份附件)核对文件。

## 按需求缩小选择范围

以下是阅读与评估路径，而非对具体产品的推荐排名。

- **短时、独立的代码计算或数据处理**：先评估执行服务的环境、依赖、数据输入输出、释放机制及隔离责任。
- **需要保留项目文件的编码任务**：重点核对模板、文件持久化和本地或远程工作区衔接；是否需要完整内存恢复取决于任务。
- **网页交互与端到端测试**：比较云浏览器与通用沙箱内浏览器的差异；单独评估用户授权、会话保留与访问权限。
- **现有 Kubernetes 集群的多租户平台**：先明确谁负责运行时隔离，再比较环境编排、预热容量、存储及运维责任。
- **希望减少长期空闲环境开销**：比较暂停、终止、快照恢复的实际语义和资源生命周期，避免把“暂停”当作永久保存。

建立验证清单时，应覆盖冷启动与恢复延迟、环境资源限制、失败清理、文件产物完整性、授权和审计。使用自己的代表性任务获得测量值，不直接比较不同供应商、硬件或测试条件下的营销指标。

## 一个可复用的恢复实验

本地装有 Docker 时，可以先[换一个容器读取报告](../resources/items/docker-engine.md#实验换一个容器报告还在吗)。要保留更完整的运行状态，再对照 [Firecracker 的恢复点清单](../resources/items/firecracker.md#给恢复点做一份清单)。浏览器任务则用[显示偏好和向导页码](../resources/items/browserbase.md#用一项显示偏好验证跨会话保留)验证，实现不同，检查的对象也会变。

假设团队准备为代码助手选择远程环境。工程师上午跑完依赖安装，午休前留下一次失败的测试。下午重新接入时，既要读到旧代码，又要确认正在运行的索引服务是否继续。用一个“恢复成功”复选框很难解释真实体验。

| 检验对象 | 上午保存什么 | 下午如何核对 |
| --- | --- | --- |
| 文件 | 基线提交、差异摘要、临时标记 | 在目标目录读取内容并逐项比较 |
| 进程 | 启动时生成的随机值、内存计数 | 从原进程读取值，避免另开进程 |
| 服务 | 启动配置、一次只读请求结果 | 核对重连、首次有效响应及重复请求 |
| 外部操作 | 测试任务号、交付请求标识 | 独立查询目标，确认没有重复交付 |

先在本地运行 [E2B 页面里的状态探针](../resources/items/e2b.md#一个不需要模型的状态探针)，用进程重启建立对照。然后根据业务选择同一环境暂停、从快照创建新实例、从镜像重建三条路径。在相同数据量和依赖版本下，分别记录准备时间、从恢复请求到首个测试结果的时间以及失败后需要重做的步骤。用 [Daytona 的预热成本示例](../resources/items/daytona.md)估算一次准备能复用多少次。

### 断线后要不要再跑一次

午后回来，代码仍停在提交 C4，终端断开。试着根据下面两份**模拟交接记录**决定下一步。[E2B 指南](https://e2b.dev/resources/which-sandbox-can-pause-and-resume-a-coding-agent)指出两种暂停都会让外部连接断开。先查[实际暂停事件](../resources/items/e2b.md#自动暂停后进程为什么不见了)，再查外部系统。

| 记录 | 工作区与进程 | 外部评审记录 | 怎样继续 |
| --- | --- | --- | --- |
| A | 完整暂停，重连后读到了原进程标记 P7 | 已有对应任务的回执 J18 | 取回评审结果，沿用进程，无需重新提交 |
| B | 只保留磁盘，服务重启后标记变为 P8 | 同样能查到 J18 | 重建索引等本地工作，仍沿用 J18 |

两组都缺少本地回执。需要重做的计算不同，已提交的评审却相同。若连外部状态也查不到，先保留任务号并等待核对。沿[周报里的迟到回执](agentic-infra-reference-architecture.md#交接三回执没到该不该重新提交)继续判断。

复现第一行时，让模拟评审系统收下补丁，再故意丢掉返回给调用者的回执。即使前面三项全部通过，交付仍然可能重复。接上[长任务恢复演练](durable-execution.md)，检查哪些步骤可以自动继续、哪些需要人工核对。

如果交付的是文件，换成[三行表格实验](../resources/items/e2b.md#实验行数和总额都对表格还能错在哪里)。让宿主持有原始输入，在沙箱外比对实际记录，再检查接收人和文件版本。

如果文件要交给别人审阅，还可以[把两份同名周报放进下载目录](agentic-infra-reference-architecture.md#交接二哪个文件能发给审核员)，检查审阅、下载和恢复后取到的是哪一版。

## 继续阅读

- [沙箱与执行环境资源](../resources/sandbox-and-execution.md)：项目、论文及官方入口。
- [部署与调度](../resources/deployment-and-scheduling.md)：运行服务、集群编排和弹性容量。
- [安全与治理](../resources/security-and-governance.md)：身份、权限授权与应用检查。
- [Memory & Context 全景](memory-context-landscape.md)：区分执行环境文件、任务进度和长期记忆。
- [Agent Runtime 全景](agent-runtime-landscape.md)：了解执行环境与 Agent 框架、Harness、平台的关系。

[返回资源导览](README.md) · [返回首页](../README.md)
