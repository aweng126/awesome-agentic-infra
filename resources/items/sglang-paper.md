---
name: "SGLang: Efficient Execution of Structured Language Model Programs"
summary: 研究多次生成、并行分支和结构化输出的执行效率，介绍 RadixAttention 的 KV 缓存复用与受约束解码。
type: paper
topic: inference-and-model-serving
aliases: [RadixAttention]
keywords: [前缀缓存, 并行生成, 结构化输出, KV cache]
url: https://arxiv.org/abs/2312.07104
anchor: resource-sglang-paper
order: 6
publication: 2024，NeurIPS
reviewedAt: '2026-12-14'
updatedAt: '2026-12-14'
links:
  - label: 作者论文
    url: https://arxiv.org/abs/2312.07104
  - label: 会议论文
    url: https://proceedings.neurips.cc/paper_files/paper/2024/hash/724be4472168f31ba1c9ac630f15dec8-Abstract-Conference.html
---

## 研究问题

同一份长报告需要分别提取日期、参与方和风险项。三个请求共享大段输入，输出格式各不相同。服务端如何避免反复处理相同文本，同时让调用方方便地表达这些分支？

## 主要工作

[作者论文](https://arxiv.org/abs/2312.07104)把问题分成两层。前端表达生成操作和并行控制，运行时通过 RadixAttention 复用 KV 缓存，并用压缩的有限状态机加速结构化输出解码。

## 适用场景

可用批量文档抽取做对照实验。固定模型、报告内容和三种输出要求，将公共报告放在请求前部或放在不同指令之后，记录可复用前缀长度、首个 Token 延迟及三项全部完成的耗时。两组都要核对字段正确率，避免把格式通过率当成内容准确率。

## 论文与实现

[NeurIPS 2024 论文](https://proceedings.neurips.cc/paper_files/paper/2024/hash/724be4472168f31ba1c9ac630f15dec8-Abstract-Conference.html)描述了当时的系统与实验。现行接口和支持范围请另查 [SGLang 项目](sglang.md)。若关注 KV 缓存的物理内存组织，可接着读 [PagedAttention](pagedattention.md)。
