---
name: OpenTelemetry GenAI Semantic Conventions
summary: 为生成式 AI 遥测定义共享的语义约定，统一表达模型、Agent 和工具调用的观测数据。具体字段的稳定性状态见对应规范。
type: spec
topic: observability-and-evaluation
aliases: ["OTel GenAI", "OpenTelemetry GenAI", "GenAI SemConv"]
keywords: ["语义约定", "遥测规范", "Trace", "Span", "gen_ai", "模型调用", "工具执行"]
url: https://github.com/open-telemetry/semantic-conventions-genai
anchor: resource-opentelemetry-genai-semantic-conventions
order: 6
updatedAt: '2026-12-14'
reviewedAt: '2026-12-14'
links:
  - label: 规范仓库
    url: https://github.com/open-telemetry/semantic-conventions-genai
  - label: 文档目录
    url: https://github.com/open-telemetry/semantic-conventions-genai/blob/main/docs/gen-ai/README.md
  - label: Agent 调用
    url: https://github.com/open-telemetry/semantic-conventions-genai/blob/main/docs/gen-ai/gen-ai-agent-spans.md
  - label: 工具调用
    url: https://github.com/open-telemetry/semantic-conventions-genai/blob/main/docs/gen-ai/execute-tool.md
  - label: 模型调用
    url: https://github.com/open-telemetry/semantic-conventions-genai/blob/main/docs/gen-ai/client-inference.md
---

## 用途与范围

