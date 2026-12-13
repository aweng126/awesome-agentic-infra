# Memory & Context 全景：会话、长期记忆与检索

Agent 不只是一次模型请求。跨轮交互需要知道任务进行到哪里、曾经得到什么信息、当前应该向模型提供什么证据。本篇区分上下文窗口、会话状态、长期记忆、外部知识与推理缓存，并比较 Mem0、Graphiti、Letta Code 和 LlamaIndex OSS 等方案各自承担的职责。

## 上下文不是长期记忆

上下文是模型当次实际接收的信息，例如系统指令、当前用户输入、相关历史消息、工具结果和检索资料。记忆则是一组可以在未来重新获取和使用的数据。将信息持久化，并不意味着每轮都应把它完整放进上下文。

在长任务中，还存在与记忆不同的任务执行状态：例如完成了哪些步骤、正在等待什么结果、哪些产物已经生成。推理服务的 KV cache 又属于另一个层次，它复用注意力计算结果，不负责保存用户事实或任务进度。

| 对象 | 主要用途 | 代表性组件或入口 |
| --- | --- | --- |
| 当前上下文 | 支持本轮模型决策 | Harness、上下文选择和整理逻辑 |
| 会话与任务状态 | 延续一次交互或恢复任务进度 | [LangGraph](../resources/items/langgraph.md) Checkpointer、[Temporal](../resources/items/temporal.md) Workflow |
| 长期记忆 | 跨会话复用偏好、事实、历史经验 | [Mem0](../resources/items/mem0.md)、[Graphiti](../resources/items/graphiti.md)、[Letta Code](../resources/items/letta-letta-code.md) |
| 外部知识 | 从文档和业务资料获取相关证据 | [LlamaIndex OSS](../resources/items/llamaindex-oss.md) |
| KV cache | 减少相同输入前缀的推理计算 | [vLLM](../resources/items/vllm.md)、[SGLang](../resources/items/sglang.md)、[PagedAttention 论文](../resources/items/pagedattention.md) |

这些对象可以共用基础存储设施，但生命周期、访问权限与正确性要求并不相同。一个用户可能拥有多个任务会话；一个任务又可能访问多个知识来源。因而应分别定义所属范围和保存期限。

## 记忆与上下文的协作流程

```mermaid
flowchart TB
    accTitle: 记忆、检索与上下文构建
    accDescr: 当前输入、会话状态、相关长期记忆和知识检索结果汇入上下文构建，经模型和工具执行产生新结果。应用将确认的事实和任务进度分别写入记忆与会话存储。
    Input[用户输入与任务目标]
    Session[会话状态 / 任务检查点]
    Memory[长期记忆]
    Knowledge[文档与外部知识]
    Context[上下文选择与整理]
    Agent[模型与工具执行]
    Result[回复、产物与执行结果]
    Review[判断应保存的数据]
    Input --> Context
    Session --> Context
    Memory --> Context
    Knowledge --> Context
    Context --> Agent --> Result --> Review
    Review --> Session
    Review --> Memory
```

这是概念性关系图，不要求所有应用都部署全部组件。典型读取环节选择与当前任务相关的信息，结合来源、时效和权限构造上下文；写入环节则判断哪些是需要跨会话保留的事实，哪些仅应存在于当前执行历史中。

