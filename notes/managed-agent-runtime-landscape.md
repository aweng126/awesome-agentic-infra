# Managed Agent Runtime 全景：托管边界、会话与应用上线

将 Agent 从本地原型部署为在线服务，除了模型与工具调用逻辑，还要处理会话、执行资源、发布、权限和观测。本篇从托管责任而非厂商名称出发，比较自带代码的运行服务、托管 Harness、Agent 构建与治理平台，帮助读者理解不同接入方式及其边界。

[Agent Runtime 全景](agent-runtime-landscape.md) 提供整个框架、Harness、平台与产品的目录；本文专注部署后的运行责任和选型问题。

## 从框架到托管运行服务

一个 Agent 应用通常存在服务入口、Agent loop、模型与工具、应用状态和执行环境。使用开发框架时，应用团队负责组织业务步骤；使用托管运行平台时，平台可以负责计算和生命周期，也可能进一步接管 Agent loop 或状态存储。

```mermaid
flowchart TB
    accTitle: 托管 Agent 的责任层次
    accDescr: 用户端通过服务入口提交任务，Agent Harness 组织模型和工具，应用状态独立于计算环境。沙箱承载工具工作负载，身份权限、发布及观测贯穿各层。
    User[用户界面 / 业务应用]
    API[服务入口与会话 API]
    Loop[Agent Harness / 工作流]
    Model[模型推理服务]
    Tool[授权工具与业务接口]
    State[任务状态、历史与长期记忆]
    Sandbox[执行环境与文件产物]
    User --> API --> Loop
    Loop --> Model
    Loop --> Tool --> Sandbox
    Loop <--> State
```

需要特别区分三种常见交付方式：

| 方式 | 开发者提供 | 平台通常提供 |
| --- | --- | --- |
| 自带代码的托管 Runtime | Agent 应用代码、镜像、业务工作流 | 部署端点、运行实例、伸缩、版本、身份与可选状态组件 |
| 托管 Harness | Agent 定义、任务、工具及权限配置 | 模型与工具循环、任务及会话 API、上下文组织、可选执行环境 |
| 自托管框架 / 编排平台 | 框架代码、执行逻辑、环境、服务端及运维策略 | 开源组件的接口与能力，实际运行和运维由使用方组织 |

也有面向企业的综合构建治理产品，同时提供多种接入方式。上表为职责分类，不代表每个产品对所有组件都提供同样能力。

## 自带代码的运行平台

