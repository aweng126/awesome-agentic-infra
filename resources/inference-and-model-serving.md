# Inference & Model Serving

收录与 Agent 模型接入、多轮调用、长上下文和并发请求相关的模型网关、推理引擎与分布式服务资料。

### 方案定位

- **模型访问层**：[LiteLLM](items/litellm.md) 负责接口适配、模型端点路由和调用用量记录；模型计算仍在上游。
- **模型执行层**　[SGLang](items/sglang.md) 与 [vLLM](items/vllm.md) 负责模型推理、缓存与输出约束。需要一边接收语音一边调用工具时，按模型核对 [vLLM-Omni](items/vllm-omni.md) 的实时接口。
- **服务编排层**　[Dynamo](items/dynamo.md) 协调推理引擎、工作进程与缓存。[vLLM-Router](items/vllm-router.md) 在多个模型副本之间分配请求，可以按同一任务的多轮调用安排容量。实际计算交给后端引擎。

选型时应区分端点选择、推理实例选择与模型内部计算，并结合模型、版本和已授权的数据范围验证功能。推理缓存不是跨会话长期记忆；结构化输出也不能代替业务合法性检查。

### 升级前先查哪一张表

更换设备，查[具体权重的测试范围](../notes/inference-serving.md#换了设备哪条处理路径测过)和[加载的设备插件](items/vllm.md#引擎升级后设备插件要重新测什么)。更换托管模型，按应用和区域列出[退役后的备选路径](../notes/inference-serving.md#旧模型退役后回退到哪里)。两种情况都要用相同的输入复查工具参数和最终结果。

### 缓存与分布式服务案例

连续追问同一份文档时，有两种开销可以分别测量。[AWS 的文档检索示例](https://aws.amazon.com/blogs/machine-learning/high-performance-document-and-image-search-using-a-multi-tiered-cache-with-amazon-bedrock-agentcore-and-amazon-elasticache/)按文档内容哈希缓存提取结果，减少重复解析。[SageMaker 上的 SGLang 实验](https://aws.amazon.com/blogs/machine-learning/how-to-use-prompt-caching-for-llms-on-amazon-sagemaker-ai/)则固定系统指令和工具定义，改变用户问题，比较开启和关闭前缀缓存时的延迟。命中 KV 缓存可以省去共享前缀的预填充计算，模型仍需生成输出 Token。多副本部署还要检查请求是否到达持有相应缓存的副本。

多实例模型服务还可以评估共享 KV 缓存层。AWS 的 [ElastiCache 与 LMCache 集成案例](https://aws.amazon.com/blogs/machine-learning/cut-self-hosted-llm-cost-and-latency-with-the-distributed-kv-caching-agent-skill/) 以 vLLM 或 SGLang 为执行引擎，讨论如何用代表性流量比较缓存读取与重复计算的开销。除了首 Token 延迟、缓存命中与容量费用，还需验证模型输出和租户数据隔离。实际支持的硬件、组件版本和配置以对应文档为准。

Cloudflare 将 Infire 定位为研究用参考实现，可用于阅读多 GPU 上的批处理、KV 缓存组织以及独立 Prefill 和 Decode 工作进程的设计。评估这些设计对多轮 Agent 的价值时，除了测量模型吞吐，还应使用合适的请求分布和并发规模验证首 Token 延迟及端到端任务耗时。[Infire 开源说明](https://blog.cloudflare.com/open-sourcing-infire/)

多轮工具任务还要看空档。一批助手同时去跑测试，推理队列暂时变短。等它们陆续返回，原来的模型副本还有多少容量？对照[命中率相近的两次回放](../notes/inference-serving.md#命中率相同为什么排队时间不同)，分别看网关等待、引擎等待与整条请求的耗时。

### 先选一个用户能感知的目标

一名同事上传一份长报告，连续问三个问题。第一问要读完整资料，后两问复用前文。优化时可以分别关心首段文字多久出现、完整答案多久交付、同一时间能处理几位用户，以及得到一份正确答案要花多少资源。几种目标可能对应不同的改动。

```mermaid
flowchart TD
  accTitle: 从一次提问定位模型调用前后的时间
  accDescr: 用户等待时间包括输入整理、服务调度、首个词元和后续生成。如果请求工具，还要加入执行结果并再跑一轮，最后校验展示。
  A[用户提问] --> B[检索并组织输入]
  B --> C[选择端点与等待实例]
  C --> D[处理前缀与生成首个词元]
  D --> E[继续生成]
  E --> F{还需工具吗}
  F -->|是| G[调用工具并加入结果]
  G --> I[带上结果重新组织输入]
  F -->|否| H[校验并展示]
```

### 遇到不同症状怎样查

| 症状 | 先分解的用时 | 对照实验 |
| --- | --- | --- |
| 首次提问很慢 | 文档处理、检索、排队、输入计算 | 固定检索结果，再比较输入长度 |
| 一加扫描件就慢 | 文本分词、视觉编码、传输与排队 | [同一份图文只换最后一页](../notes/agentic-infra-evolution.md#加了图片预填充前就慢了)，记录实际重算的图片数 |
| 开头很快，全文很慢 | 后续生成、输出长度和展示缓冲 | 使用相同格式和答案长度重复测试 |
| 只有并发时变慢 | 排队、实例负载和请求分布 | 逐级增加请求速率，保持输入构成 |
| 账单上升但任务数稳定 | 轮次数、重复前缀与失败重试 | 按完整任务合并模型请求 |

核算容量时，分别数权重、计算次数和每个请求的缓存。以 [vLLM 运行循环解码器](items/vllm.md#存了-78-层权重为什么要执行-106-层)为例，同一组权重可以用两遍，两轮各自需要保留的状态却不相同。

### 读懂一组简单的测量

假设第一段文字在 0.8 秒出现，整段响应耗时 3.8 秒，输出 101 个词元。按首个词元到最后一个词元之间 100 个间隔估算，后续平均每个间隔约 30 毫秒。若传输层一次发送多个词元，客户端看到的分块时间就无法精确还原每个词元的生成时间。测量时同时记录位置和单位。

如果服务还记录了草稿长度，先[核对有多少候选真正写入输出](items/vllm.md#起草七个词元这一轮实际写出几个)。分别测每步耗时和写入数量，才能解释同样的输出为何更快或更慢。

先带一段固定材料进入[推理专题](../notes/inference-serving.md)，调整检索和生成时间观察整体变化。再从 [PagedAttention](items/pagedattention.md) 理解内存组织，或从 [SGLang 论文](items/sglang-paper.md) 了解多次调用之间的复用机会。

延伸阅读 · [技术演进：从 KV 缓存分块到跨请求、跨设备复用](../notes/agentic-infra-evolution.md#推理与模型服务)

<!-- resources:start -->

## Projects & Platforms

- <a id="resource-dynamo"></a> [Dynamo](https://github.com/ai-dynamo/dynamo) — 协调推理引擎的分布式服务框架，提供 prefill/decode 分离、感知 KV cache 的路由和缓存管理，用于多节点推理服务的请求调度。 [项目介绍](items/dynamo.md)
- <a id="resource-litellm"></a> [LiteLLM](https://github.com/BerriAI/litellm) — 多模型服务接入 SDK 与网关，为 Agent 提供统一的模型访问层，支持路由、重试、回退和用量跟踪。 [项目介绍](items/litellm.md)
- <a id="resource-sglang"></a> [SGLang](https://github.com/sgl-project/sglang) — 大语言模型与多模态模型服务框架，支持结构化输出与工具调用，可为 Agent 提供推理服务。配置方式见 [官方文档](https://docs.sglang.io/)。 [项目介绍](items/sglang.md)
- <a id="resource-vllm"></a> [vLLM](https://github.com/vllm-project/vllm) — 大语言模型推理与服务引擎，提供连续批处理、前缀缓存和工具调用解析等能力，可承载 Agent 的多轮模型请求。 [项目介绍](items/vllm.md)
- <a id="resource-vllm-router"></a> [vLLM-Router](https://github.com/vllm-project/router) — 为多个 vLLM 工作进程分配推理请求。可结合前缀缓存与负载选副本，在多轮工具调用之间跟踪同一项任务，并分别调度预填充和解码。 [项目介绍](items/vllm-router.md)
- <a id="resource-vllm-omni"></a> [vLLM-Omni](https://github.com/vllm-project/vllm-omni) — 基于 vLLM 扩展的多模态推理框架，支持语音、图像、视频等输入输出。配合兼容模型，可在持续接收语音的同时向应用发出工具调用。 [项目介绍](items/vllm-omni.md)

## Papers

- <a id="resource-pagedattention"></a> [Efficient Memory Management for Large Language Model Serving with PagedAttention](https://arxiv.org/abs/2309.06180)（2023，SOSP）— 提出 PagedAttention，改进 LLM 服务中的 KV cache 内存管理，讨论长上下文和并发生成的服务端内存开销。 [论文导读](items/pagedattention.md)
- <a id="resource-sglang-paper"></a> [SGLang: Efficient Execution of Structured Language Model Programs](https://arxiv.org/abs/2312.07104)（2024，NeurIPS）— 研究多次生成、并行分支和结构化输出的执行效率，介绍 RadixAttention 的 KV 缓存复用与受约束解码。 [论文导读](items/sglang-paper.md)

<!-- resources:end -->

## 方案总览

- [推理与模型服务：为什么首个 Token 更快，任务却仍然很慢](../notes/inference-serving.md) — 按任务时间线定位推理延迟，设计前缀缓存对照实验。

[返回首页](../README.md)
