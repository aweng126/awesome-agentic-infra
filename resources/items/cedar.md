---
name: Cedar
summary: 授权策略语言与评估机制，使用主体、动作、资源和上下文表达 Agent 或用户的操作权限，并支持基于 schema 的策略验证。
type: project
topic: security-and-governance
aliases: ["Cedar Policy"]
keywords: ["授权", "策略语言", "权限", "Schema", "主体动作资源"]
role: policy-engine
delivery: library
url: https://docs.cedarpolicy.com/
anchor: resource-cedar
order: 1
links:
  - label: 文档
    url: https://docs.cedarpolicy.com/
  - label: 官网
    url: https://www.cedarpolicy.com/
  - label: 代码仓库
    url: https://github.com/cedar-policy/cedar
  - label: 授权流程
    url: https://docs.cedarpolicy.com/auth/authorization.html
maintainer: Cedar 项目维护者与社区
form: 开源授权策略语言与评估库
license: Apache-2.0
updatedAt: '2026-12-30'
reviewedAt: '2026-12-03'
capabilities:
  - id: policy-decision
    scope: 根据主体、动作、资源、上下文及应用策略计算授权结果；实际放行或拒绝由接入方负责。
    source: https://docs.cedarpolicy.com/auth/authorization.html
  - id: policy-verification
    scope: 根据 Schema 验证策略中实体类型、动作及属性等是否一致，不能代替业务权限评审。
    source: https://docs.cedarpolicy.com/policies/validation.html
---

## 背景与目标

