---
name: SGLang
summary: 大语言模型与多模态模型服务框架，支持结构化输出与工具调用，可为 Agent 提供推理服务。配置方式见 [官方文档](https://docs.sglang.io/)。
type: project
topic: inference-and-model-serving
aliases: []
keywords: ["推理引擎", "RadixAttention", "KV cache", "结构化输出", "工具调用", "连续批处理"]
role: inference-engine
delivery: self-hosted
url: https://github.com/sgl-project/sglang
anchor: resource-sglang
order: 3
links:
  - label: 官网
    url: https://www.sglang.io/
  - label: 代码仓库
    url: https://github.com/sgl-project/sglang
  - label: 文档
    url: https://docs.sglang.io/
  - label: 快速开始
    url: https://docs.sglang.io/docs/basic_usage/send_request
  - label: 工具调用配置
    url: https://docs.sglang.io/docs/advanced_features/tool_parser
maintainer: SGLang 社区；项目由 LMSYS 托管
form: 开源大模型与多模态推理服务框架
license: Apache-2.0
updatedAt: '2026-12-14'
reviewedAt: '2026-12-03'
capabilities:
  - id: prefix-cache
    scope: Radix Cache 复用输入前缀对应的计算状态，会话感知模式可按会话保留缓存；不属于持久记忆。
    source: https://docs.sglang.io/docs/advanced_features/session_radix_cache
  - id: structured-output
    scope: 应用可声明 JSON Schema 等生成约束，支持范围因语法后端而异；仍需业务校验。
    source: https://docs.sglang.io/docs/advanced_features/structured_outputs
  - id: prefill-decode-separation
    scope: 提供 Prefill 与 Decode 分离部署，需对齐两侧实例、并行配置、路由和 KV 传输方式。
    source: https://docs.sglang.io/docs/advanced_features/pd_disaggregation
---

## 背景与目标

SGLang 面向大语言模型与多模态模型的推理服务，关注从单机到分布式部署中的请求处理、缓存复用和模型执行。项目由 LMSYS 开源组织托管，提供兼容常见模型生态与 API 的服务能力，可作为 Agent 应用调用模型的后端。[官方概览](https://docs.sglang.io/)

## 核心能力

- **推理与缓存管理**：通过 RadixAttention 复用请求前缀的 KV 缓存，结合连续批处理、分块 Prefill 和并行执行处理模型请求。[项目能力](https://github.com/sgl-project/sglang)
- **结构化输出**：按照 JSON Schema、正则表达式或语法约束组织生成结果，方便应用读取结构化数据。[输出约束](https://docs.sglang.io/docs/advanced_features/structured_outputs)
- **工具调用解析**：针对支持的模型配置相应解析器，把模型生成的工具调用表示转换为接口返回中的调用信息。[Tool Parser](https://docs.sglang.io/docs/advanced_features/tool_parser)

## 核心概念与工作方式

应用向模型服务发送提示词或消息列表，服务加载指定模型，处理输入并生成结果。开发者可以使用兼容 OpenAI 的聊天接口，也可以调用原生生成接口，选择一次性返回或流式接收输出。[请求教程](https://docs.sglang.io/docs/basic_usage/send_request)

缓存机制复用的是模型推理过程中的中间状态。Session-Aware Radix Cache 可按照会话标识优先保留相关缓存，但内存不足时仍可能回收；它不补全对话历史，调用方仍需提交本轮所需上下文。[会话缓存说明](https://docs.sglang.io/docs/advanced_features/session_radix_cache)

工具解析器则负责识别模型输出中的函数名称与参数。应用收到工具调用后，仍需要接入真实工具执行并组织后续请求；Agent 的会话记忆与任务流程可以在调用 SGLang 的上层服务中维护。[工具调用流程](https://docs.sglang.io/docs/advanced_features/tool_parser)

## 使用场景与接入方式

SGLang 适合自建 Agent 模型端点、需要结构化响应的业务服务，以及多个请求共享较长提示词前缀的推理场景。官方当前提供 GPU、TPU、NPU、CPU 与 Apple Silicon 等硬件入口，支持的模型和功能范围由版本与相应配置决定，可以从官方文档选择模型部署方式。[模型与运行环境](https://docs.sglang.io/)

接入时安装对应硬件环境的依赖，指定模型路径启动服务，然后通过 HTTP 或兼容客户端发送请求。若应用需要工具调用，应同时选择模型适用的解析器；需要固定数据结构时，传入输出约束并在应用中处理返回结果。[快速开始](https://docs.sglang.io/docs/basic_usage/send_request)、[结构化输出](https://docs.sglang.io/docs/advanced_features/structured_outputs)

### 同一会话为什么还要发送完整上下文

[会话感知 Radix Cache](https://docs.sglang.io/docs/advanced_features/session_radix_cache)可以在内存压力下优先保留活跃会话引用的 KV。文档说明这是一种软保护，缓存仍可能被淘汰。使用相应实现和启动选项后，应用要在同一会话的各次请求中发送相同的顶层 `session_id`。这个标识只用于缓存引用，应用仍需组织本轮提示词。

用三轮问答检查分工。第一轮提供一份合成的供应合同，第二轮问交货日，第三轮问延期条款。第二、三轮保留需要的合同原文，并让共同前缀稳定。再做两个对照。

- **保留上下文，更换会话标识。** 核对结果和缓存命中。其他前缀复用机制仍可能起作用，不能预先把它当成一次必然的冷请求。
- **保留标识，省略合同。** 检查请求中是否还有能回答问题的证据。若模型仍给出具体日期，追查其他检索来源，单次答对无法证明缓存代替了历史消息。

### 给缺失的信息留一个出口

下面按[结构化输出文档](https://docs.sglang.io/docs/advanced_features/structured_outputs)写出兼容聊天接口的请求片段。假定要判断合同是否写明交货日期，测试资料有“日期明确”“完全未提及”和“扫描不清”三种。片段没有包含模型或消息，实际运行前要确认所用后端支持这些约束。

```json
{
  "response_format": {
    "type": "json_schema",
    "json_schema": {
      "name": "delivery_check",
      "schema": {
        "type": "object",
        "properties": {
          "date_status": {
            "type": "string",
            "enum": ["present", "missing", "unclear"]
          }
        },
        "required": ["date_status"],
        "additionalProperties": false
      }
    }
  }
}
```

先检查能否解析，再逐项对照合同原文。日期存在时保留原文位置，缺失或模糊的材料交由后续核对。这个实验检验结果质量，与会话缓存的延迟试验分开记录。

### 遇到并发长输入时

如果一份长合同到来时，多条正在生成的回复都变慢，可以评估 [Prefill 与 Decode 分离](https://docs.sglang.io/docs/advanced_features/pd_disaggregation)。先固定硬件总量和请求序列，记录两侧队列、传输开销和生成间隔。再与单一部署比较。本页没有进行硬件跑分，[论文里的多模态吞吐](sglang-paper.md)也不能替代本地验证。
