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
updatedAt: '2026-12-14'
reviewedAt: '2026-12-03'
---

## 内容概览

OWASP Agentic Security Initiative 汇集自主 Agent 与多步骤应用的防护资料。负责设计、开发和运行服务的团队可以围绕一次真实业务操作，明确调用者身份、工具权限、人工确认与审计职责。[项目资料目录](https://genai.owasp.org/initiatives/agentic-security-initiative/)

## 主要内容

可按三个问题阅读。先用 Agentic Top 10 识别与自己的应用有关的风险，再查阅 Securing Agentic Applications V2 对应的设计和运行控制。若应用提供 MCP 服务，可接着查阅安全 MCP 服务开发指南，核对接口的身份、授权和数据范围。Agent Control Standard 提供运行时控制及可观测性的进一步资料。[OWASP 资料](https://genai.owasp.org/initiatives/agentic-security-initiative/) · [Agent Control Standard](https://github.com/GenAI-Security-Project/agent-control-standard)

### 让四份资料回答不同的问题

| 评审里的问题 | 可查的材料 | 带回团队的结果 |
| --- | --- | --- |
| 这次改动增加了什么风险 | Agentic Top 10 | 列出会受影响的业务动作和数据 |
| 谁负责限制这些动作 | Securing Agentic Applications V2 | 将控制措施分配给应用、工具和目标系统 |
| 如何检查新接入的工具服务 | MCP 服务开发指南 | 记录调用身份、可见范围与返回字段 |
| 运行中如何传递决定 | Agent Control Standard | 核对请求、决定、实际执行与审计能否关联 |

[OWASP 的资料目录](https://genai.owasp.org/initiatives/agentic-security-initiative/)汇集了面向不同阶段的材料。[ACS 项目](https://github.com/GenAI-Security-Project/agent-control-standard)介绍了如何在行动前交由独立组件审查，允许、拒绝或修改请求，并留下记录。表格最后一列是本站建议的评审产物，实际采用的控制和证据由团队根据业务风险确定。

### 从一处变化追到最后一步

假定报销助手原本只读单据，现在新增“送审”。一份测试单据 E7 的版本为 3，申请人提交，审核员可以决定是否批准。用模拟审批队列做验证，不接真实付款。评审要追踪这一处新增写操作，把成功和拒绝两条路径都走完。

1. **发起时**记录申请人、单据所属组织、单据版本和本次申请的动作。检查送审入口是否只签发这项操作需要的授权。
2. **作决定时**把决定关联到同一业务对象和版本。若工具接收到的字段被调整，核对最终送审的内容是否仍在原授权范围内。
3. **入队后**独立查看队列回执。获准的请求只出现一次，被拒请求没有新增队列项。使用测试标识串联审计记录，避免复制完整发票和个人信息。

如果日志只写“审核通过”，评审者仍然无法知道获批的是哪一版单据、哪种操作，或下游有没有真正收到。用责任人能独立查到的业务记录补齐证据。

## 阅读与实践

以报销助手为例，读取单据、提交审批与执行付款分别需要谁授权？从团队实际流程列出每一步的调用主体、数据范围和审批点，然后选取一条获批请求与一条被拒请求，核对审计记录是否足以解释决定。把采用的指南版本、责任人和验证证据保存在同一次评审记录中。[安全与治理主题](../security-and-governance.md)

### 两个容易误判的结果

- 页面给出“已拒绝”，审计也记有拒绝，但队列实际多了一项。此时需要沿队列写入路径核查决定生效的时间和位置。
- 送审已经获批，之后金额发生修改。若审批规则以版本为准，旧决定只能解释旧版本的结果。检查新版是否需要重新确认，并保留两版的关联。

这套方法适合设计评审和版本回归。若要对外声明符合某项标准，还需要明确适用条款、评估范围和独立证据。可沿[报销审批专题](../../notes/security-governance.md)继续核对多次提交与状态变化。
