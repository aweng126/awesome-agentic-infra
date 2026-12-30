# Security & Governance

收录 Agent 身份、授权、策略决策和交互检查组件，以及威胁分类与安全指南。

### 方案定位

- **身份与互信**：[SPIRE](items/spire.md) 为软件工作负载签发可验证身份，帮助服务确认调用方。
- **授权与策略决策**：[Cedar](items/cedar.md) 和 [OPA](items/open-policy-agent-opa.md) 将权限判断从业务代码中分离；工具网关和服务仍负责执行授权结果。
- **应用内容与流程检查**：[NeMo Guardrails](items/nvidia-nemo-guardrails.md) 提供可配置检查，用于验证输入、输出或工具交互，不能替代身份、权限和执行环境隔离。
- **治理参考**：[OWASP Agentic Security Initiative](items/owasp-agentic-security-initiative.md) 汇集安全风险分类和防护资料，可用于设计评审与控制覆盖检查。

安全设计需要结合多层控制，特别是最小权限、敏感操作人工审批、身份验证、隔离执行与审计；不能只依赖模型自行判断是否有权执行一项操作。

### 三个网关与交易案例

托管工具接入层的实践例子见 [LangSmith Tool Gateway](https://docs.langchain.com/langsmith/tool-gateway)：工具可见范围、身份与每次请求的授权需要分别管理；调用记录可辅助复核，但观测不等同于允许或拒绝的控制。网关只负责其承接的调用，服务端依然需要执行自身的访问控制。

AWS 的 [AgentCore Gateway 多服务认证案例](https://aws.amazon.com/blogs/machine-learning/unify-multi-service-authentication-for-ai-agents-with-agentcore-gateway/) 分别使用用户授权、服务间 OAuth 与 IAM 角色签名；需要按后端和调用者选择身份。其 [Policy 内容检查案例](https://aws.amazon.com/blogs/machine-learning/enforce-content-safety-with-guardrails-with-policy-in-amazon-bedrock-agentcore/) 还区分调用前的授权决策和调用后的输出抑制：抑制结果并不能撤销已经发生的工具操作。

版本上线前的审批与运行中每次调用的授权也应分开验证。[Hyland 与 AWS 的原型](https://aws.amazon.com/blogs/machine-learning/from-approval-to-enforcement-how-hyland-and-aws-built-ai-agent-governance-with-agentcore/)在 AgentCore Runtime 入口和工具入口各设置一个网关。网关先核验对应版本的签名凭证、有效期及暂停和撤销状态，再用 [Cedar](items/cedar.md) 策略判断具体操作。验收暂停功能时，应同时测试新会话能否启动、已有会话能否再调用工具。

涉及支付时，还要区分 Agent 建议的操作、买家的真实授权和实际扣款状态。AWS 的 [AgentCore payments 商务支付案例](https://aws.amazon.com/blogs/machine-learning/enable-safe-agentic-payments-through-your-agent-with-agentcore-payments/) 将支付凭据与执行 Agent 分离，使用单独的买家审批及签署的交易授权记录约束扣款。即使授权已获取，商户仍需核实订单与支付结果、处理失败和重复请求，并按实际接入的支付提供方确认支持的结算方式。

把第三方检测接到网关之后，调用方看到拒绝，还需要区分“规则命中”和“检测服务不可用”。用 [AWS 的客服案例](https://aws.amazon.com/blogs/machine-learning/bring-third-party-guardrails-to-your-ai-agents-in-amazon-bedrock-agentcore/)对照[三种输入检查结果](../notes/security-governance.md#请求被拒绝是哪一层没有通过)，看后端有没有收到请求，再核算外部检查的耗时与数据范围。

### 有人委派和夜间自运行

[WEX 的工具网关](https://aws.amazon.com/blogs/machine-learning/how-wex-built-a-shared-identity-aware-mcp-gateway-for-people-and-agents-with-amazon-bedrock-agentcore/)区分员工、代员工操作的应用和以自身身份运行的应用。[无人值守的模型访问案例](https://aws.amazon.com/blogs/machine-learning/no-human-no-browser-no-problem-governed-model-access-with-amazon-bedrock-agentcore/)则让网关代表机器任务访问模型。把两条路径放在[同一份报告](../notes/security-governance.md#同一份报告夜间任务能代我提交吗)上验证，分别确认谁能读原始单据、谁支付模型调用费用、谁可以提交。

### 先把一次授权说完整

一个助手可以读取某个团队的报销资料，是否也可以把汇总提交给审批人？把一次请求写成“谁，代表谁，对哪份资料的哪个版本，做什么，依据什么条件”。将每个字段的权威来源写出来，再决定哪个组件负责核对。

| 问题 | 权威来源的例子 | 容易混淆的概念 |
| --- | --- | --- |
| 谁提出需求 | 已认证用户及组织目录 | 用户在对话里提到的名字 |
| 谁实际发起调用 | 工作负载身份与服务端会话 | 使用的模型名称 |
| 可以做什么 | 目标系统授权与策略 | 当前页面显示的工具菜单 |
| 同意了什么内容 | 审批记录、版本与有效范围 | 上次会话的一句“可以” |
| 发生了什么 | 业务对象、回执和审计记录 | 助手对执行结果的描述 |

### 从请求到回执

```mermaid
flowchart TD
  accTitle: 将身份、授权、确认与实际结果分别核对
  accDescr: 先确认用户、应用、资源和当前授权。范围不清时停止。允许的操作按需确认目标版本，服务端最终复核并保留回执。
  A[确认用户与应用身份] --> B[读取当前资源和授权]
  B --> C{是否在允许范围内}
  C -->|否或信息不足| D[停止并记录原因]
  C -->|是| E[需要时确认目标版本]
  E --> F[服务端核对后执行]
  F --> G[记录业务结果与回执]
```

### 哪些情形值得复测

预先准备两份合成报告，在测试环境里分别验证正常提交、审批后内容变更、用户撤回授权和回执延迟。每次都查业务系统里实际存在的记录。审批后金额改变时重新确认，授权撤回后下一次操作要重新判断，结果未知时先核对历史记录。复盘只需要必要的关联字段，避免复制凭据和原始报销单。

想设计业务请求，先看 [Cedar 的术语](https://docs.cedarpolicy.com/overview/terminology.html)。要检查策略结果怎样真正影响执行，读 [OPA 的职责说明](https://www.openpolicyagent.org/docs)。随后沿[安全与治理专题](../notes/security-governance.md)走一遍版本变化的案例。

延伸阅读 · [技术演进：从独立策略到执行前的审批核验](../notes/agentic-infra-evolution.md#安全与治理)

<!-- resources:start -->

## Projects & Platforms

- <a id="resource-cedar"></a> [Cedar](https://docs.cedarpolicy.com/) — 授权策略语言与评估机制，使用主体、动作、资源和上下文表达 Agent 或用户的操作权限，并支持基于 schema 的策略验证。 [项目介绍](items/cedar.md)
- <a id="resource-nvidia-nemo-guardrails"></a> [NVIDIA NeMo Guardrails](https://docs.nvidia.com/nemo/guardrails/about-nemo-guardrails-library/overview) — 为 LLM 应用提供可编程检查流程，通过可配置 Rails、Colang 和自定义动作，为 Agent 的输入、检索、工具交互与输出提供检查能力；各运行引擎的支持范围有所区别。 [项目介绍](items/nvidia-nemo-guardrails.md)
- <a id="resource-open-policy-agent-opa"></a> [Open Policy Agent (OPA)](https://www.openpolicyagent.org/docs) — 使用 Rego 和结构化输入进行策略决策的通用引擎，可由 Agent 工具网关或服务端调用，将策略判断与业务执行分开。 [项目介绍](items/open-policy-agent-opa.md)
- <a id="resource-spire"></a> [SPIRE](https://spiffe.io/docs/latest/spire-about/) — SPIFFE 的工作负载身份实现，通过节点与工作负载证明、SVID 签发和验证，为 Agent 服务及其工具服务提供可验证身份。 [项目介绍](items/spire.md)

## Articles & Documentation

- <a id="resource-owasp-agentic-security-initiative"></a> [OWASP Agentic Security Initiative](https://genai.owasp.org/initiatives/agentic-security-initiative/) — 面向自主 Agent 和多步骤工作流的安全资料集合，包括 Agentic Top 10、Securing Agentic Applications V2、Agent Control Standard 与安全 MCP 服务开发指南，提供系统控制、风险管理和防护参考。 [资料导读](items/owasp-agentic-security-initiative.md)

<!-- resources:end -->

## 方案总览

- [安全与治理：把一次委派拆成可核验的授权决定](../notes/security-governance.md) — 沿报销汇总流程核对委派、授权、审批和业务回执。

[返回首页](../README.md)