Cedar 将应用中的授权逻辑表达为独立策略，回答某个主体是否可以在特定上下文中对某个资源执行操作。业务代码在操作前调用评估引擎，根据结果决定是否继续。策略可以独立于应用代码维护，用于表达角色、属性和资源关系带来的细粒度权限。[官方介绍](https://docs.cedarpolicy.com/)

## 核心能力

- **权限表达**：用主体、动作、资源与条件描述允许或禁止的操作，支持基于角色和属性的授权模型。[项目概览](https://github.com/cedar-policy/cedar)
- **策略评估**：根据请求、策略和实体数据返回允许或拒绝结果，并提供参与决策的策略及错误诊断。[授权流程](https://docs.cedarpolicy.com/auth/authorization.html)
- **策略验证**：根据 Schema 检查实体类型、动作和属性使用是否一致，帮助在发布前发现策略问题。当前语言参考为 4.6 版，可按所用引擎版本核对策略语法和验证能力。[验证说明](https://docs.cedarpolicy.com/policies/validation.html)

## 核心概念与工作方式

请求包含 Principal、Action、Resource、Context 四部分。Entity 数据补充主体与资源的属性及关系，Policy 描述授权规则。Cedar 默认拒绝没有匹配许可的请求；匹配的禁止策略优先于许可策略。应用还应检查评估诊断并制定错误处理策略，不能只把返回的允许结果视为全部安全检查均已通过。应用需要提供相关实体数据，并在收到结果后执行相应控制。[请求与决策规则](https://docs.cedarpolicy.com/auth/authorization.html)

Schema 用于定义应用认可的类型和动作，主要服务于策略验证；执行授权请求时，引擎根据传入的策略与实体求值。这一区别有助于理解策略编写阶段与请求处理阶段各自需要哪些信息。[Schema 与验证](https://docs.cedarpolicy.com/policies/validation.html)

## 使用场景与接入方式

在 Agent 系统中，可以把调用方、工具操作和目标对象映射为 Cedar 的主体、动作和资源，由工具服务在执行前查询授权结果。这是将通用授权组件接入 Agent 的一种应用方式，身份识别与实际操作执行仍由应用承担。[应用接入模式](https://docs.cedarpolicy.com/)

项目提供 Rust 实现及命令行工具，可从定义实体模型、编写少量策略和测试授权请求开始。也有使用 Cedar 的托管授权服务；策略语言、开源评估库与托管服务是不同的交付层次。[代码与工具](https://github.com/cedar-policy/cedar) · [服务关系](https://docs.cedarpolicy.com/#services-that-use-cedar)

### 用同一张单据解释两种拒绝

假设审核员 Mei 仅能复核 E7 的第 3 版，已经关闭的单据一律禁止操作。把下面的代码保存为 `decision.cjs`。示例采用 [Cedar 官方 WebAssembly 包的 Node.js 入口](https://github.com/cedar-policy/cedar/tree/main/cedar-wasm)，仅用内存中的合成数据计算授权结果。

```js
const cedar = require("@cedar-policy/cedar-wasm/nodejs");
const policies = {
  staticPolicies: {
    review: 'permit(principal == User::"mei", action == Action::"review", resource == Expense::"E7") when { context.version == 3 };',
    closed: 'forbid(principal, action, resource) when { context.closed };'
  }
};

for (const [version, closed] of [[3, false], [4, false], [3, true]]) {
  const answer = cedar.isAuthorized({
    principal: { type: "User", id: "mei" },
    action: { type: "Action", id: "review" },
    resource: { type: "Expense", id: "E7" },
    context: { version, closed },
    policies, entities: []
  });
  if (answer.type !== "success") throw Error(JSON.stringify(answer.errors));
  const { decision, diagnostics } = answer.response;
  if (diagnostics.errors.length) throw Error("检查策略求值错误");
  console.log(version, closed, decision, diagnostics.reason.join(","));
}
```

在空的练习目录执行。安装包需要联网，判定在本地执行。本站用 Node.js 24.22.0 和以下版本验证。

```bash
npm install --ignore-scripts @cedar-policy/cedar-wasm@4.15.0
node decision.cjs
```

| 单据 | 实际决定 | 参与决定的规则 |
| --- | --- | --- |
| 第 3 版，未关闭 | allow | review |
| 第 4 版，未关闭 | deny | 空，未命中允许规则 |
| 第 3 版，已关闭 | deny | closed，即使允许条件也成立 |

按[授权求值规则](https://docs.cedarpolicy.com/auth/authorization.html)，命中的禁止规则优先。没有匹配的允许规则也会拒绝。这解释了表里两次拒绝的区别。例子单独检查了求值错误，方便将输入异常与正常业务拒绝分开调查。

### 接入前还差哪些工作

这里把版本与关闭状态直接放入测试上下文。真实应用应从可信业务记录取得这些值，写入时再次确认版本没有变化，并由实际执行操作的服务落实决定。还要为策略提供实体模型与 [Schema 验证](https://docs.cedarpolicy.com/policies/validation.html)。本例没有连接审批服务，也不覆盖运行时的并发更新。

实验结束可以移除练习目录。若想把同样三组输入写成自动回归测试，再看 [OPA 的 Rego 示例](open-policy-agent-opa.md)如何增加“缺少字段”这一项。

### 策略用到外部检测结果时

在 [AWS 的第三方内容检查示例](https://aws.amazon.com/blogs/machine-learning/bring-third-party-guardrails-to-your-ai-agents-in-amazon-bedrock-agentcore/)中，AgentCore Policy 为注册的检测服务提供了专用函数。策略可以引用团队在服务商处保存的检查配置，也可以明确指定检测项与阈值。这些函数由 AgentCore 提供，本页的本地 Cedar 示例不会自行调用外部服务。

复查一次拒绝时，保留策略版本、所用检查配置的引用以及服务是否成功返回。规则没变，服务商侧的检查配置仍可能变化。若服务超时，[AgentCore 的处理约定](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/policy-third-party-guardrails.html)也可能让调用方看到拒绝。排查时先区分检测结果与服务错误。

### 策略说拒绝，工单为什么还是创建了

[WEX 的网关实践](https://aws.amazon.com/blogs/machine-learning/how-wex-built-a-shared-identity-aware-mcp-gateway-for-people-and-agents-with-amazon-bedrock-agentcore/)先让 Cedar 策略只记录判断结果，再分服务启用拦截。策略判断和网关如何执行判断是两个环节。在隔离的测试项目里，用同一条无权创建工单的请求对照两种模式，分别记录策略结果、网关是否转发、下游是否收到请求和最终有无工单。只查工单列表会漏掉一种情况，网关已经放行，下游又拒绝了写入。
