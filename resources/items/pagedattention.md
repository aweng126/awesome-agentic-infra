---
name: Efficient Memory Management for Large Language Model Serving with PagedAttention
summary: 提出 PagedAttention，改进 LLM 服务中的 KV cache 内存管理，讨论长上下文和并发生成的服务端内存开销。
type: paper
topic: inference-and-model-serving
aliases: ["PagedAttention"]
keywords: ["SOSP 2023", "KV cache", "内存管理", "LLM Serving", "分页注意力"]
url: https://arxiv.org/abs/2309.06180
anchor: resource-pagedattention
order: 5
publication: 2023，SOSP
reviewedAt: '2026-12-03'
links:
  - label: 官方来源
    url: https://arxiv.org/abs/2309.06180
  - label: vLLM 实现
    url: https://github.com/vllm-project/vllm
---

## 研究问题

客服助手同时服务多位用户时，各条回复的生成长度不同。推理引擎要保存每条活跃序列已计算的键和值（KV cache）。提前预留连续的大块显存会产生碎片，重复保存公共前缀也会占用空间，影响可同时处理的请求数。

## 主要工作

PagedAttention 将序列的 KV cache 分成固定大小的块，并用块表将逻辑顺序映射到物理显存。序列变长时按需分配新块，共享前缀的序列可以复用已有块。论文在 vLLM 中实现并评估了这套机制。[论文](https://arxiv.org/abs/2309.06180)

## 适用场景

沿用寄送偏好的例子，应用从历史记录取出偏好并构造提示词，推理服务随后管理这次生成所需的 KV 块。前一个环节适合检查召回内容的正确性，后一个环节适合在相同模型、硬件和长度分布下比较并发量、吞吐与延迟。[MemGPT 导读](memgpt-towards-llms-as-operating-systems.md)

## 论文与实现

论文发表于 SOSP 2023。对照论文中的解码方式、输入输出长度及延迟约束，有助于判断某项吞吐结果是否适用于自己的服务。实现细节可从 vLLM 项目继续查阅。[论文](https://arxiv.org/abs/2309.06180) · [作者实现](https://github.com/vllm-project/vllm)
