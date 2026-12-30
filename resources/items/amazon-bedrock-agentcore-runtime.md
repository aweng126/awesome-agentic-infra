---
name: Amazon Bedrock AgentCore Runtime
summary: AWS 的 Agent 与工具托管环境，支持多种框架、长时间运行的会话、microVM 和实例计算类型，提供按需资源供给与文件系统持久化。其中 microVM 的托管会话存储处于 Preview 阶段。
type: project
topic: deployment-and-scheduling
aliases: ["AWS AgentCore Runtime", "Bedrock AgentCore Runtime"]
keywords: ["AWS", "托管运行时", "microVM", "会话隔离", "文件持久化", "MCP", "A2A"]
role: hosted-runtime
delivery: managed
url: https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/agents-tools-runtime.html
anchor: resource-amazon-bedrock-agentcore-runtime
order: 4
links:
  - label: 官网
    url: https://aws.amazon.com/bedrock/agentcore/
  - label: 文档
    url: https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/agents-tools-runtime.html
  - label: 快速开始
    url: https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/runtime-getting-started.html
  - label: 发布记录
    url: https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/release-notes.html
maintainer: Amazon Web Services
form: 托管云服务
status:
  label: Runtime 正式可用（GA）
  source: https://aws.amazon.com/about-aws/whats-new/2025/10/amazon-bedrock-agentcore-available/
  checked: 2026-12-03
updatedAt: '2026-12-30'
reviewedAt: '2026-12-03'
capabilities:
  - id: managed-app-deployment
    scope: 托管开发者自有 Agent 或工具应用，框架和业务逻辑由应用团队维护。
    source: https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/agents-tools-runtime.html
  - id: execution-isolation
    scope: microVM 计算类型提供会话级隔离；不同计算类型的运行、身份及状态边界需要分别确认。
    source: https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/agents-tools-runtime.html
  - id: filesystem-persistence
    scope: 按计算类型提供文件系统配置，包括处于 Preview 的 microVM 会话存储、实例卷及外部文件系统。
    source: https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/runtime-filesystem-configurations.html
---

## 背景与目标

Amazon Bedrock AgentCore Runtime 是 AWS 提供的 Agent 与工具托管环境，面向把本地 Agent 代码部署为可调用服务的需求。它支持 LangGraph、Strands 等框架，也接受自定义 Agent；模型可以来自 Amazon Bedrock 或其他提供方。Runtime 主要承担执行环境和会话托管，应用继续决定 Agent 的业务逻辑。[产品概览](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/agents-tools-runtime.html)

