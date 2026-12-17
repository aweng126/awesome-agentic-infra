# 资源导览

从领域划分了解主题，从方案全景查找项目。各类资源也可通过 [主题索引](../README.md#topics) 浏览。

想直接动手，可以按 [Python](https://blog.kingwen.cn/awesome-agentic-infra/notes/?tool=python#local-examples)、[Node.js](https://blog.kingwen.cn/awesome-agentic-infra/notes/?tool=node#local-examples) 或[其他工具](https://blog.kingwen.cn/awesome-agentic-infra/notes/?tool=other#local-examples)选择本地实验。无需模型密钥，工具和安装要求见各实验正文。

| 导览 | 内容 |
| --- | --- |
| [Agentic Infra 领域导览](agentic-infra-overview.md) | 了解 Agentic、Serving 与 Training 的职责、七个主要主题及关联基础设施 |
| [Agentic Infra 参考架构：组件关系、典型场景与选型路径](agentic-infra-reference-architecture.md) | 用四类业务场景串联各主题，提供概念速查、组件职责与选型顺序 |
| [技术演进脉络：从模型调用到可核验的任务交付](agentic-infra-evolution.md) | 沿[演进图](agentic-infra-evolution.md#架构演进图)分析六个阶段，按[技术路线](agentic-infra-evolution.md#八条技术路线)找解决方法，按[年份与主题](https://blog.kingwen.cn/awesome-agentic-infra/notes/agentic-infra-evolution/#timeline)对照论文、协议和工程案例。[复核退款账本](https://blog.kingwen.cn/awesome-agentic-infra/notes/agentic-infra-evolution/#exercise) |
| [Agent Runtime 全景：框架、Harness、平台与产品](agent-runtime-landscape.md) | 汇总开发框架、Coding Agent 执行系统、运行平台与通用 Agent 产品，介绍定位、特点和接入入口 |
| [Agent Harness 全景：用一次代码修改看懂执行循环](agent-harness.md) | 从一次代码修复理解工具循环、宿主职责和工作交接。 |
| [Sandbox & Execution 全景：隔离底座、执行服务与状态管理](sandbox-execution-landscape.md) | 区分隔离、编排、执行服务与环境状态，按场景查阅代表方案 |
| [Memory & Context 全景：会话、长期记忆与检索](memory-context-landscape.md) | 区分上下文、执行状态、长期记忆与外部知识，比较代表性方案及评估维度 |
| [文档问答：检索命中了，为什么引用还会错](retrieval-evaluation.md) | 用四道题区分检索命中、引用支持和证据不足，再核对六条预设回答。 |
| [工具与协议：调用一个工具，还是委派一项任务](tools-protocols.md) | 沿订单周报对照 MCP 工具接入与 A2A 任务委派，检查[两份报告的进度与版本](../resources/items/a2a.md#实验让两份报告各归其位)。 |
| [Managed Agent Runtime 全景：托管边界、会话与应用上线](managed-agent-runtime-landscape.md) | 比较自带代码、托管 Harness 与综合构建平台，明确会话与执行责任 |
| [部署与调度：多开几个执行槽，积压能快多少](deployment-capacity.md) | 从到达率和实际吞吐反推并行度，比较启动时间与下游限额。[积压演练](https://blog.kingwen.cn/awesome-agentic-infra/notes/deployment-capacity/#exercise) |
| [推理与模型服务：为什么首个 Token 更快，任务却仍然很慢](inference-serving.md) | 按任务时间线定位推理延迟，设计前缀缓存对照实验。[耗时实验](https://blog.kingwen.cn/awesome-agentic-infra/notes/inference-serving/#exercise) |
| [长任务恢复：进程重启后，哪一步可以重做](durable-execution.md) | 用工单回执丢失的例子区分状态恢复与业务结果。[交互演练](https://blog.kingwen.cn/awesome-agentic-infra/notes/durable-execution/#exercise) |
| [Observability & Evaluation 全景：执行追踪、任务评估与持续改进](observability-evaluation-landscape.md) | 区分遥测规范、插桩、观测平台与研究基准。[重复试验演练](https://blog.kingwen.cn/awesome-agentic-infra/notes/observability-evaluation-landscape/#exercise) |
| [安全与治理：把一次委派拆成可核验的授权决定](security-governance.md) | 沿报销汇总流程核对委派、授权、审批和业务回执。 |

[返回首页](../README.md)