OpenTelemetry GenAI Semantic Conventions 为模型、Agent、工具与 MCP 操作定义遥测数据的共同表达方式。它约定哪些操作应记录、字段如何命名及各字段的含义，帮助插桩组件和观测后端理解同一类数据。规范由独立的 GenAI 仓库维护。[规范仓库](https://github.com/open-telemetry/semantic-conventions-genai) · [范围说明](https://github.com/open-telemetry/semantic-conventions-genai/blob/main/docs/README.md)

## 关键概念

- **Span**：描述一次操作及其上下文，规范分别定义模型调用、Agent 调用、工作流和工具执行等操作。
- **属性**：通过 `gen_ai.operation.name`、`gen_ai.request.model` 等字段描述操作名称、模型及相关信息，让不同实现能够使用共同含义。[Agent Span](https://github.com/open-telemetry/semantic-conventions-genai/blob/main/docs/gen-ai/gen-ai-agent-spans.md)
- **指标与事件**：为调用耗时、Token 用量、输入输出等遥测提供相应定义，与执行追踪一起组织观测数据。[信号目录](https://github.com/open-telemetry/semantic-conventions-genai/blob/main/docs/gen-ai/README.md)

## 基本交互与相关实现

在模型或工具调用发生时，应用侧插桩记录对应 Span 和属性，再通过 OpenTelemetry 组件导出，由后端存储与展示。语义约定提供数据表达规则，采集、传输与可视化由实际接入的组件承担。[模型调用约定](https://github.com/open-telemetry/semantic-conventions-genai/blob/main/docs/gen-ai/client-inference.md)

本站的 [OpenLLMetry](openllmetry.md) 介绍了插桩与导出组件，[Langfuse](langfuse.md) 和 [Phoenix](phoenix.md) 介绍了可接收 OpenTelemetry 数据的观测平台。阅读这些实现时，可对照其具体字段与支持范围理解数据如何衔接。

### 沿一次查询检查四条记录

以订单助手为例，模型先生成调用参数，工具查出净额，再由模型解释结果。本例用本地应用的一个父 Span 串起三个顺序执行的子 Span。时间来自虚构的测试数据，单位为毫秒。下表是便于人工检查的投影，省略 Trace ID 和大部分属性。

| 操作 | 起止时间 | 观察结果 |
| --- | --- | --- |
| 整体处理 | 0–1,000 | 父操作完成 |
| 第一次模型推理 | 30–330 | 生成工具参数 |
| 执行 `orders_total` | 350–510 | 返回净额 8,000 分 |
| 第二次模型推理 | 600–940 | 输出说明 |

三个子操作合计 800 毫秒，父操作还包含 200 毫秒的间隔。把父子耗时相加会得到 1,800 毫秒，超过用户等待时间。并发查询还要看时间段是否重叠。实际插桩可能多出网关或重试层，先还原父子关系，再决定在哪一层计数。

### 把字段放回它描述的操作

下例节选第二次模型调用的一组属性。以 [GenAI 客户端推理约定](https://github.com/open-telemetry/semantic-conventions-genai/blob/main/docs/gen-ai/client-inference.md)为准，输入总量包含从提供方缓存读出的 Token。假定服务已按这套口径报告数据，两个输入字段就有包含关系。

```json
{
  "gen_ai.operation.name": "chat",
  "gen_ai.usage.input_tokens": 800,
  "gen_ai.usage.cache_read.input_tokens": 500,
  "gen_ai.usage.output_tokens": 65
}
```

本次输入共 800 个 Token，其中 500 个命中缓存。做用量统计时不要再加一次 500。要算费用还需知道该模型如何计价。如果提供方没有返回命中数量，保留未知值，避免把未知记成零命中。

### 为什么同一个工具有两个编号

在上面的 350–510 毫秒里，假设模型生成了一次 `orders_total` 调用，宿主通过 MCP 发出[订单查询](mcp.md#同一笔订单查询新版怎样发送)。在工具执行的 Span 上，可能同时看到以下三个属性。

```json
{
  "gen_ai.tool.name": "orders_total",
  "gen_ai.tool.call.id": "call_A",
  "jsonrpc.request.id": "18"
}
```

按[工具执行约定](https://github.com/open-telemetry/semantic-conventions-genai/blob/main/docs/gen-ai/execute-tool.md)，仅在模型或提供方给出调用编号时才记录 `gen_ai.tool.call.id`。模型和提供方都没有给编号时，省略这个字段。

按 [MCP 客户端约定](https://github.com/open-telemetry/semantic-conventions-genai/blob/main/docs/gen-ai/mcp.md#client)，`jsonrpc.request.id` 记录请求编号的字符串形式，原消息中的数字 `18` 在这里写成 `"18"`。

假设把这次只读查询改成超时演练，宿主沿用 `call_A`，重试时发出请求 `19`。此时模型提出过一次工具调用，客户端发了两次请求，服务端实际完成几次还得查执行记录。

同一次发送也可能同时被框架和协议库观察到。MCP 插桩若能可靠识别外层已经追踪本次工具执行，规范建议把协议属性补到已有 Span 上，避免重复创建。

[Trace ID 和 Span ID](https://opentelemetry.io/docs/specs/otel/trace/api/)帮助定位一次追踪和其中的操作。要回答“哪份报告可以交付”，还需要核对[财务调查的任务和版本](../../notes/tools-protocols.md#把一次查询和两份报告对上)。

### 迁移插桩库前保留一个样本

1. 固定一份没有客户信息的订单结果，分别导出一次成功查询和一次工具超时。记录使用的规范版本、插桩包版本和导出配置。
2. 在采集端核对父子关系、操作名、工具名、用量和错误，再到后端检查同一条 Trace。若采集端正确而页面缺字段，逐段检查转换规则与索引映射。
3. 保留超时后的重试记录，核对工具实际执行次数。再看最终报告是否正确，这一项留给[业务评估](../../notes/observability-evaluation-landscape.md)。

本文按 [GenAI 文档目录](https://github.com/open-telemetry/semantic-conventions-genai/blob/main/docs/gen-ai/README.md)的开发中约定说明。升级后需重新检查字段要求。即使没有记录原始提示词、参数和工具结果，也应能从时间和操作关联定位哪一步超时。

## 阅读与接入

从信号目录找到需要记录的模型、Agent 或工具操作，再查看属性要求及所用插桩库的支持情况。当前 GenAI 规范总览及 Agent Span 文档标为 Development；接入时需对齐所用版本和字段定义。输入输出内容等可选数据按相应规范及应用配置采集。[文档目录](https://github.com/open-telemetry/semantic-conventions-genai/blob/main/docs/gen-ai/README.md) · [模型字段定义](https://github.com/open-telemetry/semantic-conventions-genai/blob/main/docs/gen-ai/client-inference.md)
