# Agentic Infra 领域导览

本篇介绍 Agentic Infra、LLM Serving Infra 与 LLM Training Infra 的职责与关系，并提供七个主要主题及关联基础设施的资源入口。

当助手从解释退货条款变成能直接退款，哪些工作还可以交给模型？沿着[工单 R42 的架构演进图](agentic-infra-evolution.md#架构演进图)看职责怎样变化，再从[八条技术路线](agentic-infra-evolution.md#八条技术路线)查具体做法和原始材料。

## 三个基础设施领域

本仓库按主要职责组织内容：Agentic Infra 关心任务如何持续、可靠地完成，Serving 关心模型请求如何高效、稳定地执行，Training 关心模型如何训练与更新。

| 领域 | 处理的主要对象 | 典型能力 | 在本仓库中的位置 |
| --- | --- | --- | --- |
| **Agentic Infra** | 任务、会话、执行状态与工具操作 | 运行时与编排、任务恢复、记忆与上下文、工具互联、沙箱执行 | 核心内容 |
| **LLM Serving Infra** | 模型请求、推理批次与推理缓存 | 模型 API、路由、推理执行、批处理、KV cache 管理 | 关联基础设施，围绕 Agent 的模型调用需求展开 |
| **LLM Training Infra** | 训练数据、模型参数与训练状态 | 数据流水线、训练与微调、分布式训练、优化器、训练检查点与模型产物 | 上游背景，暂不单独设置资源主题 |

一个产品可能覆盖多个领域，本仓库按主要职责分类。

## 领域间的协作关系

Agentic Infra 调用 Serving 并接收推理结果；Training 向 Serving 交付模型产物。日常 Agent 任务使用已经部署的模型服务。

```mermaid
flowchart TB
    accTitle: Agentic Infra 与模型基础设施的关系
    accDescr: Agentic Infra 内的运行时与记忆、工具和沙箱协作，向 LLM Serving Infra 发送模型请求并接收推理结果。LLM Training Infra 将训练或微调后的模型产物发布到 Serving。部署与调度、观测与评估、安全与治理是三个领域的跨领域能力。
    subgraph Agentic["Agentic Infra · 本站重点"]
        direction TB
        Runtime[运行时与编排 / 任务恢复]
        Runtime <--> Memory[记忆与上下文]
        Runtime <--> Tools[工具与协议]
        Tools <--> Sandbox[沙箱与执行环境]
    end
    subgraph Serving["LLM Serving Infra · 关联基础设施"]
        Models[模型 API 与路由 / 推理执行<br/>批处理 / KV cache]
    end
    subgraph Training["LLM Training Infra · 上游背景"]
        Train[数据 / 训练与微调<br/>分布式训练 / 训练检查点]
    end
    Runtime -->|模型请求| Models
    Models -->|推理结果| Runtime
    Train -->|模型产物发布| Models
    Shared[跨领域能力<br/>部署与调度 · 观测与评估 · 安全与治理]
    Shared -.-> Agentic
    Shared -.-> Serving
    Shared -.-> Training
```

这里按职责划分边界，同一进程或平台可以承担多个职责，三个领域也可以独立部署。图中实线表示组件交互与模型交付，虚线表示跨领域能力的作用范围。

部署与调度、观测与评估、安全与治理都服务于多个领域。本仓库关注它们在 Agent 工作负载中的应用。

## 用一次资料更新理解分工

假设你在维护一个每周整理技术进展的助手。它需要读取几个公开来源，找出相对于上周有实质变化的部分，修订已有介绍，最后把结果交给编辑。第一次实现可以很小。普通脚本负责读取订阅、按网址去重并保存原文快照。只有遇到需要理解上下文的判断，例如“这个变化会不会推翻之前的选型建议”，才引入模型和工具。

把同一条材料送过系统，逐步检查它在哪一层发生变化。

| 环节 | 输入与输出 | 首先要问的问题 |
| --- | --- | --- |
| 采集 | 订阅记录变成带来源的候选 | 更新时间变化是否意味着文章真的变了 |
| 对照 | 候选原文与现有介绍变成差异说明 | 引用指向实际产品版本吗 |
| 决定 | 差异说明变成编辑动作 | 只更新动态，还是还要修订能力范围 |
| 验证 | 修改后的文件变成可预览页面 | 站内链接、固定锚点和证据还有效吗 |
| 交付 | 已批准版本变成正式站点内容 | 用户是否真的能打开新版本 |

采集器可以在没有模型的环境里运行。模型服务处理文本请求，执行系统决定读哪些正文、修改哪些文件、在哪一步暂停。版本库和发布系统各自保留可追踪的记录。一次网页更新失败时，只需要恢复失败环节，不必重新生成此前核定的全部内容。

### 从故障反推需要的组件

- **每次都推荐同一篇文章**。先核对规范化网址、原文版本和已处理记录。即使换了更强的模型，缺少历史事实仍会导致重复判断。
- **分类对了却修改了过时描述**。检查检索带回的站内文档版本，以及工具读取和写入之间是否有人更新了目标。阅读[记忆与上下文](memory-context-landscape.md)。
- **预览正确，线上仍然是旧版**。把代码提交、构建产物、部署结果和公开页面分开检查。阅读[部署与调度](../resources/deployment-and-scheduling.md)。
- **模型很快，整批任务仍然慢**。检查有多少时间花在下载资料、解析内容和等待确认。用[推理专题](inference-serving.md)的时间线拆分一次执行。

**一个有用的起点是暂时拿掉模型。** 将判断结果换成一份手写的固定差异，试试剩余系统能否读到正确版本、执行被允许的变更、验证结果并留下回执。若这一关就失败了，先修复数据和执行路径，再比较模型。反过来，如果固定输入始终能正确交付，替换成模型后经常遗漏关联内容，就值得单独评估检索、上下文和判断质量。

## 主题导航与关联基础设施

七个主要主题构成阅读目录：前四项展开 Agentic Infra 的核心能力，后三项讨论跨领域能力在 Agent 侧的应用。模型服务作为关联基础设施单独提供阅读入口，训练作为上游背景在本文说明。

| 主题 | 主要职责 | 资源入口 |
| --- | --- | --- |
| Runtime & Orchestration | Agent 框架与 Harness、执行流程、会话状态与恢复、多 Agent 协作 | [资源](../resources/runtime-and-orchestration.md) |
| Sandbox & Execution | 为生成的代码或浏览器操作提供执行环境与隔离边界 | [资源](../resources/sandbox-and-execution.md) · [方案全景](sandbox-execution-landscape.md) |
| Memory & Context | 保存会话与长期信息，为下一次模型调用选择上下文 | [资源](../resources/memory-and-context.md) · [方案全景](memory-context-landscape.md) |
| Tools & Protocols | 描述工具接口，传递请求和结果，与其他 Agent 互联 | [资源](../resources/tools-and-protocols.md) |
| Deployment & Scheduling | 分配工作节点、执行环境和服务副本，处理伸缩 | [资源](../resources/deployment-and-scheduling.md) · [方案全景](managed-agent-runtime-landscape.md) |
| Observability & Evaluation | 追踪执行过程，衡量任务质量、耗时与资源消耗 | [资源](../resources/observability-and-evaluation.md) · [方案全景](observability-evaluation-landscape.md) |
| Security & Governance | 确认调用主体、检查操作权限并记录审计信息 | [资源](../resources/security-and-governance.md) |

**关联基础设施：[Inference & Model Serving](../resources/inference-and-model-serving.md)。** 收录模型接入、请求路由与推理服务资料，关注它们与 Agent 多轮调用、长上下文和并发需求的联系。

## 容易混淆的边界

- **Coding Agent 与 Agent Harness**：Coding Agent 描述编程用途，Harness 描述组织模型调用、工具执行、上下文和会话的执行系统。可通过 SDK、程序化 CLI 或公开协议复用的执行能力归入运行时；同一项目的编程界面与可集成组件合并介绍。
- **Agent 产品与运行平台**：通用与个人 Agent 产品接收用户委派的目标，组合执行、工具、状态与运行环境来完成任务；运行平台面向需要部署和管理 Agent 工作负载的开发者。代表性产品作为“运行时与编排”中的产品层资源介绍，内置组件及其独立开放范围分别说明。
- **任务编排与资源调度**：下一步执行什么、任务如何继续，归入运行时；执行环境如何供应、资源如何分配，归入部署与调度。
- **任务状态、Agent 记忆与 KV cache**：执行进度归入运行时，供后续上下文使用的信息归入记忆，推理引擎的 KV cache 归入关联的模型服务。
- **工具接口与执行环境**：工具的发现和调用规则归入工具与协议，承载代码或浏览器操作的环境归入沙箱与执行。
- **执行隔离与操作授权**：隔离边界归入沙箱，身份、权限、策略与审计归入安全与治理。

例如“工具调用结束后，请求还要再等十秒”。[工具客户端](tools-protocols.md#还没听见回答工具已经在查了)先核对结果是否交回了正确的调用。若下一轮模型请求已经发出，再找[路由器与推理引擎各自的排队记录](inference-serving.md#命中率相同为什么排队时间不同)。若答案已经生成，最后检查客户端是否收到并播放了结果。

跨主题项目只维护一个完整主条目，其他主题通过链接关联。想了解这些组件如何构成实际应用，可阅读 [Agentic Infra 参考架构](agentic-infra-reference-architecture.md)。查找具体框架和平台可继续阅读 [Agent Runtime 全景](agent-runtime-landscape.md)。

[返回资源导览](README.md) · [返回首页](../README.md)
