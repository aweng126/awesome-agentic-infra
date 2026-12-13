# Inference & Model Serving

收录与 Agent 模型接入、多轮调用、长上下文和并发请求相关的模型网关、推理引擎与分布式服务资料。

**方案定位**

- **模型访问层**：[LiteLLM](items/litellm.md) 负责接口适配、模型端点路由和调用用量记录；模型计算仍在上游。
- **模型执行层**：[SGLang](items/sglang.md) 与 [vLLM](items/vllm.md) 负责模型推理、缓存与输出约束。
- **服务编排层**：[Dynamo](items/dynamo.md) 协调已接入的推理引擎、工作进程、请求与缓存，不是独立的模型执行引擎。

选型时应区分端点选择、推理实例选择与模型内部计算，并结合模型、版本和已授权的数据范围验证功能。推理缓存不是跨会话长期记忆；结构化输出也不能代替业务合法性检查。

连续追问同一份文档时，有两种开销可以分别测量。[AWS 的文档检索示例](https://aws.amazon.com/blogs/machine-learning/high-performance-document-and-image-search-using-a-multi-tiered-cache-with-amazon-bedrock-agentcore-and-amazon-elasticache/)按文档内容哈希缓存提取结果，减少重复解析。[SageMaker 上的 SGLang 实验](https://aws.amazon.com/blogs/machine-learning/how-to-use-prompt-caching-for-llms-on-amazon-sagemaker-ai/)则固定系统指令和工具定义，改变用户问题，比较开启和关闭前缀缓存时的延迟。命中 KV 缓存可以省去共享前缀的预填充计算，模型仍需生成输出 Token。多副本部署还要检查请求是否到达持有相应缓存的副本。

多实例模型服务还可以评估共享 KV 缓存层。AWS 的 [ElastiCache 与 LMCache 集成案例](https://aws.amazon.com/blogs/machine-learning/cut-self-hosted-llm-cost-and-latency-with-the-distributed-kv-caching-agent-skill/) 以 vLLM 或 SGLang 为执行引擎，讨论如何用代表性流量比较缓存读取与重复计算的开销。除了首 Token 延迟、缓存命中与容量费用，还需验证模型输出和租户数据隔离。实际支持的硬件、组件版本和配置以对应文档为准。

Cloudflare 将 Infire 定位为研究用参考实现，可用于阅读多 GPU 上的批处理、KV 缓存组织以及独立 Prefill 和 Decode 工作进程的设计。评估这些设计对多轮 Agent 的价值时，除了测量模型吞吐，还应使用合适的请求分布和并发规模验证首 Token 延迟及端到端任务耗时。[Infire 开源说明](https://blog.cloudflare.com/open-sourcing-infire/)

<!-- resources:start -->

## Projects & Platforms

- <a id="resource-dynamo"></a> [Dynamo](https://github.com/ai-dynamo/dynamo) — 协调推理引擎的分布式服务框架，提供 prefill/decode 分离、感知 KV cache 的路由和缓存管理，用于多节点推理服务的请求调度。 [项目介绍](items/dynamo.md)
- <a id="resource-litellm"></a> [LiteLLM](https://github.com/BerriAI/litellm) — 多模型服务接入 SDK 与网关，为 Agent 提供统一的模型访问层，支持路由、重试、回退和用量跟踪。 [项目介绍](items/litellm.md)
- <a id="resource-sglang"></a> [SGLang](https://github.com/sgl-project/sglang) — 大语言模型与多模态模型服务框架，支持结构化输出与工具调用，可为 Agent 提供推理服务。配置方式见 [官方文档](https://docs.sglang.io/)。 [项目介绍](items/sglang.md)
- <a id="resource-vllm"></a> [vLLM](https://github.com/vllm-project/vllm) — 大语言模型推理与服务引擎，提供连续批处理、前缀缓存和工具调用解析等能力，可承载 Agent 的多轮模型请求。 [项目介绍](items/vllm.md)

## Papers

- <a id="resource-pagedattention"></a> [Efficient Memory Management for Large Language Model Serving with PagedAttention](https://arxiv.org/abs/2309.06180)（2023，SOSP）— 提出 PagedAttention，改进 LLM 服务中的 KV cache 内存管理，讨论长上下文和并发生成的服务端内存开销。 [论文导读](items/pagedattention.md)
- <a id="resource-sglang-paper"></a> [SGLang: Efficient Execution of Structured Language Model Programs](https://arxiv.org/abs/2312.07104)（2024，NeurIPS）— 研究多次生成、并行分支和结构化输出的执行效率，介绍 RadixAttention 的 KV 缓存复用与受约束解码。 [论文导读](items/sglang-paper.md)

<!-- resources:end -->

## 方案总览

- [推理与模型服务：为什么首个 Token 更快，任务却仍然很慢](../notes/inference-serving.md) — 按任务时间线定位推理延迟，设计前缀缓存对照实验。

[返回首页](../README.md)
