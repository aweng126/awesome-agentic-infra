# Deployment & Scheduling

收录 Agent 与工具服务的运行平台、工作负载编排和弹性伸缩组件。

### 方案定位

- **托管运行平台**　可以部署自带代码，也可以把执行循环交给服务商。先查会话由谁保存，再看工具用哪台机器、文件写到哪里。例如 [BMA 预览](items/amazon-bedrock-managed-agents-openai.md)运行 Codex 时，命令环境可以由接入方提供。
- **工作负载编排**：[Agent Sandbox](items/agent-sandbox.md) 管理 Kubernetes 有状态沙箱，[Google AX](items/google-ax.md) 声明并协调 Agent 任务与环境。两者均需理解底层隔离运行时的职责。
- **服务部署与弹性容量**：[Ray Serve](items/ray-serve.md) 可独立部署和伸缩模型、Agent 及工具服务；[KEDA](items/keda.md) 根据事件源调节 Kubernetes 工作负载容量。它们不替代 Agent 的业务流程或持久执行机制。

选型时先确认是否需要自带代码、独立执行环境、跨会话状态、异步任务恢复及按事件伸缩，再结合自托管运维成本、功能状态、地域和数据治理要求比较。

对能独立完成的批量任务，可按输入项调度已有 CLI。[AWS Batch 示例](https://aws.amazon.com/blogs/machine-learning/scale-your-existing-agent-cli-with-aws-batch-and-amazon-bedrock/)为每项输入启动一个 Fargate 容器。工作进程先查 DynamoDB，跳过已进入终态的任务，执行后把结果写入 S3，再登记状态和费用。评估重试行为时，应测试结果已写入、状态尚未登记时发生中断的情况，并核对重试是否重复触发外部操作。

两条接入路径都提到 Codex 时，可以从[谁保管文件](../notes/managed-agent-runtime-landscape.md#同样使用-codex谁负责保管文件)入手。先让工具读取指定版本的附件，再从会话之外的交付位置取回结果。

### 拆开请求、任务和执行实例

用户提交一批需要清洗的表格。前端希望马上拿到任务号，每份表格都要独立运行，少数文件还要等人工确认。在这个场景里，一个长连接、一个工作进程和一项业务任务的寿命很不一样。把它们绑在一起，页面刷新就可能让用户失去进度。

```mermaid
flowchart TD
  accTitle: 批量表格作业的提交、分配与回收
  accDescr: 批次先取得任务号，再按文件版本排队。需要人工决定的文件保存进度，确认后重新排队。已完成的文件先归档再释放环境，最后汇总。
  A[接收批次] --> B[保存清单并返回任务号]
  B --> C[按文件版本排队]
  C --> D[分配执行器与工作区]
  D --> E{处理结果}
  E -->|待决定| F[持久化等待状态]
  F -->|收到确认| I[原文件版本重新排队]
  E -->|完成| G[归档产物并释放环境]
  G --> H[汇总批次结果]
```

按文件设置稳定标识，记录每次尝试的版本和状态。等待人工输入时先把必要的材料移到持久存储。是否保留计算实例取决于恢复成本，长时间等人不一定需要一直占用执行器。所有成功文件均可取回后，再判断整批作业是否交付完成。

### 容量从哪里估算

假设每分钟稳定到达 30 份表格，每份独占一个执行槽 12 秒。平均同时需要约 6 个槽，即 30 × 12 ÷ 60。六个槽恰好匹配平均负载，突发请求或慢文件会形成排队。若有 10 个槽，按这个简化模型每分钟最多完成 50 份，在持续到达 30 份时，额外积压的 100 份至少需约 5 分钟消化。

这组演算假设任务等长、实例已经就绪、没有失败重试。真实验证要把启动延迟、队列中最老任务的等待时间、下游限额和长尾文件分别记录。当所有执行器都在等同一个模型端点时，继续增容可能只会增加等待请求和费用。

试着把所有执行槽的就绪时间推迟两分钟。新到的文件会让积压先增加到 160 份。[积压演算](../notes/deployment-capacity.md)对照另一种也要十分钟才能追平的情况，说明如何定位下游限额。

### 三种上线前的演练

| 改变的条件 | 观察什么 | 应该保留的结果 |
| --- | --- | --- |
| 从空闲突然到达一批任务 | 从排队到第一份完成 | 冷启动用时与预热成本 |
| 文件处理到一半时替换实例 | 任务被谁接管 | 只有对应项重做，已完成产物可读 |
| 新版本发布时仍有任务在等待 | 旧状态能否继续 | 原输入、运行版本和结果可追溯 |

升级控制器时，把“能新建”和“能接续”放进两条验收路径。例如 [Agent Sandbox 1.0.14](https://github.com/kubernetes-sigs/agent-sandbox/releases/tag/v1.0.14) 更改了选择器，使用 GKE 快照的旧版 Python 客户端需要先升级。按[三步兼容检查](items/agent-sandbox.md#控制器升级后原来的快照客户端还能用吗)核对版本、环境标识和旧配置缓存。

回收也要做一次验收。用 [Agent Sandbox 的两种卷声明策略](items/agent-sandbox.md#沙箱删了报告文件还在吗)，分别确认未被领取的预热实例、已经交付的工作目录和底层存储由谁清理。

从[腾讯云的两组并发请求](items/tencent-cloud-agent-runtime.md#一组并发请求究竟要占多少实例)观察会话路由，再用 [AgentRun 的进程标记](items/alibaba-cloud-agentrun.md#会话命中旧实例时怎样发现漏存的状态)检验实例更换。自建控制面可以先检查 [Google AX 的两项就绪条件](items/google-ax.md#别把工作目录准备好当成任务已经运行)。

业务问题集中在任务等待和状态保存时，先读[托管运行平台](../notes/managed-agent-runtime-landscape.md)。要比较容量控制，可对照 [KEDA 的事件来源](https://keda.sh/docs/latest/concepts/scaling-deployments/)和 [Ray Serve 的副本伸缩](https://docs.ray.io/en/latest/serve/autoscaling-guide.html)。需要隔离每次执行的文件和进程时，转到[沙箱主题](sandbox-and-execution.md)。

发布演练可以从[同一区域的两个运行环境](items/amazon-bedrock-agentcore-runtime.md#什么时候开始默认使用新版平台)开始。先记录端点实际指向的应用版本，再查底层平台版本，避免用当前的默认配置推断旧任务跑在哪里。

延伸阅读 · [技术演进：从任务调度到托管会话，什么在占用执行槽](../notes/agentic-infra-evolution.md#部署与调度)

<!-- resources:start -->

## Projects & Platforms

- <a id="resource-agent-sandbox"></a> [Agent Sandbox](https://github.com/kubernetes-sigs/agent-sandbox) — 通过 Kubernetes 自定义资源与控制器管理有状态的单实例执行环境，为 Agent 和代码执行工作负载提供稳定身份、持久存储、生命周期管理与预热池。底层隔离由 RuntimeClass 对接的沙箱运行时提供。 [项目介绍](items/agent-sandbox.md)
- <a id="resource-alibaba-cloud-agentcore"></a> [阿里云 AgentCore](https://help.aliyun.com/zh/agentcore/agentcore-product-overview) — 阿里云的 Agent 构建、运行与治理平台，支持托管 Harness、高代码开发和已有 Agent 纳管，并提供 Workspace 资源与身份权限管理。 [项目介绍](items/alibaba-cloud-agentcore.md)
- <a id="resource-alibaba-cloud-agentrun"></a> [阿里云 AgentRun](https://help.aliyun.com/zh/agentrun/what-is-agentrun) — 基于函数计算的 Serverless Agent 基础设施平台，提供可分别使用的 Agent Runtime、Sandbox 与模型治理组件，支持会话亲和、实例生命周期管理和按需伸缩。 [项目介绍](items/alibaba-cloud-agentrun.md)
- <a id="resource-amazon-bedrock-agentcore-runtime"></a> [Amazon Bedrock AgentCore Runtime](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/agents-tools-runtime.html) — AWS 的 Agent 与工具托管环境，支持多种框架、长时间运行的会话、microVM 和实例计算类型，提供按需资源供给与文件系统持久化。其中 microVM 的托管会话存储处于 Preview 阶段。 [项目介绍](items/amazon-bedrock-agentcore-runtime.md)
- <a id="resource-google-ax"></a> [Google AX](https://github.com/google/ax) — Google 开源、可自托管的声明式 Agent 工作负载编排平台，通过 Task、Workspace、Model 和 Gateway 管理任务、环境、模型与网络策略，基于 Kubernetes 上的 Agent Substrate 执行。当前核心规范仍在演进，详见 [概念文档](https://github.com/google/ax/blob/main/docs/concepts.md)。 [项目介绍](items/google-ax.md)
- <a id="resource-google-cloud-agent-runtime"></a> [Google Cloud Agent Runtime](https://docs.cloud.google.com/gemini/platform/scale) — Google Cloud 的托管 Agent 运行服务，原称 Vertex AI Agent Engine，可部署 ADK、LangGraph 等框架及自定义 Agent，提供伸缩、身份和网络接入，并与 Sessions、Memory Bank 配合使用。 [项目介绍](items/google-cloud-agent-runtime.md)
- <a id="resource-keda"></a> [KEDA](https://keda.sh/docs/latest/concepts/) — 根据队列或其他外部事件驱动 Kubernetes 工作负载伸缩，通过 ScaledObject、ScaledJob 和事件触发器为异步 Agent 任务处理进程提供弹性资源。 [项目介绍](items/keda.md)
- <a id="resource-microsoft-foundry-hosted-agents"></a> [Microsoft Foundry Hosted Agents](https://learn.microsoft.com/en-us/azure/foundry/agents/concepts/hosted-agents) — 在 Foundry Agent Service 中托管自带代码的 Agent 容器，由平台管理计算资源、会话和生命周期，并提供请求协议接入、独立 Agent 身份与会话文件持久化。 [项目介绍](items/microsoft-foundry-hosted-agents.md)
- <a id="resource-ray-serve"></a> [Ray Serve](https://docs.ray.io/en/latest/serve/index.html) — 将 Python 逻辑和模型组合为在线服务，可分别部署 Agent、模型与工具组件，支持服务组合、副本伸缩、资源配置和跨机器调度。 [项目介绍](items/ray-serve.md)
- <a id="resource-tencent-cloud-agent-runtime"></a> [腾讯云 Agent Runtime](https://cloud.tencent.com/document/product/1814/137850) — 通过弹性部署（Deployment）为自建 Agent 与工具服务提供稳定入口，支持会话亲和、并发容量配置，以及沙箱实例的调度、空闲释放或暂停保留状态。Deployment 当前为 Beta，官方建议用于测试与 PoC。 [项目介绍](items/tencent-cloud-agent-runtime.md)
- <a id="resource-volcengine-agentkit-runtime"></a> [火山引擎 AgentKit Runtime](https://docs.volcengine.com/docs/agentkit/agent-runtime-overview?lang=zh) — 托管 Agent 代码或镜像的 Serverless 运行环境，与 VeADK 集成并支持其他主流 Python Agent 框架，提供版本发布、实例伸缩、访问控制及会话与观测组件接入。 [项目介绍](items/volcengine-agentkit-runtime.md)
- <a id="resource-openai-agents-api"></a> [OpenAI Agents API](https://developers.openai.com/api/docs/guides/agents-api/overview) — 基于 Codex Harness 的托管 Agent 执行服务，统一管理会话、编排、上下文压缩和恢复，应用可选择托管或自有执行环境，并通过事件接收任务进展。 [项目介绍](items/openai-agents-api.md)
- <a id="resource-claude-managed-agents"></a> [Claude Managed Agents](https://platform.claude.com/docs/en/managed-agents/overview) — Anthropic 提供的预装配 Agent Harness 与运行服务，支持有状态会话、可配置工具及云端或自有沙箱；也提供需单独申请的完整服务自托管方式。 [项目介绍](items/claude-managed-agents.md)
- <a id="resource-amazon-bedrock-managed-agents-openai"></a> [Amazon Bedrock Managed Agents for OpenAI](https://docs.aws.amazon.com/bedrock/latest/userguide/bedrock-managed-agents-openai.html) — AWS 在 Bedrock 上托管 Codex 执行循环与会话。命令可在客户账户内的 AgentCore Runtime 或自有机器上运行，只用远端工具时也能省去命令环境。 [项目介绍](items/amazon-bedrock-managed-agents-openai.md)

## Articles & Documentation

- <a id="resource-build-a-tool-using-agent"></a> [Build a tool-using agent](https://docs.ray.io/en/latest/_collections/ray-overview/examples/langchain_agent_ray_serve/content/README.html) — Ray 官方教程，展示如何在 Anyscale 上将 Agent、模型和 MCP 工具分别部署为 Ray Serve 服务，涵盖 CPU 与 GPU 组件拆分、独立伸缩、服务间调用与 LangGraph 事件流；教程以天气查询 MCP 服务为例。 [资料导读](items/build-a-tool-using-agent.md)

<!-- resources:end -->

## 方案总览

- [Managed Agent Runtime 全景：托管边界、会话与应用上线](../notes/managed-agent-runtime-landscape.md) — 按自带代码、托管 Harness 和自托管执行组件理解责任边界，比较代表性平台及上线问题。
- [部署与调度：多开几个执行槽，积压能快多少](../notes/deployment-capacity.md) — 从每分钟的实际吞吐量反推资源，观察队列何时追平。

[返回首页](../README.md)
