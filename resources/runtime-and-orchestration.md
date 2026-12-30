# Runtime & Orchestration

收录 Agent 开发框架、Agent Harness、工作流引擎与多 Agent 协作平台，覆盖执行循环、上下文与会话管理、任务编排和恢复。

同时介绍代表性的通用与个人 Agent 产品，了解这些执行能力如何组合成可直接委派任务的产品。

### 谁负责把任务推进一步

假设一个助手每天读取变更记录，列出需要人工复核的条目，等负责人确认后再发出周报。取数、筛选、等待和发送都可以出现在同一段对话里，工程上却要为它们选择不同的执行方式。先把“模型需要判断的地方”与“必须按规则完成的地方”画出来。

| 任务片段 | 适合由谁控制 | 应当看到什么 |
| --- | --- | --- |
| 按日期取数和去重 | 普通函数或数据流水线 | 输入范围、记录标识和缺失项 |
| 判断一条变化是否影响旧结论 | 带工具的模型循环 | 取到的原文与支持结论的证据 |
| 等待复核和继续执行 | 持久化任务或工作流 | 等待对象、输入版本、审批结果 |
| 向外部系统交付 | 有明确参数的业务接口 | 对应版本的交付回执 |
| 故障后移交给另一台机器 | 执行平台和应用共同承担 | 可定位的工作区、任务状态与产物 |

步骤完全固定时，普通作业往往就足够。若只有“判断影响”需要探索，可以只在这一步使用 Agent，保留外围确定的流程。读者可以据此缩小框架选型范围，也更容易定位哪部分值得增加评估。

