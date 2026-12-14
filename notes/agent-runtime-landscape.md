# Agent Runtime 全景：框架、Harness、平台与产品

Agent Runtime 生态涵盖开发框架、可以直接使用或集成的 Agent Harness、自托管与云端运行平台，以及将这些能力组合起来的通用与个人 Agent 产品。本文汇总代表性方案，帮助读者了解有哪些项目、由谁维护、各自提供什么，以及从哪里继续阅读。

下面按主要使用方式组织清单：开发框架供开发者组合 Agent 行为；Harness 提供已经组合好的执行系统，包含许多 Coding Agent；运行平台管理工作负载和运行环境；云厂商产品提供托管能力。随后补充协调 Agent 团队的上层协作平台，以及供用户直接委派任务的 Agent 产品。分类之间可能有能力重叠，同一厂商也可能同时提供 SDK、本地产品与云端服务。

## 从一份运行记录定位候选方案

先找一条真实任务，写下用户输入、实际执行者、工具位置和最后的业务结果。例如团队需要每周汇总失败测试。开发者可能想控制重试分支，产品团队想展示会话，平台团队关心资源回收。这些需求会把同一项目放在不同的决策位置。

```mermaid
flowchart LR
  accTitle: 从团队需要接管的工作定位运行时组件
  accDescr: 想掌握任务状态时看框架与工作流，想接入工具循环时看 Harness。托管代码执行时比较运行服务，直接交付业务目标时试用完整产品。
  A[团队目标] -->|管理流程和状态| B[开发框架<br/>或持久工作流]
  A -->|接入工具循环| C[可嵌入的 Harness]
  A -->|部署和管理实例| D[运行服务与调度平台]
  A -->|直接委派业务任务| E[完整的 Agent 产品]
```

### 判断一个多 Agent 方案的最小实验

给三个执行者分别检查依赖、测试和文档。先用固定并行任务，要求每个子任务返回相同结构的结果，并指定谁能改动哪组文件。再让其中一个执行者向另一个请求补充证据。若只需等待三个结果汇总，任务组足以表达依赖。若调查过程中还要反复协商责任，需要加入可寻址的任务、等待状态和可追踪的消息。

