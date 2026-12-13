---
name: Playwright MCP
summary: 将 Playwright 浏览器自动化能力封装为 MCP 服务，让 Agent 通过结构化无障碍快照读取页面状态并执行浏览器操作。
type: project
topic: tools-and-protocols
aliases: ["Playwright MCP Server"]
keywords: ["浏览器自动化", "MCP", "无障碍快照", "网页操作", "浏览器扩展"]
role: tool-server
delivery: self-hosted
url: https://github.com/microsoft/playwright-mcp
anchor: resource-playwright-mcp
order: 2
links:
  - label: 代码与文档
    url: https://github.com/microsoft/playwright-mcp
  - label: Playwright 官网
    url: https://playwright.dev/
  - label: 快速开始
    url: https://github.com/microsoft/playwright-mcp#getting-started
  - label: 浏览器扩展
    url: https://github.com/microsoft/playwright/tree/main/packages/extension
maintainer: Microsoft Playwright 团队与社区
form: 开源浏览器自动化 MCP 服务
license: Apache-2.0
updatedAt: '2026-12-14'
reviewedAt: '2026-12-03'
capabilities:
  - id: mcp-tool-interface
    scope: 将 Playwright 功能封装为 MCP 服务，可用于已授权的浏览器测试和辅助操作；协议不是安全边界。
    source: https://github.com/microsoft/playwright-mcp
  - id: browser-state-inspection
    scope: 以结构化无障碍快照表达页面状态，用于已授权的 UI 检查与测试；不等同于权限验证。
    source: https://github.com/microsoft/playwright-mcp
---

## 背景与目标

Playwright MCP 将浏览器自动化作为工具提供给支持 MCP 的 Agent。项目在 Playwright 与模型客户端之间增加协议接口，让 Agent 获取页面的结构化状态并发起操作，适用于需要访问网页、填写表单或检查页面流程的任务。[项目介绍](https://github.com/microsoft/playwright-mcp)

## 核心能力

- **读取页面状态**：通过结构化无障碍快照描述页面，帮助模型识别按钮、链接、输入框等元素。[MCP 概览](https://github.com/microsoft/playwright-mcp#playwright-mcp)
- **执行浏览器操作**：提供导航、点击、输入等工具，并包含截图、控制台与网络信息等辅助能力。[工具列表](https://github.com/microsoft/playwright-mcp#tools)
- **管理会话环境**：可以使用持久浏览器配置、隔离会话，或通过扩展连接已有浏览器。[浏览器配置](https://github.com/microsoft/playwright-mcp#user-profile)

## 核心概念与工作方式

Playwright 提供的无障碍快照用树形结构表达元素角色、名称、状态与层级，因此页面中的“提交按钮”和“搜索输入框”能够以结构化文字被描述。这是理解 MCP 服务如何向模型呈现页面的重要背景。[无障碍快照说明](https://playwright.dev/docs/aria-snapshots)

MCP 客户端把工具请求交给服务，服务调用 Playwright 操作浏览器，再返回执行结果与页面状态。通过官方浏览器扩展，客户端还能连接用户已有的浏览器标签页，使用其中的登录状态；扩展连接默认需要用户在浏览器侧确认。[扩展工作方式](https://github.com/microsoft/playwright/tree/main/packages/extension)

## 使用场景与接入方式

Playwright MCP 可以作为授权网页任务与浏览器验证的执行工具。官方还提供 Playwright CLI 与 Skills 接入方式，主要面向代码开发场景中的浏览器测试；MCP 更适合需要持续浏览器上下文和结构化页面状态的应用。[官方方式对比](https://github.com/microsoft/playwright-mcp#playwright-mcp-vs-playwright-cli)

常见接入方式是在 MCP 客户端中配置 `npx @playwright/mcp@latest`，由客户端启动服务；也可以按文档配置独立服务。部署时选择合适的浏览器配置目录或隔离模式，决定会话状态是否保留。[入门与配置](https://github.com/microsoft/playwright-mcp#getting-started)

这里的“隔离会话”主要用于分开浏览器状态，服务本身不构成安全沙箱。Agent 是否可以访问某个账户、执行某项操作，仍由上层应用的授权与运行环境控制；应对会话使用范围、工具权限及敏感操作设置独立的保护措施。[官方安全边界](https://github.com/microsoft/playwright-mcp#security)

### 实验：从快照找到按钮，再验证变化

先用一个最小页面把“读出按钮、点击、读回结果”串起来。下面的程序在本机随机端口提供一个按钮，由真正的 MCP 客户端启动 [Playwright MCP](https://github.com/microsoft/playwright-mcp)。页面没有数据库，点击只修改按钮文字。运行期间不需要模型或登录态。

在新建的空目录中准备 Node.js、npm 和本机 Chrome。将代码保存为 `draft.mjs`，按下方命令安装锁定的依赖并运行。安装需要联网。浏览器使用隔离会话，不会接管已打开的页面。

```js
import { createServer } from 'node:http'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js'

const page = createServer((req, res) => {
  res.setHeader('Content-Type', 'text/html; charset=utf-8')
  res.end(`<button onclick="this.textContent='已保存'">保存草稿</button>`)
})
await new Promise(resolve => page.listen(0, '127.0.0.1', resolve))
const client = new Client({ name: 'draft-test', version: '1' })
const invoke = async (name, args = {}) => {
  const reply = await client.callTool({ name, arguments: args })
  if (reply.isError) throw Error(JSON.stringify(reply.content))
  return reply.content.map(part => part.text).join('\n')
}
try {
  await client.connect(new StdioClientTransport({
    command: process.execPath,
    args: ['node_modules/@playwright/mcp/cli.js',
           '--browser', 'chrome', '--headless', '--isolated']
  }))
  await invoke('browser_navigate', { url: 'http://127.0.0.1:' + page.address().port })
  const before = await invoke('browser_snapshot')
  const click = (await client.listTools()).tools.find(t => t.name === 'browser_click')
  if (!click?.inputSchema.properties?.target) throw Error('请核对点击参数')
  const ref = before.match(/button "保存草稿".*?ref=([^\]]+)/)?.[1]
  if (!ref) throw Error('找不到保存按钮')
  await invoke('browser_click', { element: '保存草稿', target: ref })
  const after = await invoke('browser_snapshot')
  if (!after.includes('button "已保存"')) throw Error('状态未更新')
  console.log('保存草稿 → 已保存')
} finally {
  await client.close()
  page.close()
}
```

```sh
npm init -y
npm install --ignore-scripts @playwright/mcp@0.0.87 @modelcontextprotocol/sdk@1.32.2
node draft.mjs
```

本站在 Node.js 24.22.0 下运行两次，均输出 `保存草稿 → 已保存`。临时页面和客户端随进程关闭。结束后可移除本次练习目录。

有两个容易混淆的值。页面快照中类似 `ref=e2` 的文字是元素引用，本次版本的 `browser_click` 接口接收它的字段名是 `target`。如果直接传 `ref`，参数校验就会失败，页面根本没有收到点击。遇到版本变化，先用 `listTools()` 核对当前工具定义，再从最新快照取引用。示例中的匹配规则只适用于这个单按钮页面。

最后做个反例，删掉页面按钮的 `onclick` 再运行。即使点击工具顺利返回，程序也应该报告“状态未更新”。接入真实的保存流程时，再增加一次重新载入或查询业务记录，确认数据确实落盘。