[MemGPT 论文](https://arxiv.org/abs/2310.08560) 借鉴操作系统的分层存储思想，通过不同记忆层之间的数据移动在有限上下文中组织更大范围的信息，并使用中断协调控制流。它提供理解上下文管理的研究背景，但不能直接代表今天所有记忆产品的实现。

## 四种代表性方案

| 方案 | 主要处理对象 | 核心抽象与读取方式 | 交付形态 |
| --- | --- | --- | --- |
| [Mem0](../resources/items/mem0.md) | 对话提取的事实、偏好等记忆 | 按用户、Agent、运行等标识组织；搜索相关记忆 | 开源库、自托管服务、托管平台 |
| [Graphiti](../resources/items/graphiti.md) | 持续变化的实体、关系及事实 | Episode、实体和时序关系；语义、全文、时间与图结构查询 | 开源框架，Zep 为独立托管产品 |
| [Letta Code](../resources/items/letta-letta-code.md) | Agent 的持久上下文、工作知识及历史会话 | MemFS 用文件与 Git 历史组织记忆；常用内容随轮加载、其他内容按需读取 | 开源 Harness，支持本地与云端模式 |
| [LlamaIndex OSS](../resources/items/llamaindex-oss.md) | 文档、数据库等外部知识 | 数据连接、索引、检索器、查询引擎 | 开源框架；文档处理产品另有交付方式 |

这四类方案可互补，不是同一种存储后端的替代品。例如 Mem0 提供可独立调用的记忆层，而 Letta 同时包含 Agent 执行组件；LlamaIndex 的重点是连接资料、构建索引和查询链路，Graphiti 则专注于会变化的事实和关系。

具体资料：

- [Mem0 开源版](https://docs.mem0.ai/open-source/overview)：库模式和自托管服务可分别配置模型、嵌入和存储；托管版的运维责任不同。
- [Graphiti 概念文档](https://help.getzep.com/graphiti/getting-started/overview)：了解时序图、事实变化及与 Zep 的产品边界。
- [Letta MemFS](https://docs.letta.com/concepts/memfs)：了解长期记忆在文件树中的布局、Git 版本历史和上下文加载方式。
- [LlamaIndex 核心概念](https://developers.llamaindex.ai/python/framework/getting_started/concepts/)：从外部数据的读取、索引、查询与持久化入手。

## 记忆生命周期：保存、读取、更新、删除

记忆是否有用，不只取决于存储是否足够大；还取决于信息是否准确、有权限、及时且能被重新找到。

| 环节 | 需要解决的问题 | 评估要点 |
| --- | --- | --- |
| 写入 | 哪类信息值得保留？来源和所属用户是什么？ | 区分事实、推测与临时消息；避免保存不必要的敏感信息 |
| 索引与组织 | 用文件、向量、关键词、图关系还是组合方式？ | 支持数据范围、更新成本和查询要求 |
| 读取与整理 | 哪些内容与本次任务有关？ | 检索相关性、来源、时效性、上下文预算 |
| 更新与冲突 | 用户纠正偏好或业务数据发生变化怎么办？ | 明确当前与历史事实，防止旧记录覆盖新信息 |
| 删除与保留 | 用户或组织要求删除信息时影响哪些存储？ | 核对索引、副本、历史版本和备份的实际保留策略 |

对于包含用户数据的应用，应由服务端确定读取和写入范围，不把模型生成内容当作身份或授权依据。外部文档与历史记录可能包含不准确或不可信的内容，因此检索到信息也不代表可以将其直接作为操作指令。

AWS 的 [AgentCore Memory 跨 Agent 示例](https://aws.amazon.com/blogs/machine-learning/cross-agent-semantic-memory-with-amazon-bedrock-agentcore/) 使用统一的用户标识区分不同会话，并以命名空间组织跨 Agent 共享的事实、偏好与摘要。记忆从事件中异步提取，接入时应测试新增事实何时可检索，以及用户更正、删除或权限变化是否反映在所有读取方；命名空间的逻辑组织不代替服务端授权。该案例是独立的托管 Memory 能力，不等同于 Runtime 会话存储。

同一用户也可能在不同客户的工作区之间切换。[Databox 的 Genie](https://aws.amazon.com/blogs/machine-learning/how-databox-built-personalization-into-genie-with-amazon-bedrock-agentcore-memory/)按工作区和用户划分记忆，每次读取和删除时由应用检查归属。用户选择清空时，应用同时删除提取出的记忆和对应的原始对话事件。验证这类功能时，可以切换工作区查询同一偏好，再检查清空后旧事件是否会让偏好重新出现。

企业知识的更新也有独立的生命周期。LangChain 分享的知识维护实践将工作流程、稳定的业务定义与获取实时数据的指引分别维护。以收入报表为例，计算口径适合存入知识库，具体数值则应从当前的权威数据源读取。执行任务时发现字段变化或旧规则可上报待核验的修订建议，经核对一手资料、权限和版本后再更新共享知识。[LangChain 知识维护实践](https://www.langchain.com/blog/knowledge-factory)

## 如何构建上下文评估清单

上下文预算包括指令、对话、记忆、检索内容及工具结果。应用可以先定义必要信息与优先级，再验证长任务是否会遗漏关键约束。调用模型的输入长度和 KV cache 命中率有助于观察推理成本，但不能替代答案正确性或任务成功率评估。

| 评估维度 | 示例验证场景 |
| --- | --- |
| 跨会话连续性 | 在两个独立对话中核对同一项经用户确认的偏好 |
| 事实时效 | 用户更新偏好后，新会话是否采用正确版本 |
| 来源与正确性 | 对文档问答，能否关联实际资料并区分无法确认的信息 |
| 权限与删除 | 不同用户是否只能读取授权范围，删除后是否不再被检索 |
| 执行恢复 | 工具暂时失败后，是否能继续正确步骤而不重复已完成操作 |
| 资源开销 | 记录检索耗时、上下文大小、模型用量及任务表现 |

这些维度是选型和验收时可用的问题清单，不是对上表项目的实测结论。观测与评估的项目入口见 [可观测性与评估](../resources/observability-and-evaluation.md)。

## 按任务需求选择阅读路径

- **常见业务知识问答**：先看 LlamaIndex 的数据接入与检索链路，明确知识库与用户记忆的边界。
- **跨会话复用用户偏好**：先看 Mem0 的独立记忆接口，也可比较平台提供的托管记忆组件。
- **涉及关系和历史变化的业务事实**：了解 Graphiti 的时序图谱与事实更新能力，再评估领域建模和数据维护成本。
- **需要可持续使用的 Agent 本体**：研究 Letta 的记忆文件与执行方式，并核对本地和云端的状态归属。
- **需要准确恢复正在执行的任务**：从 LangGraph 的检查点或 Temporal 的持久执行了解恢复机制，配合独立记忆层与沙箱状态管理。

## 继续阅读

- [记忆与上下文资源](../resources/memory-and-context.md)：完整项目介绍和论文入口。
- [Sandbox & Execution 全景](sandbox-execution-landscape.md)：文件、执行状态与环境快照。
- [Agent Runtime 全景](agent-runtime-landscape.md)：框架、Harness 与应用状态分工。
- [推理与模型服务](../resources/inference-and-model-serving.md)：区分业务记忆与模型推理缓存。

[返回资源导览](README.md) · [返回首页](../README.md)
