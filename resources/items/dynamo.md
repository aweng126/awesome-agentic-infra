---
name: Dynamo
summary: 协调推理引擎的分布式服务框架，提供 prefill/decode 分离、感知 KV cache 的路由和缓存管理，用于多节点推理服务的请求调度。
type: project
topic: inference-and-model-serving
aliases: ["NVIDIA Dynamo"]
keywords: ["分布式推理", "KV cache", "缓存路由", "Prefill Decode 分离", "NIXL", "KVBM"]
role: inference-orchestration
delivery: self-hosted
url: https://github.com/ai-dynamo/dynamo
anchor: resource-dynamo
order: 1
links:
  - label: 代码仓库
    url: https://github.com/ai-dynamo/dynamo
  - label: 官方文档
    url: https://docs.nvidia.com/dynamo/
  - label: 架构概览
    url: https://docs.nvidia.com/dynamo/latest/knowledge-base/overview
  - label: 快速开始
    url: https://github.com/ai-dynamo/dynamo#quick-start
  - label: 后端能力矩阵
    url: https://docs.nvidia.com/dynamo/latest/reference/compatibility
maintainer: NVIDIA 与 Dynamo 社区
form: 开源分布式模型推理服务框架
license: Apache-2.0
updatedAt: '2026-12-30'
reviewedAt: '2026-12-03'
capabilities:
  - id: prefill-decode-separation
    scope: 在支持的推理后端上协调独立的 Prefill 和 Decode 工作进程池；不直接实现模型计算。
    source: https://docs.nvidia.com/dynamo/latest/knowledge-base/overview
  - id: kv-aware-routing
    scope: 依据可复用的 KV 状态和工作进程负载选择后端，取决于实际后端及部署支持。
    source: https://docs.nvidia.com/dynamo/latest/knowledge-base/concepts/system-architecture/kv-aware-routing
---

## 背景与目标

Dynamo 面向跨 GPU、跨节点部署模型时的请求路由、缓存利用和资源协调需求。它位于 vLLM、SGLang、TensorRT-LLM 等推理引擎之上，将多个执行进程组织成模型服务系统。在 Agent 系统中，它服务于多轮、长上下文和并发模型请求，归入关联的 LLM Serving 基础设施。[项目定位](https://github.com/ai-dynamo/dynamo)

## 核心能力

- **分离式推理**：将处理输入的 Prefill 与生成输出的 Decode 放入独立工作进程池，分别配置和调整资源。[总体架构](https://docs.nvidia.com/dynamo/latest/knowledge-base/overview)
- **感知缓存的路由**：结合工作进程负载与已有 KV 缓存的前缀重合情况，为请求选择执行位置；缓存命中并非唯一决策依据，活跃请求的计算负载也会影响路由。[KV 路由](https://docs.nvidia.com/dynamo/latest/knowledge-base/concepts/system-architecture/kv-aware-routing)
- **后端接入方式**：除 Dynamo Worker 与推理引擎同进程的集成方式外，官方稳定版文档还描述实验性的 Sidecar 模式；后者将服务进程与 Dynamo 组件分离，但尚未具备相同的能力覆盖。[架构概览](https://docs.nvidia.com/dynamo/latest/knowledge-base/overview)
- **缓存与资源协调**：通过 KV 缓存管理、跨进程数据传输和 Planner 等组件连接推理执行与部署控制；具体支持范围取决于所选后端。[能力矩阵](https://docs.nvidia.com/dynamo/latest/reference/compatibility)

## 核心概念与工作方式

Frontend 接收并规范化模型请求，Router 选择工作进程，后端推理引擎执行模型计算。在 Prefill、Decode 分离的部署中，前者生成输入对应的 KV 状态，后者获取状态并继续生成 Token，结果经入口流式返回。[请求路径](https://docs.nvidia.com/dynamo/latest/knowledge-base/concepts/architecture)

运行平面之外，Planner 根据指标提出容量调整目标，Kubernetes Operator 协调集群资源。KV 事件使路由层感知缓存变化，NIXL 等传输组件负责工作进程间的数据移动，KVBM 提供缓存块的复用与分层管理。[组件分工](https://docs.nvidia.com/dynamo/latest/knowledge-base/overview)

## 使用场景与接入方式

适合需要集中管理多个模型执行进程、利用重复上下文，或分别扩展 Prefill 与 Decode 的模型服务平台。上层 Agent 通过模型 API 获取推理结果，工具执行、记忆和任务编排则使用 Agent 侧组件。

官方提供按推理后端组织的容器、安装包和部署示例。可以先启动 Frontend 与一个后端 Worker 验证请求，再扩展为多节点或 Kubernetes 部署。选择配置时，应结合模型、硬件和后端支持矩阵确认缓存、并行与传输功能。[快速开始](https://github.com/ai-dynamo/dynamo#quick-start)、[兼容范围](https://docs.nvidia.com/dynamo/latest/reference/compatibility)

### 为什么有完整缓存的副本也会落选

假设有三个推理工作进程。客户的报告前缀刚刚在甲上算过，但甲还在为多条长回复生成内容。乙只保留了前一部分，丙刚刚启动。要为下一条问题挑选工作进程，先把两类成本列在一起。

| 候选 | 还能复用多少 | 到达时的负载 |
| --- | --- | --- |
| 甲 | 大部分前缀 | 已有多条长回复在生成 |
| 乙 | 报告开头 | 尚有余量 |
| 丙 | 暂无记录 | 空闲 |

根据 [Dynamo 的 KV 感知路由](https://docs.nvidia.com/dynamo/latest/knowledge-base/concepts/system-architecture/kv-aware-routing)，可复用部分能降低预估的输入处理成本，工作进程的活跃负载也参与选择。仅凭表中这些描述不能断言哪一个一定获选。若只按命中率排序，可能把排队时间最长的甲当成最佳选择。

### 设计一次能解释原因的回放

1. 固定模型、引擎、实例类型、推理参数和请求到达间隔。先准备一批共享长报告的短问答，再准备一批互不相关的短问题。
2. 比较仅考虑负载和同时考虑 KV 复用的路由策略。两轮用可比的初始缓存状态，记录每个工作进程收到的请求、复用量、排队和实际生成时间。
3. 在报告组加入几条长输出任务。观察后续短问题是否集中到少数工作进程，分别计算首个 Token 的中位数与高分位延迟，保留最慢请求的路由记录。

如果两种策略看起来完全一样，检查工作进程是否能发布 KV 创建和释放事件、索引是否更新，以及后端未提供事件时配置了何种估算方式。没有可复用输入的对照组可帮助判断差异究竟来自前缀还是负载分布。

还可以改变工具返回的时刻，让第一批请求同时回来。若新任务的排队时间也跟着变化，检查路由层是否考虑了还会继续的会话。试用 [vLLM-Router 的两名额示例](vllm-router.md#等两秒还是立即让出位置)算出谁先等待，再用[相同请求回放](../../notes/inference-serving.md#命中率相同为什么排队时间不同)对照各自的网关和引擎记录。

### 把路由层标在系统图上

[LiteLLM](litellm.md) 的逻辑模型可以映射到多个服务端点。选中一个自建集群后，集群内部还可以根据当前计算和缓存状态分配请求。若使用 [vLLM](vllm.md) 或 [SGLang](sglang.md) 的分离部署，回放还要分别记录 Prefill 队列、KV 传输和 Decode 等待。对照 [Dynamo 架构](https://docs.nvidia.com/dynamo/latest/knowledge-base/overview)核查实际后端，这里没有假定固定的集群规模或收益。
