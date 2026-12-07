# Agentic Infra 参考架构：组件关系、典型场景与选型路径

了解各类方案之后，还需要回答它们如何在同一个应用中协作。本篇通过文档助手、受控数据处理和长任务三类业务场景，解释组件职责、主要数据流和验收边界。图示为参考模型，不代表任何产品的内部实现或必须采用的部署拓扑。

## 一张图理解应用中的组件

```mermaid
flowchart TB
    accTitle: Agent 应用参考架构
    accDescr: 业务入口向 Agent 执行系统提交任务，执行系统调用模型服务、上下文和授权工具，并访问任务状态。工具可选择在受限执行环境中运行。部署、授权和质量观测是横贯各组件的能力。
    U[用户或业务应用] --> S[任务入口与会话]
    S --> R[Agent Harness / 工作流]
    R --> M[模型服务]
    R <--> C[上下文与知识]
    R <--> T[任务与会话状态]
    R --> A[授权检查]
    A -->|允许的调用| F[业务接口 / 工具]
    F -->|需要独立计算时| E[受限执行环境]
    R --> O[追踪与质量评估]
    F --> O
    R --> P[结果与产物]
    D[部署与运行管理] -.-> R
    D -.-> E
```

运行系统处理任务本身；模型服务只负责推理请求；工具或执行环境承接具体操作。部署管理控制资源供给，权限机制约束可执行操作，观测与评估帮助判断执行是否正确。各组件可集成在同一平台，也可以分别选型。

## 核心概念速查

| 概念 | 所在层 | 与相邻概念的区别 | 延伸阅读 |
| --- | --- | --- | --- |
| Agent loop / Harness | 运行时 | Harness 组织模型调用、结果处理、工具和上下文，不是单一模型接口 | [Runtime 全景](agent-runtime-landscape.md) |
| 工作流与检查点 | 运行时 | 工作流约定任务步骤，检查点保存可恢复的任务进度；不等同于对话记录 | [LangGraph](../resources/items/langgraph.md)、[Temporal](../resources/items/temporal.md) |
| Session / Task | 运行时 | 会话关联交互，任务具有独立目标和状态，一个会话可以包含多个任务 | [Managed Runtime 全景](managed-agent-runtime-landscape.md) |
| Context window / KV cache | 模型服务 | 前者是模型请求可处理的上下文范围，后者是推理过程的计算缓存，均不等同于长期记忆 | [推理与模型服务](../resources/inference-and-model-serving.md) |
| RAG / 长期记忆 | 上下文 | 检索外部知识与复用历史经验可以共享检索组件，但信息来源、更新与删除责任不同 | [Memory 全景](memory-context-landscape.md) |
| MCP / A2A | 工具与协议 | MCP 关注模型应用连接外部能力，A2A 关注独立 Agent 之间的交互；协议不是执行平台 | [MCP](../resources/items/mcp.md)、[A2A](../resources/items/a2a.md) |
| 隔离 / 授权 | 执行与治理 | 隔离约束执行环境，授权判断主体能否访问特定业务资源，两者不能相互替代 | [Sandbox 全景](sandbox-execution-landscape.md)、[安全与治理](../resources/security-and-governance.md) |
| Trace / 任务评估 | 观测与评估 | Trace 展示执行过程，任务评估根据独立标准检查结果 | [Observability 全景](observability-evaluation-landscape.md) |

## 场景一：有出处的文档问答

目标是根据用户已有阅读权限的文档提供回答和可核对的出处。

| 组成 | 应承担的职责 | 资源入口 |
| --- | --- | --- |
| 应用与运行逻辑 | 处理用户请求、组织检索结果与引用 | [Agent 开发框架与 Harness](agent-runtime-landscape.md) |
| 知识索引与上下文 | 检索符合用户权限的资料并控制信息范围 | [LlamaIndex OSS](../resources/items/llamaindex-oss.md) |
| 模型服务 | 承接推理请求 | [模型服务与网关](../resources/inference-and-model-serving.md) |
| 授权与质量 | 核对文档访问范围、引用和答案准确性 | [Cedar](../resources/items/cedar.md)、[Phoenix](../resources/items/phoenix.md) |

如果需求只是只读文档检索和问答，通常不需要独立沙箱或额外的记忆服务。先以来源正确率、引用覆盖、权限符合性和反馈结果验证最小方案。