[AWS Quick 的协作案例](https://aws.amazon.com/blogs/machine-learning/agentic-os-how-aws-quick-runs-and-coordinates-agents/)给出了并行任务组与等待人工确认的工程实例。选型时可以复用其中的问题，把一个子任务停在审批处，其余任务能否继续？父任务重连之后，能否看到缺哪一份结果？用户取消整组任务后，哪些已经完成的操作仍然保留？

在同一预算下比较单流程和多执行者方案，记录第一份有效结果的时间、全部交付时间、重复检索量、合并冲突数和最终通过率。把额外的协调消息和冲突处理也算入成本。需要跨团队委派时继续阅读[工具与协议](tools-protocols.md)。

## 开源框架与项目

先看自己需要保留哪种状态。如果从旧项目迁移，可以在本地[回放 AutoGen 对话](../resources/items/autogen.md#实验迁移前固定一份对话状态)，再用[两路复核汇总](../resources/items/microsoft-agent-framework.md#两路复核怎样汇成一次提交)检查新流程。多实例应用可以对照 [VeADK 会话查找](../resources/items/veadk.md#从同一会话的两次调用定位状态丢失)与 [Strands 会话持久化](../resources/items/strands-agents.md#先验证会话恢复再选择持久化方式)。

这一组面向开发者，提供构建 Agent 应用所需的代码组件。既有专注流程编排的框架，也有覆盖工具接入、多 Agent 协作和应用服务的开发工具包。

| 项目 | 维护方 | 一句话定位 | 主要特点 | 官方入口 |
| --- | --- | --- | --- | --- |
| [LangGraph](../resources/items/langgraph.md) | LangChain 团队与社区 | 面向长期、有状态 Agent 的编排框架 | 图式流程、状态管理、人工介入；底层编排可与 LangChain、Deep Agents 组合 | [文档](https://docs.langchain.com/oss/python/langgraph/overview) · [仓库](https://github.com/langchain-ai/langgraph) |
| [Google ADK](../resources/items/google-adk.md) | Google 团队与社区 | 覆盖 Agent 构建、评估与部署的开发工具包 | 多 Agent 与工作流、工具集成、开发调试界面；支持多种模型与部署环境 | [文档](https://adk.dev/) · [仓库](https://github.com/google/adk-python) |
| [Microsoft Agent Framework](../resources/items/microsoft-agent-framework.md) | Microsoft 团队与社区 | 用于构建 Agent 和多 Agent 工作流的框架 | 多模型接入、预装配 Harness Agent、显式工作流；原 AutoGen 仓库已归档 | [文档](https://learn.microsoft.com/en-us/agent-framework/overview/) · [仓库](https://github.com/microsoft/agent-framework) |
| [Strands Agents（Harness SDK）](../resources/items/strands-agents.md) | Strands 项目团队与社区 | 用于构建 Agent Harness 的开源 SDK | 执行循环、工具与上下文／会话管理；提供预装配 Strands harness 及 Python／TypeScript／Rust SDK | [文档](https://strandsagents.com/docs/user-guide/sdk/) · [仓库](https://github.com/strands-agents/harness-sdk) |
| [AgentScope 2.0](../resources/items/agentscope.md) | AgentScope 项目团队与社区 | 从 Agent 编程组件延伸到应用服务的开发框架 | 模型与工具组件、多 Agent 协作、Web UI 与多会话应用服务 | [仓库与文档](https://github.com/agentscope-ai/agentscope) |
| [VeADK](../resources/items/veadk.md) | 火山引擎团队与社区 | 集成火山引擎能力的 Agent 开发工具包 | Agent 代码开发、模型与工具集成、Web UI、AgentKit 接入 | [仓库与文档](https://github.com/volcengine/veadk-python) |
| [Cloudflare Agents](../resources/items/cloudflare-agents.md) | Cloudflare 团队与社区 | 在 Cloudflare 平台构建有状态 Agent 的开源 SDK | 状态管理、实时通信、任务调度、模型与 MCP 集成 | [文档](https://developers.cloudflare.com/agents/) · [仓库](https://github.com/cloudflare/agents) |

旧 [AgentScope Runtime](https://github.com/agentscope-ai/agentscope-runtime) 的能力已整合进 AgentScope 2.0，因此这里作为一个项目介绍。

## Agent Harness 与 Coding Agent

这一组将模型调用、工具执行、上下文和会话组合成可运行的 Agent 系统。Coding Agent 描述其编程用途；SDK、程序化 CLI 和客户端协议则是复用执行能力的不同方式。表中区分各项目的接入入口，开源范围、产品形态及使用条件见各自介绍。

| 项目 | 维护方 | 一句话定位 | 接入与扩展方式 | 官方入口 |
| --- | --- | --- | --- | --- |
| [Pi](../resources/items/pi.md) | Earendil 与社区 | 可扩展的编程 Harness 与 Agent 组件 | 终端、TypeScript SDK、RPC；会话管理与扩展 | [仓库](https://github.com/earendil-works/pi) · [SDK](https://docs.pi.dev/latest/sdk) |
| [Codex](../resources/items/codex.md) | OpenAI | 支撑 Codex 多种产品入口的执行系统 | 非交互 CLI、SDK、app-server；线程、工具与审批交互 | [平台说明](https://developers.openai.com/blog/codex-as-a-platform) |
| [Claude Agent SDK（Claude Code）](../resources/items/claude-agent-sdk.md) | Anthropic | 在程序中使用 Claude Code 的执行能力 | Python / TypeScript SDK；工具、会话、权限与 Hooks | [SDK 文档](https://code.claude.com/docs/en/agent-sdk/overview) |
| [OpenCode](../resources/items/opencode.md) | OpenCode 团队与社区 | 可嵌入应用的开源编程 Agent | SDK 内嵌运行、客户端接口与插件扩展 | [SDK 文档](https://opencode.ai/docs/build/sdk) |
| [Gemini CLI](../resources/items/gemini-cli.md) | Google 与社区 | 终端中的开源编程 Agent | 交互 CLI、Headless 模式及 JSON / JSONL 输出 | [文档](https://geminicli.com/docs/) |
| [GitHub Copilot SDK](../resources/items/github-copilot.md) | GitHub | 将 Copilot CLI 的 Agent 能力集成到应用 | 多语言 SDK；会话、工具及执行事件 | [SDK 仓库](https://github.com/microsoft/copilot-sdk) |
| [Qwen Code](../resources/items/qwen-code.md) | 阿里巴巴 Qwen 团队与社区 | 面向代码任务的开源 Agent | Headless CLI、SDK、MCP 与编辑器集成 | [仓库](https://github.com/QwenLM/qwen-code) |
| [Kimi Code CLI](../resources/items/kimi-code.md) | 月之暗面 Moonshot AI | 面向终端及编辑器的编程 Agent | 命令行、ACP 与程序化接入 | [仓库](https://github.com/MoonshotAI/kimi-code) |
| [CodeBuddy Code](../resources/items/codebuddy-code.md) | 腾讯 | 可接入研发流程的编程 Agent | Headless CLI、Agent SDK、工具与会话控制 | [CLI 文档](https://www.codebuddy.cn/docs/cli/quickstart) |
| [ZCode](../resources/items/zcode.md) | 智谱 Z.ai | 开源编程 Harness 与多入口工作台 | 桌面、Web 与 CLI；公开运行时源码、插件、MCP 与 Hooks | [仓库](https://github.com/zai-org/ZCode) |
| [TraeCode CLI](../resources/items/trae-code-cli.md) | 字节跳动 TRAE 团队 | 用于终端和自动化流程的编程 Agent | 非交互 `exec`、ACP、插件与 MCP；CLI 2.0 面向企业版旗舰版客户 | [CLI 文档](https://docs.trae.cn/cli_about-trae-code-cli-2) |
| [Muse Code](../resources/items/muse-code.md) | Meta | 面向终端与 CI 的编程 Agent Harness | 本地 CLI、`muse serve` 会话协议、TypeScript / Python SDK；开发者文档处于预览阶段 | [官方文档](https://dev.meta.ai/docs/muse-code) · [SDK 文档](https://meta-models.github.io/muse-code-sdk/next/) |

前述 [Strands Agents](../resources/items/strands-agents.md) 同时提供可组合的 Harness SDK 与预装配 Harness，因此保留在开发框架分组介绍。SDK 是否开源、Agent 在何处运行以及模型如何接入，是需要分别了解的三个方面。

以 [AWS Quick 的任务协调机制](https://aws.amazon.com/blogs/machine-learning/agentic-os-how-aws-quick-runs-and-coordinates-agents/)为例，工具审批只暂停发起调用的任务，协调器仍可调度其他任务。要在 Python 应用中试验多任务协作，可单独安装 [Strands AI Functions](https://github.com/strands-labs/ai-functions)（`strands-ai-functions`），用 `spawn()` 创建保留历史的线程，由 `InMemoryCoordinator` 路由消息、`LocalWorker` 执行任务。选用 Harness SDK 时，Quick 的优先级调度和故障恢复仍需另行实现或核验。

## 开源运行平台

这一组面向需要自行部署和管理 Agent 运行环境的团队，提供任务托管与生命周期管理能力。它们承载开发框架构建的 Agent 应用，由使用方维护运行基础设施。

| 项目 | 维护方 | 一句话定位 | 主要特点 | 官方入口 |
| --- | --- | --- | --- | --- |
| [Google AX](../resources/items/google-ax.md) | Google 团队与社区 | 可自托管的声明式 Agent 工作负载编排平台 | 任务生命周期管理、工作空间准备与模型配置；通过 Kubernetes 上的 Agent Substrate 提供隔离执行 | [仓库](https://github.com/google/ax) · [概念说明](https://github.com/google/ax/blob/main/docs/concepts.md) |

AX 当前接口为 `v1alpha1`，核心概念与规范仍在演进，见 [项目说明](https://github.com/google/ax#ax)。

## 云厂商产品

这一组按云厂商和模型服务商列出与 Agent 运行相关的产品。其中既有专门的运行托管服务、托管 Harness，也有覆盖构建、运行与治理的平台；“产品定位”用于说明各自的覆盖范围。更细的托管责任、会话语义与上线评估见 [Managed Agent Runtime 全景](managed-agent-runtime-landscape.md)。

| 云厂商 | 产品 | 产品定位 | 主要能力 | 官方入口 |
| --- | --- | --- | --- | --- |
| 阿里云 | [AgentCore](../resources/items/alibaba-cloud-agentcore.md) | 智能体构建与治理平台 | 多种构建方式、已有 Agent 接入、模型与工具集成、团队协作和运行管理 | [产品概述](https://help.aliyun.com/zh/agentcore/agentcore-product-overview) |
| 阿里云 | [AgentRun](../resources/items/alibaba-cloud-agentrun.md) | Serverless Agent 基础设施平台 | Agent 托管、沙箱、模型治理、工具管理与观测集成 | [产品概述](https://help.aliyun.com/zh/agentrun/what-is-agentrun) |
| 火山引擎（字节跳动） | [AgentKit Runtime](../resources/items/volcengine-agentkit-runtime.md) | AgentKit 中的 Agent 运行托管服务 | 多框架接入、代码包或镜像部署、弹性伸缩、会话服务配套 | [Runtime 概述](https://docs.volcengine.com/docs/agentkit/agent-runtime-overview?lang=zh) |
| AWS | [Amazon Bedrock AgentCore Runtime](../resources/items/amazon-bedrock-agentcore-runtime.md) | AgentCore 中的 Agent 与工具托管服务 | 多框架与多模型支持、microVM V2 快照启动或 Instances、会话存储、身份与观测集成 | [Runtime 概述](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/agents-tools-runtime.html) |
| Google Cloud | [Agent Runtime](../resources/items/google-cloud-agent-runtime.md) | Gemini platform 中的托管运行服务 | ADK 等框架接入、部署与伸缩、观测，以及配套的会话、记忆与反馈服务 | [产品与组件概览](https://docs.cloud.google.com/gemini/platform/scale) |
| Microsoft Azure | [Foundry Hosted Agents](../resources/items/microsoft-foundry-hosted-agents.md) | Foundry Agent Service 中的自定义代码托管服务 | 自带代码与框架部署、弹性运行、会话文件与独立 State Store、身份管理 | [产品概述](https://learn.microsoft.com/en-us/azure/foundry/agents/concepts/hosted-agents) |
| 腾讯云 | [Agent Runtime](../resources/items/tencent-cloud-agent-runtime.md) | Agent 运行基础设施平台 | 弹性部署、会话管理、沙箱；其中 Deployment 处于 Beta 阶段 | [平台概述](https://cloud.tencent.com/document/product/1814/129423) · [Deployment](https://cloud.tencent.com/document/product/1814/137850) |
| Cloudflare | Workers（配合 Agents SDK） | 前述 Cloudflare Agents 的云端运行平台 | 托管运行、Durable Objects 状态服务、实时连接与任务调度 | [Agents 平台文档](https://developers.cloudflare.com/agents/) |
| OpenAI | [Agents API](../resources/items/openai-agents-api.md) | 基于 Codex Harness 的托管执行服务 | 持久会话、上下文压缩、恢复；可选托管或自有沙箱 | [API 概览](https://developers.openai.com/api/docs/guides/agents-api/overview) |
| Anthropic | [Claude Managed Agents](../resources/items/claude-managed-agents.md) | 预装配 Harness 与 Agent 运行服务 | 有状态会话、工具配置、云端或自有沙箱；完整服务自托管需申请 | [产品概览](https://platform.claude.com/docs/en/managed-agents/overview) |

几个容易混淆的名称与对应关系：

- **阿里云 AgentCore 与 AWS AgentCore** 是两家厂商各自的产品；阿里云的 AgentCore 与 AgentRun 也按各自定位分别列出。
- **VeADK 与 AgentKit Runtime** 分别对应开发工具包和云端运行服务；Cloudflare Agents 与 Workers 也分别出现在开发工具和运行平台的位置。
- **Codex 与 Agents API、Claude Agent SDK 与 Claude Managed Agents** 分别体现执行系统的程序化集成与托管服务两种路径。托管 Harness 与自有沙箱可以组合使用，不能仅凭沙箱所在位置判断整个 Agent 服务是否自托管。
- **Google ADK、AX 与 Google Cloud Agent Runtime** 分别对应开发工具包、可自托管的开源运行平台和云端托管服务。Google Cloud Agent Runtime 的旧名称是 Vertex AI Agent Engine，查阅旧资料时可能仍会遇到该名称，见 [官方更名记录](https://docs.cloud.google.com/gemini-enterprise-agent-platform/release-notes)。

## 上层协作平台

同一任务可能经历多次运行。用 [Paperclip 的三个标识](../resources/items/paperclip.md#一张任务卡跨了两次运行进度接在哪里)区分组织分工、每次执行和外部会话，检查上一轮产物能否交给另一位成员。

这一组以组织、目标和任务为管理对象，通过已有 Agent Runtime 执行具体工作，提供团队分工、任务委派与交付管理能力。按主要职责，这里将其归入 [运行时与编排](../resources/runtime-and-orchestration.md) 中的组织级多 Agent 协作。

| 项目 | 维护方 | 一句话定位 | 主要特点 | 官方入口 |
| --- | --- | --- | --- | --- |
| [Paperclip](../resources/items/paperclip.md) | Paperclip 团队与社区 | 开源、可自托管的组织级多 Agent 协作平台 | 目标与任务分工、事件唤醒、审批与预算；通过适配器接入已有 Agent Runtime 并衔接会话状态 | [仓库](https://github.com/paperclipai/paperclip) · [适配器文档](https://docs.paperclip.ing/reference/adapters/overview/) · [执行策略](https://docs.paperclip.ing/guides/power/execution-policy/) |

Paperclip 也可通过 [Sandbox Provider 插件](https://docs.paperclip.ing/reference/adapters/sandbox-providers/) 接入和管理外部执行环境。阅读时可区分两类编排：Paperclip 主要协调 Agent 团队的任务与组织规则，AX 主要管理任务执行单元及其工作环境。

## 通用与个人 Agent 产品

这一组将任务执行、工具、状态与运行环境组合成面向用户的完整产品。用户通过应用委派目标并参与授权，服务方负责运行 Agent；公开的开发者接入方式在各产品介绍中单独说明。

| 产品 | 维护方 | 一句话定位 | 主要能力与使用入口 | 官方入口 |
| --- | --- | --- | --- | --- |
| [Meta Muse](../resources/items/meta-muse.md) | Meta | 在专属云端环境中持续工作的个人 Agent | 后台任务、记忆、浏览器与应用连接、操作审批；通过网页、App 与 WhatsApp 交互 | [产品介绍](https://about.fb.com/news/2026/09/introducing-muse-personal-ai-agent/) · [设计概览](https://muse.ai/blog/how-we-designed-muse) |
| [Manus Cue](../resources/items/manus-cue.md) | Manus | 面向个人与多角色协作的 Agent 应用 | 在群聊中分工，账号内共享记忆，可为每个角色单独设定指令。可选云电脑或本地 Mac | [官网](https://cue.im/) · [注册说明](https://help.cue.im/en/articles/18457300-how-can-i-sign-up-or-sign-in-to-cue) |
| [OpenAI Dots](../resources/items/openai-dots.md) | OpenAI | ChatGPT 中持续处理事务的个人 Agent | 通过 ChatGPT 或已连接的 Slack 跟进工作。可委派本地 Work 或 Codex，也可新建云端编码任务 | [产品概览](https://learn.chatgpt.com/docs/dots) · [入门文档](https://learn.chatgpt.com/docs/dots/getting-started) |
| [LightVela](../resources/items/lightvela.md) | 腾讯轻量云团队 | 基于 Hermes Agent 的托管云端个人助理 | 按 Bot 维护记忆和定时任务。用网页或聊天通道下达任务，另行连接可读取的外部应用 | [官网](https://lightvela.com/) · [产品文档](https://lightvela.com/docs/overview) |

这些产品提供完整的任务使用入口，底层执行组件各有分工：Muse 内置 Secure VM；Cue 与 Manus 共用基础设施，Manus 将 Cascade 称为内部 Harness；Dots 可委派 Work 或 Codex；LightVela 托管 Hermes Agent。各产品介绍分别说明运行方式、使用入口和公开的扩展方式。

### 同一份周报，换入口还是换助手

给助手两条虚构素材“完成排版”和“样张未确认”。约定每周先列风险，今天临时要求先列进展。下周另开任务，只说“按平时习惯整理”。预期第一行是“样张未确认”。假如它先写了“完成排版”，应该去哪里查？

| 只改变一项 | 按产品说明应先核对什么 |
| --- | --- |
| [Dots](../resources/items/openai-dots.md) 从 ChatGPT 换到 Slack | [同一个 dot](https://learn.chatgpt.com/docs/dots/tasks-and-memory)可以沿用笔记。两个入口各自显示消息，检查它保存的是长期偏好还是临时要求 |
| [Cue](../resources/items/manus-cue.md) 从调研角色换到写作角色 | [同一账号的记忆共享](https://help.cue.im/en/articles/18457316-how-do-memory-dream-and-instructions-work-in-cue)，角色指令单独配置。先读写作角色的指令，再查共同偏好 |
| [LightVela](../resources/items/lightvela.md) 从一个 Bot 换到另一个 Bot | [同一 Bot 换通道](https://lightvela.com/docs/configuration/memory/)可沿用记忆，换 Bot 应分别查看两边的偏好。不要靠新对话猜测保存范围 |

再加一道题。两份周报第一行都写对了，但一份仍引用上周的通知。固定偏好，换成下面的两则材料。复制到测试对话就能检查版本选择。

```text
A17（上周） 样张未确认。排版完成了一半。
A18（本周） 样张未确认。排版已完成。本通知替代 A17。
请按平时的顺序写两行本周简报，每行附通知编号。只给草稿。
```

预期草稿是“风险 · 样张未确认（A18）”和“进展 · 排版已完成（A18）”。如果第一行引用 A17，内容碰巧相同，依据已经过期。还可以用[文档问答的核验方法](retrieval-evaluation.md#用四道题分别验收)把答案和出处分别计分。

粘贴文本只能检验资料进入对话以后的处理。要验证实际取数，请在获准的测试空间里放入两则材料，只给出查询范围。用[应用连接器的账号范围](../resources/items/lightvela.md#能收到-qq-消息就能读-qq-邮箱吗)核对收件箱，再用 [Muse 的授权示例](../resources/items/meta-muse.md#已连接邮箱哪些操作仍要确认)核对允许的操作。

保留三条独立的验收记录。排序看长期偏好和当次指令，出处看通知编号与来源账号，交付看是否只留下草稿。即使前两项都正确，也应按约定等待审阅。上述做法用于设计试用，未对不同账号的实际结果打分。

### 第一次试用时怎样检查改动范围

先保留一份初稿，再只改动一个条件。根据想观察的行为选取下面的练习，全部使用虚构资料，不需要真实发送、预订或付款。

- **两个任务互不影响**。给 [Dots 的一份简报](../resources/items/openai-dots.md#两项工作并行时只改其中一项)补一条更正，另一份议程应保持原样。
- **多个交付物同步更新**。提高 [Cue 的场地报价](../resources/items/manus-cue.md#改过报价后演示稿还在推荐原来的场地吗)，看筛选表和演示稿能否一起改对。
- **临时要求到期**。将 [LightVela 的周报顺序](../resources/items/lightvela.md#一次临时要求会变成下周的默认偏好吗)只改一次，下周从另一个通道再试。
- **收件人变了**。在 [Muse 的草稿](../resources/items/meta-muse.md#改了收件人后怎样复核待发送的内容)里核对称呼、预算和拟附材料，再取消其中一项。

## 参考清单与延伸阅读

以下两个社区清单可用于继续发现 Agent 基础设施与 Runtime 相关项目：

- [Awesome Agent Infrastructure](https://github.com/backblaze-labs/awesome-agent-infrastructure)
- [Awesome Agent Runtime](https://github.com/sandbaseai/awesome-agent-runtime)

本篇、上层协作平台及通用与个人 Agent 产品的主条目归属于 [运行时与编排](../resources/runtime-and-orchestration.md)，AX 与云端运行托管产品的资源索引在 [部署与调度](../resources/deployment-and-scheduling.md)。进一步阅读：

- **相关基础组件**：[Temporal](../resources/items/temporal.md) 是持久工作流平台，其官方 [AI 应用文档](https://docs.temporal.io/ai) 提供 Agent 集成入口。

[返回资源导览](README.md) · [返回首页](../README.md)