注意区分 **AgentCore Runtime** 和 **AgentCore harness**：Runtime 负责应用部署及会话执行环境，后者提供托管的 Agent 执行循环、默认配置和上下文管理，并使用 Runtime 作为底层执行环境。AWS 于 2026 年 11 月介绍了基于 Strands harness 的托管默认能力及生命周期检查机制；这些属于 Harness 服务的能力，不应直接记作任意自带代码的 Runtime 应用已具备的能力。[官方更新](https://aws.amazon.com/blogs/machine-learning/amazon-bedrock-agentcore-harness-adds-strands-harness-defaults-built-in-tools-and-lifecycle-hooks/)

## 核心能力

- **运行托管**：部署 Agent 或工具服务，提供调用入口，并管理运行资源和会话生命周期。
- **多种通信方式**：支持 HTTP、WebSocket，以及 MCP、A2A 等 Agent 和工具协议。
- **身份与观测集成**：可结合 AgentCore Identity 管理访问身份，并接入日志、指标和执行追踪。[Runtime 能力](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/agents-tools-runtime.html)
- **启动与平台版本**：microVM 平台 V2 从预先准备的环境快照启动，降低重复初始化成本；它是运行平台版本，与每次应用配置变更新建的 Runtime Version 不同。[平台版本](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/runtime-how-it-works.html)
- **文件持久化**：按计算类型配置会话存储、实例卷或外部文件系统；其中 microVM 的托管会话存储仍为 Preview。[存储说明](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/runtime-filesystem-configurations.html)

## 核心概念与工作方式

Agent Runtime 保存已部署应用的配置，Version 标识具体部署版本，Endpoint 为调用方提供可指向版本的入口。应用请求通过会话标识关联到相应执行环境，在该会话的生命周期内保持交互上下文。[运行资源与会话](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/runtime-how-it-works.html)

Runtime 提供两种计算类型。microVM 为会话提供隔离环境，由服务按需管理；Instances 在用户 AWS 账户中的托管 EC2 资源上运行，可支持更长时间的会话、GPU 工作负载和同实例的 Agent 协作。官方当前列出的最长会话时间分别为 microVM 8 小时和 Instances 14 天。[计算类型说明](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/runtime-instances-how-it-works.html)

需区分环境启动快照与会话数据持久化：前者保存启动基线，后者用于保存工作文件；长期上下文仍应按业务选择 Memory 等独立存储。V2 的 microVM 还支持直接挂载自有 S3 bucket。[文件系统选项](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/runtime-filesystem-configurations.html)

## 使用场景与接入方式

在 Claude Managed Agents for Amazon Bedrock 预览中，AgentCore Runtime 可承载接入方账户内的工具执行容器。Agent 循环与会话历史由 Bedrock 托管服务负责，部署时可分别核对两处的角色、网络和数据留存。[AWS 预览架构](https://aws.amazon.com/blogs/machine-learning/introducing-claude-managed-agents-for-amazon-bedrock-preview/)

Runtime 可承载交互式助手、长任务 Agent，以及需要通过 MCP 或 A2A 对外提供能力的服务。开发者需要准备 AWS 账户、执行权限和符合 Runtime 接口约定的应用，再选择代码部署或容器等接入路径。[入门路径](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/runtime-getting-started.html)

AgentCore CLI 可以辅助创建项目、准备部署资源并发布应用。完成部署后，通过 Runtime 的调用接口访问 Agent，再按业务需要配置身份、网络和观测能力。[CLI 快速开始](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/runtime-get-started-cli.html)

AWS 于 2026 年 12 月介绍了 AgentCore CLI 对 Strands Box 的部署支持。该方案在会话 microVM 内增加采用 Dogwood 策略的进程与工具访问限制，由 microVM 外的 AgentCore Gateway 持有工具凭据，也可选用私有 VPC 限制网络路径。它是需要选择和配置的组合部署方式，不代表所有 Runtime 应用默认具备这些策略。[分层隔离部署说明](https://aws.amazon.com/blogs/machine-learning/deploy-ai-agents-with-layered-policy-governed-isolation-using-strands-box-on-amazon-bedrock-agentcore-runtime/)

### 同一个 Runtime，谁在运行 Agent 循环

部署自己的 Agent 时，团队把执行逻辑放进 Runtime。接入 [BMA 预览](amazon-bedrock-managed-agents-openai.md)的方式不同。AWS 在 Bedrock 托管 Codex 循环和会话，Runtime 内的 `codex exec-server` 负责命令、文件与本地工具。会话角色调用远端网关，执行角色决定本地工具能读什么。故障时按调用所在的位置查身份。[官方接入步骤](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/runtime-get-started-bma.html) · [权限说明](https://docs.aws.amazon.com/bedrock/latest/userguide/bedrock-managed-agents-openai-security.html)

### 请求在到达 Runtime 之前被拒绝

[AWS 的客服示例](https://aws.amazon.com/blogs/machine-learning/bring-third-party-guardrails-to-your-ai-agents-in-amazon-bedrock-agentcore/)把 Runtime 设为 AgentCore Gateway 的目标。网关关联的策略只对指定动作和数据路径执行检查，选中的内容会发给已注册的第三方服务。检查在转发前同步完成。因此，即使 Runtime 的处理时间没变，用户也可能等得更久，甚至根本没有对应的运行记录。

沿同一次测试请求，分别查网关的策略决定、检测耗时和 Runtime 的接收记录。先确认这条调用确实经过受管网关，再判断检查是否生效。只知道应用部署在 Runtime 上，还无法确定哪些输入经过了检查。[对照三种请求结果](../../notes/security-governance.md#请求被拒绝是哪一层没有通过)

### 程序启动后，谁有权调用模型

[AWS 的无人值守 Claude Code 示例](https://aws.amazon.com/blogs/machine-learning/no-human-no-browser-no-problem-governed-model-access-with-amazon-bedrock-agentcore/)让运行在 Runtime 中的程序向 AgentCore Identity 申请短期令牌，再将请求交给 [Gateway 推理目标](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/gateway-targets-inference.html)。在这套配置里，Runtime 的执行角色能申请令牌，访问 Bedrock 的权限则授予网关角色。

把一次“任务已启动，但模型没有回答”拆成三次核对。程序拿到预期客户端的令牌了吗？网关是否认可其权限范围？网关角色能否发现并调用目标模型？另一个业务工具是否允许写入，需要[独立核对委派范围](../../notes/security-governance.md#同一份报告夜间任务能代我提交吗)。

### 什么时候开始默认使用新版平台

拿东京区域的两个 microVM Runtime 做一次纸面推演。假设旧环境一直显式使用 V1，新环境创建时未指定 `platformVersion`。

| 材料 | 能判断什么 |
| --- | --- |
| [2026-09-18 正式发布公告](https://aws.amazon.com/about-aws/whats-new/2026/09/new-agentcore-runtime-generally-available/) | 东京等五个区域可以在创建或更新时选用 V2。仅凭正式发布日，无法判断当时省略参数会选中哪一版。 |
| [2026-11-12 默认值公告](https://aws.amazon.com/about-aws/whats-new/2026/11/new-agentcore-runtime-default/) | 东京在这批切换范围内。公告称当地新建环境默认用 V2，已有环境保留原版。其他区域要单独查。 |
| [平台版本指南](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/runtime-how-it-works.html) | 截至 2026-12-14，指南仍将 V1 写为默认值，与上面按区域发布的公告存在差异。 |

因此，按 11 月公告预期，切换后新建的环境会用 V2，旧环境仍用 V1。要判断一次实际请求由什么平台承接，保留区域、Runtime 标识、端点名与观测时间，再核对两个只读接口。

1. 从 [GetAgentRuntimeEndpoint](https://docs.aws.amazon.com/bedrock-agentcore-control/latest/APIReference/API_GetAgentRuntimeEndpoint.html) 读 `liveVersion` 和 `targetVersion`。例如当前部署为 `7`、目标为 `8`，此刻要先核对版本 `7`。
2. 用同一 Runtime 标识和 `agentRuntimeVersion=7` 调用 [GetAgentRuntime](https://docs.aws.amazon.com/bedrock-agentcore-control/latest/APIReference/API_GetAgentRuntime.html)，查看返回的 `platformVersion`。这个字段标明平台版本。应用版本号 `7` 本身没有这个含义。

如果排查的是上周的请求，还要查当时的部署记录。今天查询到的端点状态只能说明当前指向。更多例子见[部署与调度的技术演进](../../notes/agentic-infra-evolution.md#部署与调度)。

### 暂停一份尚未完成的周报

假定 Agent 已下载订单明细，完成前四天汇总并等待人工确认。重开页面时，用户只关心能不能从周五继续。工程上要把“继续”拆成四件可检查的事。

| 对象 | 暂停前留下的标记 | 恢复时查什么 |
| --- | --- | --- |
| 会话 | 服务返回的会话标识 | 本次请求关联到了哪次工作 |
| 工作文件 | 周一至周四汇总的文件路径与摘要 | 挂载位置和恢复后的内容是否一致 |
| 应用进度 | 已处理的最后一日和源数据版本 | 能否决定下一日从哪里开始 |
| 外部报告 | 上传回执或尚未交付的状态 | 交付目标是否已有同一版报告 |

先按 [Runtime 计算类型](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/agents-tools-runtime.html)选择测试环境，按[文件系统配置](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/runtime-filesystem-configurations.html)确认持久化目录。microVM 的会话存储与 Instances 的卷有各自的适用范围。将测试文件放入明确挂载的目录，另放一份普通临时文件，核对停止后恢复同一会话、再开启不同会话时两者的可见性。共享存储还需额外核对访问范围。

### 一个容易误判的成功结果

即使能重新读到四天的汇总文件，内存里的处理游标仍可能没有恢复。检查任务记录是否已推进，源数据有没有修订，再决定继续周五或重新计算。若报告已上传但本地没写完成，先查询交付回执，避免重复发出。可在[长任务恢复演练](../../notes/durable-execution.md)重现这个分支。

这是接入验收设计，未在 AWS 创建实例。使用真实账户测试前应明确存储保留和费用范围，测试后检查会话、计算资源与持久化文件是否按计划处理。
