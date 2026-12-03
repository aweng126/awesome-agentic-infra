---
name: OWASP Agentic Security Initiative
summary: 面向自主 Agent 和多步骤工作流的安全资料集合，包括 Agentic Top 10、Securing Agentic Applications V2、Agent Control Standard 与安全 MCP 服务开发指南，提供系统控制、风险管理和防护参考。
type: article
topic: security-and-governance
aliases: ["OWASP ASI", "Agentic Security Initiative"]
keywords: ["Agent 安全", "威胁分类", "Agentic Top 10", "MCP 安全", "安全指南"]
url: https://genai.owasp.org/initiatives/agentic-security-initiative/
anchor: resource-owasp-agentic-security-initiative
order: 5
links:
  - label: 官方来源
    url: https://genai.owasp.org/initiatives/agentic-security-initiative/
  - label: Agent Control Standard
    url: https://github.com/GenAI-Security-Project/agent-control-standard
reviewedAt: '2026-12-03'
---

## 内容概览

OWASP Agentic Security Initiative 汇集自主 Agent 与多步骤应用的防护资料。负责设计、开发和运行服务的团队可以围绕一次真实业务操作，明确调用者身份、工具权限、人工确认与审计职责。[项目资料目录](https://genai.owasp.org/initiatives/agentic-security-initiative/)

## 主要内容

可按三个问题阅读。先用 Agentic Top 10 识别与自己的应用有关的风险，再查阅 Securing Agentic Applications V2 对应的设计和运行控制。若应用提供 MCP 服务，可接着查阅安全 MCP 服务开发指南，核对接口的身份、授权和数据范围。Agent Control Standard 提供运行时控制及可观测性的进一步资料。[OWASP 资料](https://genai.owasp.org/initiatives/agentic-security-initiative/) · [Agent Control Standard](https://github.com/GenAI-Security-Project/agent-control-standard)

## 阅读与实践

以报销助手为例，读取单据、提交审批与执行付款分别需要谁授权？从团队实际流程列出每一步的调用主体、数据范围和审批点，然后选取一条获批请求与一条被拒请求，核对审计记录是否足以解释决定。把采用的指南版本、责任人和验证证据保存在同一次评审记录中。[安全与治理主题](../security-and-governance.md)
