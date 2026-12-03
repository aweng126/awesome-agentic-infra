# Memory & Context

收录 Agent 记忆管理、上下文存储、数据接入与检索组件，以及相关论文。

<!-- resources:start -->

## Projects & Platforms

- <a id="resource-graphiti"></a> [Graphiti](https://github.com/getzep/graphiti) — 构建和查询随时间变化的上下文图，支持事实有效时间、来源追溯、增量更新和混合检索，为 Agent 组织持续积累的事实、关系与历史交互。 [项目介绍](items/graphiti.md)
- <a id="resource-letta-letta-code"></a> [Letta / Letta Code](https://github.com/letta-ai/letta-code) — 支持持久记忆的 Agent 执行系统，通过基于 Git 的 MemFS 管理长期上下文，支持 Agent 更新记忆、检索历史对话并延续跨会话状态。 [项目介绍](items/letta-letta-code.md)
- <a id="resource-llamaindex-oss"></a> [LlamaIndex OSS](https://github.com/run-llama/llama_index) — 提供数据连接器、索引与检索接口，将外部文档和数据组织为 Agent 可查询的上下文，支持检索器组合及索引存储与重载。 [项目介绍](items/llamaindex-oss.md)
- <a id="resource-mem0"></a> [Mem0](https://github.com/mem0ai/mem0) — 面向 AI 应用的记忆层，支持记忆提取及按用户、Agent 和运行等标识组织信息，通过 API 写入与检索，为后续交互补充历史上下文。 [项目介绍](items/mem0.md)

## Papers

- <a id="resource-memgpt-towards-llms-as-operating-systems"></a> [MemGPT: Towards LLMs as Operating Systems](https://arxiv.org/abs/2310.08560)（2023，arXiv 预印本；2024 年修订）— 借鉴操作系统的分层存储思想，在有限上下文窗口内管理不同层级的记忆，提出虚拟上下文管理、记忆层间数据移动和流程中断机制。 [论文导读](items/memgpt-towards-llms-as-operating-systems.md)

<!-- resources:end -->

## 方案总览

- [Memory & Context 全景：会话、长期记忆与检索](../notes/memory-context-landscape.md) — 了解短期会话、长期记忆、检索和缓存的边界，比较方案及上下文评估问题。

[返回首页](../README.md)
