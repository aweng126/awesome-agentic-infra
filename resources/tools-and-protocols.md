# Tools & Protocols

收录 Agent 工具接入、能力发现与跨 Agent 通信所需的接口协议、连接器和适配组件。

**方案定位**

- **协议规范**：[MCP](items/mcp.md) 定义 AI 应用与工具、资源等能力的通信接口；[A2A](items/a2a.md) 关注独立 Agent 系统之间的任务与消息交互。
- **工具集成**：[Composio](items/composio.md) 提供应用工具目录、授权账户连接及会话范围管理等实现。
- **专用工具服务**：[Playwright MCP](items/playwright-mcp.md) 将浏览器交互与页面状态读取封装为 MCP 接口，适用于获准的 UI 检查和测试。

协议兼容不等于工具调用已获授权。应用仍需按实际用户和业务场景管理账号、工具范围、必要的人工确认及访问隔离。规范条目用于理解接口定义；结构化能力证据只记录在具体项目条目上。

例如 [LangSmith Tool Gateway](https://docs.langchain.com/langsmith/tool-gateway)（Beta）将多个 MCP 服务的工具组合成供 Agent 发现的集合，并在网关层管理身份、授权策略和人工确认。工具集合决定客户端可见的范围，但授权仍需检查调用者权限与策略。选型时应区分这类工具治理层、MCP 协议本身及[模型访问层](inference-and-model-serving.md)，并核对预览功能的套餐和部署条件。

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