如果定时生成的周报少了一条失败记录，先查它有没有读到源文件、等待是否过早结束、最后收集了哪一轮结果。用[同一条失败日志](../notes/agent-harness.md#同一条失败日志在哪一步丢了)对照三种执行入口。

### 用一次中断识别职责

```mermaid
flowchart TD
  accTitle: 从一次委派看执行循环与工作流等待
  accDescr: 收到请求后建立任务，循环查阅资料并生成报告。冻结版本后交人复核，有修改就重新准备，获准后凭交付记录确认是否完成。
  A[到期触发或用户请求] --> B[创建业务任务]
  B --> C[循环查阅原文与生成候选]
  C --> D[冻结报告版本]
  D --> E[等待人工复核]
  E -->|修改| C
  E -->|通过| F[确认交付记录]
  F --> G[完成或转人工核对]
```

在等待复核时关闭浏览器，再在另一台机器继续。若只能找回消息，先查会话存储。若能找回任务却拿不到原始材料，查工作区和产物保存方式。若邮件已经发出却重复发送，沿原请求标识核对交付接口。把三类缺口都称为“记忆丢失”，很容易买到解决另一个问题的产品。

用户半途改口时，另查模型正在回复、工具调用已经发出、外部系统已收件三个时点。用[两版清单的中途更正](../notes/agent-harness.md#指令改了哪一步还来得及停)判断是继续等待、更新草稿，还是到收件方核对回执。

### 从哪种方案开始

- **要组合流程**。从 [LangGraph](items/langgraph.md) 的中断例子看节点和图状态，再对照 [Temporal](items/temporal.md) 的持久工作流。尤其留意哪些动作在恢复时会重新进入。
- **要接管一次编码任务**。从 [Agent Harness](../notes/agent-harness.md) 看执行循环，再对照 [Codex](items/codex.md) 的分轮展示与 [OpenCode](items/opencode.md) 的实时事件订阅。准备把代码交给另一个会话复核时，先用 [Git 工作树实验](items/qwen-code.md#实验对照提交暂存区和两个工作目录)确认接手者读到的文件版本。
- **要让团队部署并维护服务**。从[托管运行平台](../notes/managed-agent-runtime-landscape.md)分清是谁运行工具、谁维护会话、谁承担升级和回收。已有集群时也可阅读[部署与调度](deployment-and-scheduling.md)。
- **要直接使用个人助理**。先试一份[只生成草稿的周报](../notes/agent-runtime-landscape.md#同一份周报换入口还是换助手)。把聊天入口、记忆范围、资料账号和[执行电脑](items/openai-dots.md#关掉电脑哪份周报还能继续)分别记下来。
- **要让多个角色协作**。先写明每一方拥有的输入、输出和最终决定权。同一个流程里的并行查询可以由普通任务调度完成。需要独立维护状态、协商交付或请求补充信息时，再看[工具与协议](tools-and-protocols.md)。

### 一次低成本试用

只取三条固定的公开资料，分别设计一条可直接判断、一条需要查询补充材料、一条必须请求人工确认的输入。各跑一次正常流程和一次中断流程。统计完成了几条、原文是否支持结论、恢复后重复读取了多少材料、是否重复交付。保留失败样例作为下一次升级的回归集。

直接试用个人助理时，先从[替换一份材料](../notes/agent-runtime-landscape.md#第一次试用时怎样检查改动范围)开始。两份独立任务应只更新一份。若第二份材料引用了第一份的结论，则要检查两份是否一起更新。把这两种任务放在一起，能分清哪些变更应该传递。

从[运行时全景](../notes/agent-runtime-landscape.md)查找具体候选，或直接进入[长任务恢复](../notes/durable-execution.md)观察工单回执丢失时的不同结果。

延伸阅读 · [技术演进：从 ReAct 的行动循环到检查点和跨会话交接](../notes/agentic-infra-evolution.md#运行时与编排)

<!-- resources:start -->

## Projects & Platforms

- <a id="resource-agentscope"></a> [AgentScope](https://github.com/agentscope-ai/agentscope) — 以推理与工具执行循环为核心的开源 Agent 框架，支持事件流、实时中断与继续执行、工具权限管理及工作空间与沙箱。2.0 已整合原 AgentScope Runtime 的能力。 [项目介绍](items/agentscope.md)
- <a id="resource-autogen"></a> [AutoGen](https://github.com/microsoft/autogen) — 采用 Core 与 AgentChat 分层设计的多 Agent 框架，提供消息传递、事件驱动执行与分布式运行时。原官方仓库已于 2026-11-20 归档，新项目建议使用 Microsoft Agent Framework。 [项目介绍](items/autogen.md)
- <a id="resource-cloudflare-agents"></a> [Cloudflare Agents](https://developers.cloudflare.com/agents/agent-class/) — 基于 Durable Objects 的有状态 Agent SDK，在 Cloudflare 托管环境中提供持久身份、SQLite 状态、事件驱动执行和定时任务，可与 Workflows 组合使用。 [项目介绍](items/cloudflare-agents.md)
- <a id="resource-google-adk"></a> [Google Agent Development Kit (ADK)](https://adk.dev/) — 用于组织 Agent、工具和多 Agent 工作流的开发工具包，支持图工作流、顺序与并行组合，以及会话事件管理和执行恢复。 [项目介绍](items/google-adk.md)
- <a id="resource-langgraph"></a> [LangGraph](https://docs.langchain.com/oss/python/langgraph/overview) — 面向有状态、长时间运行 Agent 的图编排框架，可组合确定性步骤与模型决策，支持状态持久化、执行恢复、流式输出与人工介入。 [项目介绍](items/langgraph.md)
- <a id="resource-microsoft-agent-framework"></a> [Microsoft Agent Framework](https://github.com/microsoft/agent-framework) — Agent 与多 Agent 工作流开发框架，提供 Agent、预装配 Harness Agent、显式工作流与集成组件，支持检查点、流式执行和人工介入。 [项目介绍](items/microsoft-agent-framework.md)
- <a id="resource-paperclip"></a> [Paperclip](https://github.com/paperclipai/paperclip) — 组织级多 Agent 协作平台，提供任务分配与委派、事件唤醒、审批和预算管理，通过 Adapter 对接已有 Agent Runtime 并衔接跨运行会话。接入方式见 [Adapter 文档](https://docs.paperclip.ing/reference/adapters/overview/)。 [项目介绍](items/paperclip.md)
- <a id="resource-strands-agents"></a> [Strands Agents（Harness SDK）](https://strandsagents.com/docs/user-guide/sdk/) — 开源的 Python / TypeScript / Rust Agent Harness SDK，提供执行循环、工具接入、上下文与会话管理等组件，并提供预装配的 Strands harness，支持快速构建和定制 Agent。 [项目介绍](items/strands-agents.md)
- <a id="resource-temporal"></a> [Temporal](https://docs.temporal.io/ai) — 通用持久执行平台，通过 Workflow 与 Activity 组织任务，支持失败重试及等待外部事件后继续执行。官方提供 Agent 循环、工具调用和人工审批的集成示例。 [项目介绍](items/temporal.md)
- <a id="resource-veadk"></a> [VeADK](https://github.com/volcengine/veadk-python) — 火山引擎的开源 Agent 开发工具包，提供 Agent、Runner、子 Agent 组织和会话存储，并支持 AgentKit 应用集成。 [项目介绍](items/veadk.md)
- <a id="resource-pi"></a> [Pi Agent Harness](https://docs.pi.dev/latest) — 可扩展的开源 Agent Harness，提供终端编码 Agent、TypeScript SDK 与 RPC 接口，组合工具执行、会话管理和上下文压缩，可嵌入自有应用。 [项目介绍](items/pi.md)
- <a id="resource-codex"></a> [Codex（Agent Harness）](https://developers.openai.com/blog/codex-as-a-platform) — OpenAI 的可复用 Agent Harness，通过 CLI、SDK 与 App Server 提供工具执行、会话状态、流式事件及审批接口，可接入自有产品和自动化流程。 [项目介绍](items/codex.md)
- <a id="resource-claude-agent-sdk"></a> [Claude Agent SDK（Claude Code）](https://code.claude.com/docs/en/agent-sdk/overview) — 将 Claude Code 的执行循环、内置工具和上下文管理开放给 Python 与 TypeScript 应用，提供会话、权限、Hooks、MCP 与子 Agent 接口。 [项目介绍](items/claude-agent-sdk.md)
- <a id="resource-opencode"></a> [OpenCode](https://opencode.ai/docs/build/) — 开源编码 Agent，提供可独立运行的服务、客户端 API 与内嵌 SDK，支持围绕会话、工具和插件构建自定义 Agent 界面与自动化流程。 [项目介绍](items/opencode.md)
- <a id="resource-gemini-cli"></a> [Gemini CLI](https://github.com/google-gemini/gemini-cli) — Google 开源的终端 Agent，组合 Gemini 模型、文件与命令工具、项目上下文和会话管理，可通过 Headless 模式接入脚本与自动化流程。 [项目介绍](items/gemini-cli.md)
- <a id="resource-github-copilot"></a> [GitHub Copilot SDK（Copilot CLI）](https://github.com/microsoft/copilot-sdk) — 将 Copilot CLI 的 Agent 执行能力开放给应用的多语言 SDK，支持会话、流式事件、自定义工具和 MCP，复用任务规划与工具执行能力。 [项目介绍](items/github-copilot.md)
- <a id="resource-qwen-code"></a> [Qwen Code](https://github.com/QwenLM/qwen-code) — 阿里 Qwen 团队的开源 Coding Agent，提供本地执行循环、工具与会话管理，可通过非交互 CLI、SDK 和 ACP 接入自动化流程。 [项目介绍](items/qwen-code.md)
- <a id="resource-kimi-code"></a> [Kimi Code CLI](https://github.com/MoonshotAI/kimi-code) — 月之暗面的开源本地 Coding Agent，提供工具执行、子 Agent、非交互命令和 ACP，并通过实验性本地 API 暴露会话控制能力。 [项目介绍](items/kimi-code.md)
- <a id="resource-codebuddy-code"></a> [CodeBuddy Code](https://www.codebuddy.cn/docs/cli/quickstart) — 腾讯的本地 Coding Agent CLI，支持无头执行、会话恢复、MCP 与权限控制，并提供 TypeScript、Python Agent SDK 接入研发自动化。 [项目介绍](items/codebuddy-code.md)
- <a id="resource-zcode"></a> [ZCode](https://github.com/zai-org/ZCode) — 智谱 Z.ai 的开源编程 Agent Harness，提供桌面、Web 与终端入口，公开 Agent CLI 和运行时源码，支持通过插件、MCP 与 Hooks 扩展执行能力。 [项目介绍](items/zcode.md)
- <a id="resource-trae-code-cli"></a> [TraeCode CLI](https://docs.trae.cn/cli_about-trae-code-cli-2) — 字节跳动 TRAE 的本地编程 Agent，支持交互式终端、脚本与 CI 非交互执行，通过 ACP 接入编辑器，并提供会话管理、工具扩展和权限控制。 [项目介绍](items/trae-code-cli.md)
- <a id="resource-muse-code"></a> [Muse Code](https://dev.meta.ai/docs/muse-code) — Meta 面向终端与 CI 的编程 Agent，提供本地执行、审批和沙箱，并通过会话协议及 SDK 支持应用驱动、任务控制与会话恢复。 [项目介绍](items/muse-code.md)
- <a id="resource-meta-muse"></a> [Meta Muse](https://muse.ai/) — Meta 的托管个人 Agent，结合专属云端运行环境、长期记忆、浏览器与连接器，持续推进日常任务，并提供操作审批和活动记录。 [项目介绍](items/meta-muse.md)
- <a id="resource-manus-cue"></a> [Manus Cue](https://cue.im/) — Manus 的个人 Agent 产品。多个 Agent 可在群聊里分工，共享账号记忆，分别设置角色指令。任务可使用云电脑或获准使用的本地 Mac。 [项目介绍](items/manus-cue.md)
- <a id="resource-openai-dots"></a> [OpenAI Dots](https://learn.chatgpt.com/docs/dots) — ChatGPT 中持续处理事务的个人 Agent，结合记忆、云电脑、应用连接与后台任务，在多轮交流之间推进工作，并可委派 ChatGPT Work 或 Codex 执行任务。 [项目介绍](items/openai-dots.md)
- <a id="resource-lightvela"></a> [LightVela](https://lightvela.com/) — 腾讯轻量云团队的托管个人 Agent 产品，在云端持续运行 Hermes Agent，通过网页和聊天软件接收任务，支持长期记忆、技能扩展与定时执行。 [项目介绍](items/lightvela.md)
- <a id="resource-orkas"></a> [Orkas](https://github.com/Orkas-AI/Orkas) — 面向个人和小团队的本地优先桌面 Agent 工作区。Commander 将目标拆解成任务，协调专业 Agent，在会话中汇总进度和产物。 [项目介绍](items/orkas.md)

## Papers

- <a id="resource-react-paper"></a> [ReAct: Synergizing Reasoning and Acting in Language Models](https://arxiv.org/abs/2210.03629)（2023，ICLR）— 将推理、行动和外部反馈交替组织的研究。可用来理解工具结果如何改变下一步决策，以及为何需要观察任务过程。 [论文导读](items/react-paper.md)

## Articles & Documentation

- <a id="resource-long-running-harnesses"></a> [Effective harnesses for long-running agents](https://www.anthropic.com/research/effective-harnesses-for-long-running-agents) — Anthropic 用跨会话软件开发案例说明如何初始化工作区、分解功能、验证进度，并让下一个会话接续任务。 [资料导读](items/long-running-harnesses.md)

<!-- resources:end -->

## 方案总览

- [Agent Runtime 全景：框架、Harness、平台与产品](../notes/agent-runtime-landscape.md) — 汇总开发框架、Coding Agent 执行系统、运行平台与通用 Agent 产品，介绍各方案的定位、特点和接入入口。
- [Agent Harness 全景：用一次代码修改看懂执行循环](../notes/agent-harness.md) — 从一次代码修复理解工具循环、宿主职责和工作交接。
- [长任务恢复：进程重启后，哪一步可以重做](../notes/durable-execution.md) — 用工单回执丢失的例子区分状态恢复与业务结果。

[返回首页](../README.md)
