---
name: Model Context Protocol (MCP)
summary: 连接 AI 应用与上下文、工具服务的通信协议，以 JSON-RPC 消息定义 tools、resources 和 prompts 等接口，支持宿主通过客户端接入不同服务。
type: spec
topic: tools-and-protocols
aliases: ["MCP", "Model Context Protocol"]
keywords: ["工具协议", "上下文协议", "工具发现", "JSON-RPC", "resources", "prompts", "Streamable HTTP"]
url: https://modelcontextprotocol.io/specification/latest
anchor: resource-mcp
order: 3
updatedAt: '2026-12-30'
reviewedAt: '2026-12-14'
links:
  - label: 协议规范
    url: https://modelcontextprotocol.io/specification/latest
  - label: 架构概览
    url: https://modelcontextprotocol.io/docs/2026-07-28/learn/architecture
  - label: 服务端概念
    url: https://modelcontextprotocol.io/docs/2026-07-28/learn/server-concepts
  - label: SDK 与接入
    url: https://modelcontextprotocol.io/docs/2026-07-28/sdk
---

## 用途与范围

MCP 为 AI 应用连接工具、数据和上下文服务提供统一接口。应用可以接入不同团队提供的服务，通过相同的消息格式发现能力、读取资料或发起操作。协议定义这些组件如何通信，模型选择与任务流程仍由宿主应用组织。[协议概览](https://modelcontextprotocol.io/specification/latest)

## 关键概念

- **Host、Client 与 Server**：Host 是面向用户的 AI 应用；其中的 Client 负责与 Server 通信；Server 暴露具体能力，可以运行在本地或远程。[架构概览](https://modelcontextprotocol.io/docs/2026-07-28/learn/architecture)
- **Tools**：带有名称、说明和输入结构的操作，例如查询数据库或控制浏览器。
- **Resources 与 Prompts**：前者提供可读取的上下文数据，后者提供可复用的交互模板，分别由应用或用户选择使用。[服务端能力](https://modelcontextprotocol.io/docs/2026-07-28/learn/server-concepts)

## 基本交互与相关实现

一次工具交互通常从获取服务能力和工具列表开始，应用随后通过 `tools/call` 传入工具名称与参数，服务执行操作并返回结果。消息采用 JSON-RPC；本地服务可使用 stdio，远程服务可使用 Streamable HTTP。调用结果是否进入下一轮模型上下文，由宿主应用决定。[交互示例](https://modelcontextprotocol.io/docs/2026-07-28/learn/architecture)

本站收录的 [Playwright MCP](playwright-mcp.md) 将浏览器操作封装为 MCP 工具，[Composio](composio.md) 提供带账户连接的工具接入能力。与独立 Agent 系统协作时，还可继续了解 [A2A](a2a.md) 的任务与消息接口。

### 先认版本，再抓第一条消息

和同一个服务通信的两个客户端，抓到的第一条消息可能不同。先看[版本兼容说明](https://modelcontextprotocol.io/specification/2026-07-28/basic/versioning)，再看工具清单。把两种流程混在一起，容易误判为服务没有启动。

| 在哪一步看 | 2025-11-25 | 2026-07-28 |
| --- | --- | --- |
| 建立通信 | `initialize` 交换版本和能力，客户端发出 `notifications/initialized` | 每次请求声明版本和客户端能力，可以先调用 `server/discover` |
| 找工具 | 服务声明支持工具后，读取 `tools/list` | 查服务能力和 `tools/list`，注意是否还有下一页 |
| 对方不支持所用版本 | 核对初始化结果，决定能否继续 | 核对版本错误和可用版本，选择双方支持的版本或明确报错 |

早期流程见[旧版生命周期](https://modelcontextprotocol.io/specification/2025-11-25/basic/lifecycle)。新版服务端要实现 `server/discover`，客户端可按需使用。服务的发现结果不能替代某个具体用户有权访问的工具清单。

### Swift SDK 通过一致性测试，还要测什么

[MCP 官方对 Swift SDK 1.0 的说明](https://blog.modelcontextprotocol.io/posts/swift-sdk-tier-1/)将其列为 Tier 1，覆盖 2026-07-28 版非实验性规范。接入旧客户端仍要识别协议和传输方式。例如它支持旧版客户端走 stdio 或 Streamable HTTP，未实现更早的 HTTP+SSE 传输。还要在工具处理函数里校验输入，SDK 不会自动按输入模式验证工具参数。

拿一个只读订单统计工具复测。先让两版客户端分别发起查询，把需要补充日期的情况留到第二次。新版服务端可以用 `input_required` 请求补充输入，旧版可由服务端向客户端发出询问。核对最终收到的日期范围和调用次数。再传一份缺少必填字段的测试参数，检查处理函数能否拒绝它。一致性测试覆盖协议行为，订单统计规则由工具实现负责。

### 同一笔订单查询，新版怎样发送

[工具与协议专题](../../notes/tools-protocols.md)给出旧版的汇总请求。这里保留相同的日期和金额口径，按 [2026-07-28 请求元数据](https://modelcontextprotocol.io/specification/2026-07-28/basic)改写。下例仅展示 JSON-RPC 消息体。客户端声明空的能力集合，同时提供可选的客户端名称和版本。HTTP 接入还需按[传输规范](https://modelcontextprotocol.io/specification/2026-07-28/basic/transports)设置请求头。

```json
{
  "jsonrpc": "2.0",
  "id": 18,
  "method": "tools/call",
  "params": {
    "_meta": {
      "io.modelcontextprotocol/protocolVersion": "2026-07-28",
      "io.modelcontextprotocol/clientCapabilities": {},
      "io.modelcontextprotocol/clientInfo": {
        "name": "orders-demo",
        "version": "1.0.0"
      }
    },
    "name": "orders_total",
    "arguments": {
      "from": "2026-11-02",
      "until": "2026-11-09",
      "timeZone": "Asia/Shanghai",
      "currency": "CNY"
    }
  }
}
```

假设自定义工具声明结果中的 `netFen` 是扣减退款后的整数分，另有必填币种。下面是合成的成功响应。先按 `id` 找回请求，再核对字段和单位。若界面显示“8,000 元”，就可以定位到应用的金额换算。

```json
{
  "jsonrpc": "2.0",
  "id": 18,
  "result": {
    "resultType": "complete",
    "content": [
      {"type": "text", "text": "{\"netFen\":8000,\"currency\":\"CNY\"}"}
    ],
    "structuredContent": {"netFen": 8000, "currency": "CNY"},
    "isError": false
  }
}
```

### 何时能读取净额

按 [2026-07-28 基础协议](https://modelcontextprotocol.io/specification/2026-07-28/basic)判断响应。匹配请求 `18` 后先看顶层是 `error` 还是 `result`。若有 `result`，它必须包含 `resultType`。再按[工具调用规范](https://modelcontextprotocol.io/specification/2026-07-28/server/tools)区分以下分支。

| 本次读到的字段 | 应用如何处理 |
| --- | --- |
| `resultType: "input_required"` | 本次交互还需输入。补齐输入后带上 `inputResponses` 再请求，若服务端给了 `requestState` 也一并带回，暂不展示金额 |
| `resultType: "complete"` 且 `isError: true` | 已得到工具的失败结果，显示失败原因，不能把错误文本当成金额 |
| `resultType: "complete"` 且 `isError: false` | 可以开始核对字段、币种、时间范围和单位 |
| 缺少 `resultType` 或者无法识别其值 | 先查协议版本、客户端和双方启用的扩展，不猜测调用成功 |

有两个容易混淆的默认值。按[调用结果的字段定义](https://modelcontextprotocol.io/specification/2026-07-28/schema)，完成结果省略 `isError` 时按 `false` 处理。只有在兼容没有 `resultType` 的早期协议时，客户端才把缺少这个字段的结果当作 `complete`。

工具查询已经完成，随后委派给财务助手的调查仍可能在等输入。参见[两项调查的交接记录](../../notes/tools-protocols.md#把一次查询和两份报告对上)。

### 用三份回执验收客户端

- 收到顶层 `error` 时，记录协议错误码，核对请求结构和方法。不要把它合并到当天的统计数据里。
- 收到 `result.isError` 为真时，保留可解释的工具失败信息。例如日期范围无效，先更正范围再查询。
- 收到成功结果时，若声明了 `outputSchema`，按它校验结构。把 8,000 分显示成 80.00 元，再用一笔零净额的测试订单确认“零”没有被展示成失败。

两类错误与结构化结果的定义见[工具规范](https://modelcontextprotocol.io/specification/2026-07-28/server/tools)。金额字段和测试数据是本站示例，实际接入需取得目标工具的定义。

### 工具已经列出，为什么还要用户同意

[WEX 的 MCP 网关案例](https://aws.amazon.com/blogs/machine-learning/how-wex-built-a-shared-identity-aware-mcp-gateway-for-people-and-agents-with-amazon-bedrock-agentcore/)里，客户端用 Okta 证明调用者身份。要代用户读取 Jira，网关还得为该用户取得下游凭据。首次访问可能返回同意链接，客户端若只会显示普通工具结果，用户就可能看不到下一步。

验收时用两个测试账户读取各自有权查看的工单。检查授权提示对应哪个账户，并在 Jira 核对操作人。换账户后仍能看到工具名称，只能说明它还在目录中。具体凭据管理和提示方式属于这个网关的实现。

## 阅读与接入

先从服务端概念理解工具、资源与提示词的区别，再选择对应语言的官方 SDK 实现客户端或服务端。应用需配置可用服务、访问权限和调用入口；协议版本及扩展支持以双方实现为准。[SDK 入口](https://modelcontextprotocol.io/docs/2026-07-28/sdk) · [规范入口](https://modelcontextprotocol.io/specification/latest)
