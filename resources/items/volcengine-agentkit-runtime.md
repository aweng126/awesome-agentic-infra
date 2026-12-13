---
name: 火山引擎 AgentKit Runtime
summary: 托管 Agent 代码或镜像的 Serverless 运行环境，与 VeADK 集成并支持其他主流 Python Agent 框架，提供版本发布、实例伸缩、访问控制及会话与观测组件接入。
type: project
topic: deployment-and-scheduling
aliases: ["AgentKit Runtime", "Volcengine AgentKit Runtime", "字节 AgentKit"]
keywords: ["字节跳动", "火山引擎", "Serverless", "托管运行时", "VeADK", "会话服务"]
role: hosted-runtime
delivery: managed
url: https://docs.volcengine.com/docs/agentkit/agent-runtime-overview?lang=zh
anchor: resource-volcengine-agentkit-runtime
order: 11
links:
  - label: 产品文档
    url: https://docs.volcengine.com/docs/agentkit/agent-runtime-overview?lang=zh
  - label: SDK 概览
    url: https://docs.volcengine.com/docs/agentkit/sdk-overview?lang=zh
  - label: SDK 快速开始
    url: https://docs.volcengine.com/docs/agentkit/runtime-sdk?lang=zh
  - label: 平台组件
    url: https://docs.volcengine.com/docs/agentkit/product-features?lang=zh
maintainer: 火山引擎
form: AgentKit 平台的 Serverless Agent 托管运行服务
updatedAt: '2026-12-14'
reviewedAt: '2026-12-03'
capabilities:
  - id: managed-app-deployment
    scope: 支持托管自有代码或容器镜像，并通过平台接口管理服务发布；需满足框架与运行接口要求。
    source: https://docs.volcengine.com/docs/agentkit/agent-runtime-overview?lang=zh
  - id: replica-autoscaling
    scope: 平台可按请求并发及资源负载管理实例容量，并允许配置常驻实例；具体限额需核对平台设置。
    source: https://docs.volcengine.com/docs/agentkit/agent-runtime-overview?lang=zh
  - id: runtime-identity
    scope: 运行时支持 IAM 角色与访问规则配置；应用团队应按实际业务范围授权。
    source: https://docs.volcengine.com/docs/agentkit/agent-runtime-overview?lang=zh
---

## 背景与目标

AgentKit Runtime 是火山引擎 AgentKit 中负责部署与运行 Agent 的组件。开发者提供代码或镜像及其配置，平台提供调用入口、运行实例和发布管理，将本地开发的 Agent 转为在线服务。它在本仓库归入部署与调度，与负责应用开发的 [VeADK](veadk.md) 分开介绍。参见 [运行时概述](https://docs.volcengine.com/docs/agentkit/agent-runtime-overview?lang=zh)。

## 核心能力

- **托管与伸缩**：按业务请求管理运行实例，也可配置常驻容量。
- **框架接入**：与 VeADK 集成，并可托管经过接口适配的其他 Python Agent 应用。
- **权限与观测**：配置运行时身份和访问规则，查看日志、指标与调用链。
- **平台组合**：按需关联会话、记忆、知识库和工具组件；AgentKit Gateway 管理 MCP 工具接入，A2A 空间负责 Agent 间通信，长期记忆与知识数据独立于执行实例。

Runtime 负责运行应用，模型推理由火山方舟或其他模型服务提供；会话与长期记忆也由各自组件管理。组件范围见 [平台功能说明](https://docs.volcengine.com/docs/agentkit/product-features?lang=zh)。

## 核心概念与工作方式

Runtime 是部署与版本管理单元，实例是实际执行代码的环境。应用通过标准服务接口接收请求，在业务代码中调用模型和工具，再把结果返回客户端。

AgentKit SDK 提供多种应用封装：常规 Agent 可使用 `AgentkitSimpleApp`，将函数注册为调用入口并定义健康检查；工具服务和 Agent 互联还可使用 MCP、A2A 对应的封装。SDK 也提供适配 ADK Web Server 的 AgentServerApp 封装，以及平台资源客户端及 OpenTelemetry 接入，见 [SDK 概览](https://docs.volcengine.com/docs/agentkit/sdk-overview?lang=zh)。

## 使用场景与接入方式

适合需要在火山引擎部署 VeADK 应用，或希望为已有 Python Agent 接入托管运行环境的团队。可以先使用 CLI 模板创建项目，在本地验证调用和流式响应，再将代码或镜像部署到 Runtime，配置模型连接、环境变量和访问权限。

官方 [SDK 快速开始](https://docs.volcengine.com/docs/agentkit/runtime-sdk?lang=zh) 展示了用 VeADK 编写 Agent、由 AgentKit SDK 封装服务的接入过程。长期会话、记忆或知识检索需要在应用中接入相应组件；关联资源后，具体调用流程仍由应用代码组织。

### 发布新版本后，第一笔请求为什么更慢？

先做一个带版本回显的测试处理器，固定输入和返回内容，暂时不调用模型。应用日志分别记下修订号、进程启动标记、进入处理函数和完成响应的时刻。调用端单独计总耗时，避免拿两台机器的绝对时间直接相减。

| 轮次 | 保持什么相同 | 重点核对 |
| --- | --- | --- |
| 空闲后第一次调用 | 镜像、输入、地域 | 是否新建实例，调用端用时与处理耗时相差多少 |
| 连续调用 | 版本与负载 | 把相同启动标记的请求分到一组 |
| 切换版本再调用 | 输入、资源规格、并发 | 实际命中的修订号与启动标记 |
| 接回模型和工具 | 选择相同一组样例 | 模型等待、工具调用和业务处理分别增加多久 |

总耗时减处理时间还包含网络、排队等开销，需要结合平台实例事件确认冷启动。[运行时概述](https://docs.volcengine.com/docs/agentkit/agent-runtime-overview?lang=zh)说明了常驻实例和弹性伸缩的作用。评估是否保留最小实例数时，同时记录空闲时长与常驻成本，结束测试后恢复原配置。