| 方案 | 部署对象 / 特点 | 会话及配套能力 |
| --- | --- | --- |
| [Amazon Bedrock AgentCore Runtime](../resources/items/amazon-bedrock-agentcore-runtime.md) | 多框架 Agent 与工具；microVM 或 Instances 计算类型 | 会话关联、文件持久化配置、Identity 与配套 Memory；[官方文档](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/agents-tools-runtime.html) |
| [Google Cloud Agent Runtime](../resources/items/google-cloud-agent-runtime.md) | 自带 Agent 框架或应用容器，原名 Agent Engine | Sessions、Memory Bank、Feedback Service 与观测；[平台文档](https://docs.cloud.google.com/gemini/platform/scale) |
| [Microsoft Foundry Hosted Agents](../resources/items/microsoft-foundry-hosted-agents.md) | 自带代码和容器镜像；Foundry 提供服务端点 | 会话文件、Conversation、独立 State Store 与 Agent 身份；[产品文档](https://learn.microsoft.com/en-us/azure/foundry/agents/concepts/hosted-agents) |
| [阿里云 AgentRun](../resources/items/alibaba-cloud-agentrun.md) | 函数计算基础上的 Serverless 应用托管，可组合运行、沙箱及模型代理组件 | 会话亲和、伸缩、版本管理及观测；长期业务状态需另行设计 |
| [火山引擎 AgentKit Runtime](../resources/items/volcengine-agentkit-runtime.md) | 代码与容器镜像部署，集成 VeADK 等框架 | 会话、记忆、工具网关、身份和观测组件按应用配置 |
| [腾讯云 Agent Runtime](../resources/items/tencent-cloud-agent-runtime.md) | 通过 Deployment 连接稳定服务地址和可调度沙箱实例 | 会话亲和和空闲停止或暂停；Deployment 仍为 Beta，官方建议测试与 PoC |
| [Cloudflare Agents](../resources/items/cloudflare-agents.md) | Worker 与 Durable Objects 上运行 Agent 应用 | 实例持久身份、SQLite、事件和定时调度；可组合应用 Harness 与执行环境 |

这些平台同时管理应用的调用入口和运行资源。一次发布成功，只说明新的应用可以接收请求。若它依赖独立的代码执行服务，还要单独验证工具调用、旧环境重连和管理脚本。以[阿里云沙箱接入变更](../resources/items/alibaba-cloud-agentrun.md#旧沙箱接入该查哪份迁移指南)为例，应用版本不变时，执行端也可能需要迁移。

## 托管 Harness 与综合构建平台

| 方案 | Agent loop 由谁提供 | 执行环境与服务边界 |
| --- | --- | --- |
| [OpenAI Agents API](../resources/items/openai-agents-api.md) | OpenAI 托管 Codex Harness；应用提供工具和任务定义 | 可选择托管、自有或无沙箱模式；自有沙箱并不意味着 Harness 服务自托管；[架构说明](https://developers.openai.com/api/docs/guides/agents-api/architecture) |
| [Amazon Bedrock Managed Agents for OpenAI](../resources/items/amazon-bedrock-managed-agents-openai.md)（预览） | AWS 在 Bedrock 上托管 Codex Harness 与会话 | 命令运行在客户账户中的 AgentCore Runtime 或自有机器上。只使用网关工具时可省去命令环境。[服务边界](https://docs.aws.amazon.com/bedrock/latest/userguide/bedrock-managed-agents-openai.html) |
| [Claude Managed Agents](../resources/items/claude-managed-agents.md) | Anthropic 提供 Agent 执行系统 | 托管或自有沙箱；另有需要申请的完整服务自托管模式，包含 API、循环和状态；[部署边界](https://platform.claude.com/docs/en/managed-agents/self-hosted) |
| [阿里云 AgentCore](../resources/items/alibaba-cloud-agentcore.md) | 可配置托管 Harness，也支持高代码与已有 Agent 纳管 | Workspace 管理资源、模型、技能、工具、团队与身份；不同接入方式的职责需分别确认 |
| [LangSmith Managed Agents](https://www.langchain.com/blog/langsmith-managed-agents) | 组合 Deep Agents Harness 与 LangSmith Agent Server | 官方提供 LangSmith Cloud、BYOC 与自托管方案，内置持久线程、触发器及记忆；需按部署方式核对职责与数据位置 |

Claude Managed Agents 的 Bedrock 预览进一步提供 AWS 托管循环与客户控制的工具执行环境。使用 AgentCore Runtime 时，工具容器在接入方账户内启动，会话历史由 AWS 托管服务保存。评估数据边界时，可分别记录这两处的权限、留存和删除责任。[Bedrock 预览架构](https://aws.amazon.com/blogs/machine-learning/introducing-claude-managed-agents-for-amazon-bedrock-preview/)

**自有执行环境不等于自托管 Agent 服务。** 例如，模型与工具循环和会话存储可以仍在托管服务端，只有文件处理或命令执行发生在使用方控制的沙箱。要确认实际数据边界，需要分别审查 Agent loop、模型请求、工具调用、记忆存储、事件与日志、文件产物的处理位置。

若希望自己控制执行系统，可阅读 [Claude Agent SDK](../resources/items/claude-agent-sdk.md)、[Codex](../resources/items/codex.md)、[LangGraph](../resources/items/langgraph.md) 等；若要自建工作负载控制面，可阅读 [Google AX](../resources/items/google-ax.md)、[Agent Sandbox](../resources/items/agent-sandbox.md) 和 [Ray Serve](../resources/items/ray-serve.md)。这些是不同层次的组件，不应当作与托管 Harness 一一对应的整套服务。

### 同样使用 Codex，谁负责保管文件

准备一份修订过的发票。昨天的助手能解释旧金额，今天的助手能否拿到新附件？这取决于文件交给了谁。

- 走 [OpenAI Agents API](../resources/items/openai-agents-api.md) 时，执行循环由 OpenAI 托管。若接入自有环境，检查应用重连时把会话接到了哪个工作区。[接口架构](https://developers.openai.com/api/docs/guides/agents-api/architecture)
- 走 [AWS 的 BMA 预览](https://aws.amazon.com/blogs/machine-learning/introducing-amazon-bedrock-managed-agents-for-openai-preview/) 时，Bedrock 保存会话。选了 [AgentCore Runtime](../resources/items/amazon-bedrock-agentcore-runtime.md) 后，再查运行镜像、挂载位置和产物存储。只通过网关查采购单时，可以完全省掉本地命令。

先中断事件流，确认能读到上一轮调用记录，再让工具读回修订后的文件并核对摘要。即便两套服务都能接收相似的消息，部署身份、模型标识和远端工具接法仍有[具体差异](https://docs.aws.amazon.com/bedrock/latest/userguide/bedrock-managed-agents-openai-differences.html)。按[两份同名样表](../resources/items/amazon-bedrock-managed-agents-openai.md#断线后能找回哪一份附件)分别验收。

## 会话、恢复与发布需要分开评估

| 对象 | 主要职责 | 验证问题 |
| --- | --- | --- |
| Agent 定义 / 应用版本 | 记录业务代码、模型、指令和工具配置 | 如何区分草稿、已发布版本和正在执行的旧版本？ |
| 会话标识 | 关联多轮任务请求、历史交互或执行环境 | 是否会话亲和，是否能中断、恢复和读取事件？ |
| 任务检查点 | 保留已完成步骤及未完成工作 | 失败或版本更新后如何继续，已完成副作用如何避免重复？ |
| 文件系统与沙箱 | 保存工作环境、依赖和产物 | 状态何时被释放，新实例是否可访问所需文件？ |
| 长期记忆 | 保存跨任务需要复用的信息 | 谁能读取、如何更新、删除和迁移？ |

托管会话通常只是这些能力的一部分。以 AWS AgentCore Runtime 为例，V2 平台启动快照与应用版本、会话持久化卷分别管理；Foundry Hosted Agents 的 State Store 需要应用或框架显式保存状态，而不是自动代替 Conversation。详见 [AWS 平台版本](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/runtime-how-it-works.html) 和 [Foundry 状态存储](https://learn.microsoft.com/en-us/azure/foundry/agents/concepts/agent-state-store)。

LangChain 在 [Building Persistent Agents](https://www.langchain.com/blog/building-persistent-agents) 中将跨多次运行的目标、事件唤醒、反馈改进与跨端协作归纳为持续型 Agent 的特征。针对这类系统，验收需覆盖等待期间的状态、恢复后的责任归属、人工交接和权限约束，并明确目标达成的可测量条件。该分类来自厂商的工程观点，可作为评估维度。

正式可用、成为默认值、当前流量真正用到新版，可能发生在三个不同的时间。用 [AgentCore 的两份公告和端点示例](../resources/items/amazon-bedrock-agentcore-runtime.md#什么时候开始默认使用新版平台)核对这三件事，再把区域、应用版本与执行平台版本分开记录。

定时运行还要确认它能读取哪一份记忆。在 [LangSmith Managed Agents 的示例](https://www.langchain.com/blog/patterns-for-building-persistent-agents)中，启用的用户记忆默认用于 Slack 一对一私信。定时任务没有当下的 Slack 事件，示例根据会话地址选择相应用户的记忆层。先用测试身份核对私信、群聊和定时运行各自能读到的笔记，再试一次[整理中途收到更正](memory-context-landscape.md#整理记忆时用户又改了地址)。

## 一次带在途任务的发布演练

以下是可在团队测试环境执行的检查设计，未在各云平台做横向实测。先限定测试资源的使用时长和容量，结束后核对常驻实例与残留数据。

- 部署准备阶段核对 [Workspace 内的模型和工具引用](../resources/items/alibaba-cloud-agentcore.md#同名助手迁移到另一个-workspace)。
- 发布时使用[版本回显和分段计时](../resources/items/volcengine-agentkit-runtime.md#发布新版本后第一笔请求为什么更慢)，区分首个请求的延迟与业务耗时。
- 换实例时对照 [Foundry 的三类进度记录](../resources/items/microsoft-foundry-hosted-agents.md#同一份进度要写到哪里)，检查文件、状态和批准记录。

一个资料助手已经在线运行。旧版按“机构、文档号”存储引用，新版增加了必填的资料版本。发布时有三个任务，甲已经生成引用等待用户确认，乙正在调用工具，丙刚刚提交。升级后最值得留意的是甲和乙，因为它们携带着旧约定。

| 任务 | 发布前留下的事实 | 新版必须回答的问题 |
| --- | --- | --- |
| 甲 | 等待中的引用缺少版本 | 能否从原始记录还原，是否要重新确认 |
| 乙 | 外部工具已收到请求 | 旧执行器退出后，谁负责接收或核对结果 |
| 丙 | 只有新请求标识 | 新路径是否按预期启动并记录版本 |

先用 [ADK 会话脚本](../resources/items/google-adk.md#不调用模型检查一个会话的作用范围)确认同一标识在不同存储实例里的结果，再按[新旧修订版矩阵](../resources/items/google-cloud-agent-runtime.md#灰度发布为什么要保留一条旧会话)验证状态兼容。涉及工作区时，另测[周报暂停后的四项标记](../resources/items/amazon-bedrock-agentcore-runtime.md#暂停一份尚未完成的周报)。

### 三种接管办法

1. **让旧任务自然结束**。新请求进新版，旧执行器暂时保留。需要能区分任务所属版本，并给等待过久的任务安排移交方式。成本取决于两版共存的时间。
2. **显式迁移状态**。根据旧记录补全新字段，保留迁移前后的版本和校验结果。对无法推断的资料版本，停在待复核状态。把“今天的最新版”填进去会改变原任务依据。
3. **从稳定输入重新计算**。适合可重复、成本可控且此前外部操作有明确记录的步骤。重新计算前查清是否已经发送过结果，避免仅因运行版本变化再次交付。

这些做法是应用设计选项，具体平台是否提供版本路由、并行部署或迁移接口，需要分别核对。向平台提供方询问“能否回滚”时，带上这三项任务。应用镜像回到旧版后，旧程序能否读取新版状态、能否处理已发出的请求，是另外两个问题。

### 把运维责任写到交接单上

对每个候选平台记录六个位置。谁接收入口流量，谁执行模型循环，谁运行自定义工具，谁保存文件，谁负责把卡住的任务重新分配，谁能查到实际业务结果。给每个位置指定一个可以读取的证据和一个异常时有权处理的角色。

最后关闭测试客户端、替换执行实例、发布新版本，分别记录会话、文件、进程、审批和交付回执是否仍可定位。可结合[长任务恢复](durable-execution.md)中的工单示例与[部署调度的容量估算](../resources/deployment-and-scheduling.md)一起验收。

若切换版本时还有一批等待中的任务，先记录旧版停止接单和新版开始处理的时刻，再用[积压案例](deployment-capacity.md#同样花十分钟为什么处理办法不同)估算追平时间。分批就绪时按每段实际可用的容量计算。

## 上线选型与验收问题

不按厂商品牌或功能数量排名，而按工作负载和责任边界筛选。

- **现有框架代码需要上线**：先确认运行接口、支持的框架与语言、容器要求和自定义依赖限制，选择自带代码的运行服务或自建部署。
- **侧重对话交互及任务委派**：比较托管 Harness 的会话事件、上下文处理、工具和人工审批接口，以及数据处理与迁移边界。
- **已有集群与企业基础设施**：关注执行环境位置、身份体系、网络与数据访问、资源隔离及运维责任；自托管控制面与运行服务均可评估。
- **管理多个团队或 Agent**：除部署能力外，独立评估权限、资源归属、预算、追踪与审批，不把组织治理等同于任务运行时。

在测试环境用真实代表性业务任务验证运行与发布过程，重点记录会话延续、服务重启、版本变更、长任务中断、产物完整性和授权边界。比较耗时、资源和成本时使用相同测试条件，同时核对各服务的功能状态、可用地域、账户或版本限制。

## 继续阅读

- [部署与调度资源](../resources/deployment-and-scheduling.md)：其他运行平台、工作负载编排和弹性伸缩组件。
- [Agent Runtime 全景](agent-runtime-landscape.md)：开发框架、Harness、平台与产品目录。
- [Sandbox & Execution 全景](sandbox-execution-landscape.md)：执行环境、隔离及快照状态。
- [Memory & Context 全景](memory-context-landscape.md)：会话、长期记忆与任务状态边界。

[返回资源导览](README.md) · [返回首页](../README.md)
