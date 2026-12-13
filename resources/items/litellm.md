---
name: LiteLLM
summary: 多模型服务接入 SDK 与网关，为 Agent 提供统一的模型访问层，支持路由、重试、回退和用量跟踪。
type: project
topic: inference-and-model-serving
aliases: ["LiteLLM Proxy"]
keywords: ["模型网关", "模型路由", "多模型", "重试回退", "虚拟密钥", "用量统计"]
role: model-gateway
delivery: self-hosted
url: https://github.com/BerriAI/litellm
anchor: resource-litellm
order: 2
links:
  - label: 官网
    url: https://www.litellm.ai/
  - label: 代码仓库
    url: https://github.com/BerriAI/litellm
  - label: 文档
    url: https://docs.litellm.ai/docs/
  - label: 网关快速开始
    url: https://docs.litellm.ai/docs/proxy/quick_start
  - label: 许可说明
    url: https://github.com/BerriAI/litellm/blob/main/LICENSE
maintainer: BerriAI 与 LiteLLM 社区
form: 开源多模型 SDK 与 AI 网关；另有企业功能
license: 核心 MIT；litellm/enterprise 目录采用单独许可
updatedAt: '2026-12-14'
reviewedAt: '2026-12-03'
capabilities:
  - id: model-api-unification
    scope: SDK 或网关提供统一模型访问接口；各模型提供方的请求类型和参数支持范围仍有区别。
    source: https://docs.litellm.ai/docs/
  - id: model-endpoint-routing
    scope: Router 将逻辑模型映射到配置的实际部署并提供请求分配与失败处理；不是推理工作进程调度。
    source: https://docs.litellm.ai/docs/routing
  - id: model-usage-tracking
    scope: 网关提供模型调用用量、费用记录与查询，可用字段和价格依据需结合实际模型和配置确认。
    source: https://docs.litellm.ai/docs/proxy/cost_tracking
---

## 背景与目标

LiteLLM 面向应用需要同时接入多个模型服务商的情况，将不同提供方的请求格式、认证和错误处理封装到统一接口。开发者既可以在程序内使用 Python SDK，也可以部署集中式网关，让多个 Agent 应用共用模型入口和访问配置。[官方介绍](https://github.com/BerriAI/litellm)

## 核心能力

- **多模型接入**：通过统一调用接口访问云模型与兼容的自建模型端点，覆盖聊天、嵌入等多种请求类型。[SDK 文档](https://docs.litellm.ai/docs/)
- **路由与回退**：为同一逻辑模型配置多个实际部署，并使用负载均衡、重试、冷却和失败回退策略。[Router](https://docs.litellm.ai/docs/routing)
- **网关扩展**：除模型访问，官方产品文档提供 MCP Gateway、Agent Gateway 和自动路由等入口；相应能力与授权范围应按所用版本确认。[文档](https://docs.litellm.ai/docs/)
- **集中访问管理**：网关提供虚拟密钥、用量跟踪和日志等能力，供团队统一管理模型调用入口。[网关概览](https://github.com/BerriAI/litellm#what-is-litellm)

## 核心概念与工作方式

SDK 直接嵌入应用，将统一参数转换为目标提供方的调用；Proxy Server 作为独立服务接收请求，再根据配置转发到上游。网关使用模型名称映射具体服务部署，调用方可以面向稳定的名称发起请求，上游连接与凭据则由网关配置维护。[使用方式](https://docs.litellm.ai/docs/)

Router 将逻辑模型与一组实际部署关联，根据选定策略分配流量。重试和回退处理的是模型请求层的调用失败；模型权重的加载与计算仍发生在上游服务中。它在 Agent 基础设施中的主要位置是模型访问与治理入口。[路由说明](https://docs.litellm.ai/docs/routing)

## 使用场景与接入方式

LiteLLM 适合跨模型服务商开发、集中提供模型 API、为不同团队统计用量，以及为应用配置备用模型端点。可以先通过 SDK 替换应用中的模型调用，也可以部署网关后，将兼容客户端的服务地址指向网关。官方仓库正在推进独立 SDK 分发包 litellm-core，其与完整包共享导入名，不应同时安装；发布可用性以对应版本为准。[网关入门](https://docs.litellm.ai/docs/proxy/quick_start)

项目同时提供开源代码和企业功能。仓库许可证明确区分：核心代码采用 MIT，`litellm/enterprise/` 目录采用单独许可。部署时应结合实际需要的认证、管理和支持功能，查看相应版本的功能与授权范围。[许可说明](https://github.com/BerriAI/litellm/blob/main/LICENSE)

### 网关日志里有三条请求，用户却只问了一次

假设订单助手通过一个逻辑名称调用模型。首次尝试在端点 A 超时，下一次在端点 B 得到工具调用，助手查询订单后再请求一次总结。现在有一个任务、两轮模型交互和三次上游尝试。用户看到的“一次成功”无法直接用来计算模型调用成功率。

| 尝试 | 所属环节 | 要留的记录 |
| --- | --- | --- |
| A1 | 选择工具 | 实际端点、超时阶段、上游是否收到 |
| B1 | 再次选择工具 | 触发重试的原因、返回的工具和参数 |
| B2 | 总结结果 | 生成用量与最终交付状态 |

[Router 文档](https://docs.litellm.ai/docs/routing)说明如何把多个部署映射到同一个 `model_name`，也介绍重试与回退。区分在同一组内改选部署、切换到备用模型组、由应用重新发起整轮任务。三者都可能出现在相近的日志时间里，对用户的影响不同。

### 用一项受控任务验收回退

先用测试端点返回固定的订单工具参数。为另一端点设置同样的模型输入要求，且只接模拟查询工具。逐次记录实际部署、模型返回的内容、工具被执行的次数和最终订单号。在模拟超时时，对照以下情况。

- 首次响应还没到，客户端已超时。核对是调用方还是网关在重试，给整条链路设置共同的时间预算。
- 备用部署能回答文本，却不能按相同格式交付工具参数。把它记为功能不兼容，不能只统计 HTTP 成功。
- 已向用户输出部分文字才断开。验证应用是否会拼接两份不一致的答案，明确何时重新显示完整结果。

### 对上费用与任务结果

可按[费用跟踪文档](https://docs.litellm.ai/docs/proxy/cost_tracking)核对实际部署、用量、价格映射与团队范围。假设三次尝试中只有后两次确认产生用量，先把前一次标为待核账。网关没收到响应无法证明提供方没有执行。将核实后的总费用除以成功交付的业务任务数，可与[推理演练](../../notes/inference-serving.md)对照。

这个例子讨论网关到服务端点的一层。若端点之后还有多个 GPU 工作进程，需另外核对 [Dynamo 的路由](dynamo.md)。