## 场景二：受控表格整理与文件产物

目标是在经授权的输入文件上生成结构化结果，由人工检查并下载，而非直接修改外部业务数据。

```mermaid
flowchart LR
    accTitle: 受控文档处理场景
    accDescr: 用户提供获准处理的数据，应用确认范围，受限处理环境生成结果，独立检查后供用户审阅，不自动提交外部业务变更。
    I[授权输入文件] --> A[范围与格式确认]
    A --> E[受限数据处理]
    E --> V[结果校验]
    V --> H[人工审阅与下载]
```

| 需要决定的事项 | 对应组件 | 验收问题 |
| --- | --- | --- |
| 原始文件与结果如何归属 | 应用存储和任务状态 | 文件能否与任务对应，保留期限和删除方式是否明确？ |
| 数据处理在何处执行 | [沙箱与执行环境](sandbox-execution-landscape.md) | 环境是否仅能访问获准输入，产物是否完整？ |
| 处理过程如何追踪 | [Langfuse](../resources/items/langfuse.md)、[观测导览](observability-evaluation-landscape.md) | 能否说明处理步骤、耗时、异常及结果来源？ |
| 如何交付 | 应用与人工审阅 | 能否检查行数、字段、缺失值和意外修改？ |

沙箱只是其中一层，文件访问授权与结果正确性仍需单独验证。

## 场景三：需要跨时间运行的业务任务

例如定期整理获准读取的项目资料，保留任务进度、草稿与引用，最终由人工审阅报告。相比一次问答，这类应用需要额外考虑任务状态、应用版本、运行期限和未完成任务的交接。

| 层次 | 需要明确的责任 | 资源入口 |
| --- | --- | --- |
| 任务与应用状态 | 保存任务阶段、草稿与已确认条件，区分未完成与已完成 | [运行时与编排](../resources/runtime-and-orchestration.md) |
| 运行资源 | 应用上线、实例与资源供给、停止和续接的责任 | [Managed Runtime 全景](managed-agent-runtime-landscape.md) |
| 上下文 | 仅在有具体复用需求时保存跨任务信息，控制访问与保留范围 | [Memory 全景](memory-context-landscape.md) |
| 验收与治理 | 核对引用、报告完整性、任务状态及用户审批 | [可观测性与评估](observability-evaluation-landscape.md)、[安全与治理](../resources/security-and-governance.md) |

托管平台的会话延续不自动等于完整的业务状态恢复。对于需要明确交付的任务，应先定义验收条件和人工交接方式，再选择框架、运行平台及状态存储。

[LangChain 分享的工单协作案例](https://www.langchain.com/blog/unreasonable-effectiveness-of-ticketing-systems-for-agents) 提供了一个具体的交接形式：独立任务可记录验收要求，等待人工确认的后台任务可记录阻塞原因和待审批事项，长任务则可记录子任务的负责人、进度与结果。工单状态与运行时检查点是不同层次的信息；关闭工单前仍需检查产物及授权结果，不能仅凭状态标签认定任务成功。

## 从需求到资源选型

1. 明确业务输入、允许的操作、输出产物与人工审批边界。
2. 从运行时、上下文、工具三个核心职责中选择真正需要的组件。
3. 根据是否需要独立执行环境、部署服务和跨任务状态补足组件。
4. 在选择具体产品前，检查交付方式、实际数据位置、许可及维护责任。
5. 使用代表性正常任务和业务异常进行验收，独立比较结果质量、资源消耗与授权要求。

不要把同一层组件的数量当作系统完备程度，也不要把多组件堆叠当作能力提升。先明确缺失的职责，再按主题查找资源；不同层次产品可组合使用，但其集成要求需通过各自资料和实际业务测试确认。

## 继续阅读

- [Agentic Infra 领域导览](agentic-infra-overview.md)：三类基础设施的整体分工。
- [资源导览目录](README.md)：从每一层方案全景继续深入。
- [工具与协议](../resources/tools-and-protocols.md) · [部署与调度](../resources/deployment-and-scheduling.md) · [安全与治理](../resources/security-and-governance.md)：查找对应组件。
- [主题导航](../README.md#topics)：浏览全部主题及一手资料。

[返回资源导览](README.md) · [返回首页](../README.md)
