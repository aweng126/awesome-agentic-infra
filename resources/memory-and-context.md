# Memory & Context

收录 Agent 记忆管理、上下文存储、数据接入与检索组件，以及相关论文。

### 为什么助手记得旧地址

周一用户说“下周改寄办公室”，周二又改成“这次仍然寄家里”。周三助手需要生成本次订单摘要。它可能依然取到第一句话，也可能正确选取新地址，却把一次例外记成永久偏好。诊断时分别查看来源、时间范围、检索结果和实际发给模型的材料。

### 六类信息的区别

| 概念 | 在这次任务中保存什么 | 什么时候失效 |
| --- | --- | --- |
| 上下文窗口 | 本次模型调用实际读到的指令和证据 | 请求结束后由宿主决定下轮携带哪些信息 |
| 会话状态 | 已确认的订单、当前追问和待处理事项 | 会话结束或进入新的业务任务 |
| 工作记忆 | 本轮临时比较的两个地址、未决冲突 | 选择已完成或根据新证据重算 |
| 长期记忆 | 允许跨任务使用的稳定偏好 | 用户更正、撤回或到期 |
| 外部检索 | 按当前权限查到的订单与配送规则 | 数据版本、权限或业务状态变化 |
| KV 缓存 | 可复用的模型计算中间结果 | 取决于模型服务与请求前缀等条件 |

这些词描述的是用途。一个数据库可以保存多类记录，但每条记录的使用范围和更新行为仍需单独界定。订单的最终地址应以有权确认的业务记录为准。历史偏好可以减少追问，不能单独决定本次寄送。

### 一条信息如何进入上下文

```mermaid
flowchart TD
  accTitle: 从用户更正到下一轮上下文的读写过程
  accDescr: 更正可能只作用于一笔订单，也可能形成有期限的长期偏好。下次使用时，将候选记录与现行业务规则对照，再决定采用或澄清。
  A[收到地址更正] --> B{适用范围}
  B -->|只改本次| C[订单与会话状态]
  B -->|允许跨次使用| D[有来源和期限的偏好]
  C --> E[按当前任务读取候选]
  D --> E
  F[业务记录与规则] --> E
  E --> G[核对权限、时效和冲突]
  G --> H[组装本轮上下文或提出澄清]
```

在写入时先保留来源和范围。读取时先限制组织、用户和任务，再用关键词、语义或关系召回候选。排序之后仍有冲突时，把不确定之处变成明确的问题。模型输入空间有限，优先保留影响本次决定的信息和可重新读取的引用。

### 按问题找资料

- 任务重启后不知道下一步做什么，先看 [LangGraph 的检查点](items/langgraph.md)和[长任务恢复](../notes/durable-execution.md)。
- 希望下次会话仍能用到稳定偏好，比较 [Mem0](items/mem0.md) 的记忆管理和 [Letta](items/letta-letta-code.md) 的有状态 Agent。
- 团队文档很多却找不到相关段落，先检查 [LlamaIndex](items/llamaindex-oss.md) 的资料接入和检索流程。追踪关系随时间变化时再看 [Graphiti](items/graphiti.md)。
- 想降低重复长输入的计算开销，去看[推理与模型服务](inference-and-model-serving.md)。要理解有限窗口内如何搬移资料，读 [MemGPT 论文](items/memgpt-towards-llms-as-operating-systems.md)。
- 查到的片段似乎相关，引用却对不上，先用 [RAG 原论文](items/rag-paper.md)区分检索与生成，再核对模型实际读取了哪些内容。

有些经验最终会变成工作区中的操作步骤。用[从技能草稿到安装的案例](items/qwen-code.md#工作区技能从哪里来)区分三个动作。保存偏好、部署一份可复用的操作说明、批准一次执行，各自需要独立的依据。

即使连续三次都把文档交给同一位同事，下一次也可能遇到临时代班。先用[改派记录、草稿与安装版本](../notes/memory-context-landscape.md#同事总把任务转给我能写成团队规则吗)检查经验适用于哪些任务。

### 如何验证更正确实生效

构造同一用户的旧偏好、本次例外、取消例外、完全撤回四个时点。每次同时检查持久记录、候选集合、送入模型的最终片段和生成结果。再换一个测试用户，确认不会看到前一个人的记录。如果答案错误，找到最早出现偏差的环节再修改。更详细的样例设计见[记忆与上下文全景](../notes/memory-context-landscape.md)。

如果更正是在后台整理期间到达的，还要检查旧任务有没有清空后来写入的记录。按[三次读写的地址变更记录](../notes/memory-context-landscape.md#整理记忆时用户又改了地址)复测写入、清理和失败重跑。

延伸阅读 · [技术演进：从找得到文档到分得清哪一版仍有效](../notes/agentic-infra-evolution.md#记忆与上下文)

<!-- resources:start -->

## Projects & Platforms

- <a id="resource-graphiti"></a> [Graphiti](https://github.com/getzep/graphiti) — 构建和查询随时间变化的上下文图，支持事实有效时间、来源追溯、增量更新和混合检索，为 Agent 组织持续积累的事实、关系与历史交互。 [项目介绍](items/graphiti.md)
- <a id="resource-letta-letta-code"></a> [Letta / Letta Code](https://github.com/letta-ai/letta-code) — 支持持久记忆的 Agent 执行系统，通过基于 Git 的 MemFS 管理长期上下文，支持 Agent 更新记忆、检索历史对话并延续跨会话状态。 [项目介绍](items/letta-letta-code.md)
- <a id="resource-llamaindex-oss"></a> [LlamaIndex OSS](https://github.com/run-llama/llama_index) — 提供数据连接器、索引与检索接口，将外部文档和数据组织为 Agent 可查询的上下文，支持检索器组合及索引存储与重载。 [项目介绍](items/llamaindex-oss.md)
- <a id="resource-mem0"></a> [Mem0](https://github.com/mem0ai/mem0) — 面向 AI 应用的记忆层，支持记忆提取及按用户、Agent 和运行等标识组织信息，通过 API 写入与检索，为后续交互补充历史上下文。 [项目介绍](items/mem0.md)

## Papers

- <a id="resource-memgpt-towards-llms-as-operating-systems"></a> [MemGPT: Towards LLMs as Operating Systems](https://arxiv.org/abs/2310.08560)（2023，arXiv 预印本；2024 年修订）— 借鉴操作系统的分层存储思想，在有限上下文窗口内管理不同层级的记忆，提出虚拟上下文管理、记忆层间数据移动和流程中断机制。 [论文导读](items/memgpt-towards-llms-as-operating-systems.md)
- <a id="resource-rag-paper"></a> [Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks](https://arxiv.org/abs/2005.11401)（2020，NeurIPS；2021 年修订）— 将外部文档检索和文本生成联合训练，比较整段回答与逐个 Token 使用检索证据的两种方法。可用来理解答案正确与出处可靠之间的差距。 [论文导读](items/rag-paper.md)

<!-- resources:end -->

## 方案总览

- [Memory & Context 全景：会话、长期记忆与检索](../notes/memory-context-landscape.md) — 了解短期会话、长期记忆、检索和缓存的边界，比较方案及上下文评估问题。
- [文档问答：检索命中了，为什么引用还会错](../notes/retrieval-evaluation.md) — 用一组新旧条款检查候选、模型输入、答案和出处。

[返回首页](../README.md)
