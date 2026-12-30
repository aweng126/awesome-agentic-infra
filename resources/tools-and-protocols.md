# Tools & Protocols

收录 Agent 工具接入、能力发现与跨 Agent 通信所需的接口协议、连接器和适配组件。

### 方案定位

- **协议规范**：[MCP](items/mcp.md) 定义 AI 应用与工具、资源等能力的通信接口；[A2A](items/a2a.md) 关注独立 Agent 系统之间的任务与消息交互。
- **工具集成**：[Composio](items/composio.md) 提供应用工具目录、授权账户连接及会话范围管理等实现。
- **专用工具服务**：[Playwright MCP](items/playwright-mcp.md) 将浏览器交互与页面状态读取封装为 MCP 接口，适用于获准的 UI 检查和测试。

协议兼容不等于工具调用已获授权。应用仍需按实际用户和业务场景管理账号、工具范围、必要的人工确认及访问隔离。规范条目用于理解接口定义；结构化能力证据只记录在具体项目条目上。

例如 [LangSmith Tool Gateway](https://docs.langchain.com/langsmith/tool-gateway)（Beta）将多个 MCP 服务的工具组合成供 Agent 发现的集合，并在网关层管理身份、授权策略和人工确认。工具集合决定客户端可见的范围，但授权仍需检查调用者权限与策略。选型时应区分这类工具治理层、MCP 协议本身及[模型访问层](inference-and-model-serving.md)，并核对预览功能的套餐和部署条件。

### 从业务接口到任务委派

订单汇总助手需要查昨天的退货金额。已有一个稳定的统计函数，参数和输出只在当前应用里使用，可以直接调用。随着更多团队需要共享查询能力，接入方要知道有哪些工具、怎样填参数、结果如何解析。若财务团队自行负责调查、追问差异并交付报告，调用方还需要跟踪工作进度和最终产物。

| 接入方式 | 谁安排下一步 | 首先要验证的约定 |
| --- | --- | --- |
| 普通函数或 API | 业务代码 | 参数类型、错误和超时 |
| 工具服务 | 当前应用组织多次调用 | 能力发现、可见范围和调用结果 |
| 独立 Agent | 对方负责推进已接收的任务 | 消息归属、状态、补充输入与产物 |
| 浏览器操作 | 发起操作的应用或执行端 | 页面状态、用户身份和业务结果 |

浏览器是一种操作媒介，也可以封装成工具。工具通信和跨系统委派可以出现在同一条请求里。先确定责任，再决定交互方式。

### 跟踪一次退货调查

```mermaid
flowchart TD
  accTitle: 汇总工具和财务调查任务可以协作
  accDescr: 统计工具按日期返回分类合计。订单助手把需要调查的差异交给财务助手，补充统计口径后，凭带版本的报告核对结果。
  U[用户要求解释退货异常] --> H[订单助手]
  H -->|按日期查询| S[统计工具]
  S -->|返回分类合计| H
  H -->|委派差异调查| A[财务助手]
  A -->|补充统计口径| H
  A -->|交付版本化报告| R[结果核对]
```

如果统计接口返回 0，先区分确实没有退货、当前账户无权查看，以及查询范围不完整。协议层成功只能说明收到可解析的消息。报告里应带上组织、币种、时区、数据截止时间和分页完成情况，读者才能判断数字是否可相加。

收到两次退款报告，手续费调查却还没结束，周报该如何显示？沿[一次查询和两份报告](../notes/tools-protocols.md#把一次查询和两份报告对上)检查补充消息发给了谁、哪份材料仍在等复核。

如果入口换成语音，工具可能在助手开口之前就收到请求。用[两笔订单的回放实验](items/vllm-omni.md#实验第二笔订单先返回)检查乱序和取消，再看[播放中断后如何接续](../notes/tools-protocols.md#还没听见回答工具已经在查了)。

### 接入前做三组测试

1. **发现与执行**。用两个不同范围的测试身份获取可见工具，再分别请求一项允许的操作。检查服务端用的是当前用户授权的账户，避免把目录缓存当成永久许可。
2. **参数与错误**。分别输入不存在的工具名、无效日期和合法的空结果。核对客户端会选择重新发现、纠正参数还是显示空数据。
3. **任务与回执**。远端正在等待补充信息时断开页面，重新打开后用原任务标识继续，确认最终只交付一份报告。

先读 [MCP 架构](https://modelcontextprotocol.io/docs/learn/architecture)和 [A2A 核心概念](https://a2a-protocol.org/latest/topics/key-concepts/)，再看[工具与协议专题](../notes/tools-protocols.md)中的报文和失败分支。需要涉及跨用户操作时，接着核对[安全与治理](security-and-governance.md)。

延伸阅读 · [技术演进：函数调用、MCP 与任务委派分别多管了哪一步](../notes/agentic-infra-evolution.md#工具与协议)

<!-- resources:start -->

## Projects & Platforms

- <a id="resource-composio"></a> [Composio](https://github.com/ComposioHQ/composio) — 为 Agent 提供应用工具集、认证和按用户组织的会话，支持工具搜索、执行与事件触发，包含托管工具服务、配套 SDK 和框架适配器。 [项目介绍](items/composio.md)
- <a id="resource-playwright-mcp"></a> [Playwright MCP](https://github.com/microsoft/playwright-mcp) — 将 Playwright 浏览器自动化能力封装为 MCP 服务，让 Agent 通过结构化无障碍快照读取页面状态并执行浏览器操作。 [项目介绍](items/playwright-mcp.md)

## Specifications

- <a id="resource-mcp"></a> [Model Context Protocol (MCP)](https://modelcontextprotocol.io/specification/latest) — 连接 AI 应用与上下文、工具服务的通信协议，以 JSON-RPC 消息定义 tools、resources 和 prompts 等接口，支持宿主通过客户端接入不同服务。 [规范导读](items/mcp.md)
- <a id="resource-a2a"></a> [Agent2Agent Protocol (A2A)](https://a2a-protocol.org/latest/specification/) — 面向独立 Agent 系统的通信与协作协议，定义 Agent Card、任务生命周期和产物表示，支持能力发现、消息交换及流式和异步更新。 [规范导读](items/a2a.md)

<!-- resources:end -->

## 方案总览

- [工具与协议：调用一个工具，还是委派一项任务](../notes/tools-protocols.md) — 对照 MCP 工具接入与 A2A 任务委派。

[返回首页](../README.md)
