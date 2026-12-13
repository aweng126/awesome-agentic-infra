---
name: Browserbase
summary: 承载 Agent 网页交互任务的云浏览器平台，可通过 API 创建、控制和观察浏览器会话，并接入 Playwright、Puppeteer 和 Selenium。
type: project
topic: sandbox-and-execution
aliases: []
keywords: ["云浏览器", "浏览器自动化", "Playwright", "Puppeteer", "Selenium", "会话回放"]
role: browser-service
delivery: managed
url: https://docs.browserbase.com/welcome/introduction
anchor: resource-browserbase
order: 1
links:
  - label: 官网
    url: https://www.browserbase.com/
  - label: 文档
    url: https://docs.browserbase.com/welcome/introduction
  - label: 快速开始
    url: https://docs.browserbase.com/welcome/quickstarts/playwright
  - label: API 与 SDK
    url: https://docs.browserbase.com/reference/introduction
maintainer: Browserbase
form: 托管浏览器与浏览器 Agent 平台
updatedAt: '2026-12-14'
reviewedAt: '2026-12-03'
capabilities:
  - id: browser-session-management
    scope: 提供云端浏览器会话的创建、连接与管理接口；使用方负责确保访问已获授权。
    source: https://docs.browserbase.com/welcome/introduction
  - id: browser-observability
    scope: 提供会话实时观察、回放与运行日志，供排查问题；采集与留存需符合数据权限。
    source: https://docs.browserbase.com/platform/browser/observability/observability
---

## 背景与目标

Browserbase 面向需要访问网页、填写表单和提取信息的应用，将浏览器运行环境以云服务方式提供给开发者。Agent 可以通过已有自动化代码连接远程浏览器，让网页操作成为经授权的任务流程中的一个执行步骤。平台还提供网页搜索、内容获取、部署浏览器 Agent 的 Functions 等入口；这里重点介绍其浏览器执行能力。[平台概览](https://docs.browserbase.com/welcome/introduction)

## 核心能力

- **会话管理**：通过 API 创建浏览器会话，取得连接地址，再接入 Playwright、Puppeteer 或 Selenium 等自动化工具。[Playwright 入门](https://docs.browserbase.com/welcome/quickstarts/playwright)
- **跨会话数据复用**：使用 Context 保存 Cookie、本地存储与网站认证数据，为后续会话延续已登录的浏览环境。[Contexts](https://docs.browserbase.com/platform/browser/core-features/contexts)
- **运行观察**：通过实时画面、会话回放、控制台日志和网络事件，查看网页交互的执行过程。[可观测性](https://docs.browserbase.com/platform/browser/observability/observability)

## 核心概念与工作方式

Session 是一次实际运行的浏览器会话。应用创建 Session 后，可以使用返回的连接地址控制网页，并以会话标识查询状态与日志。Browserbase 负责提供浏览器实例，页面点击、填写和信息读取则由连接它的代码或 Agent 驱动。[连接流程](https://docs.browserbase.com/welcome/quickstarts/playwright)

Context 独立于单次 Session，用于保存浏览器用户数据。应用应按授权与数据管理要求使用持久化环境；官方说明 Context 不包含 HTTP 缓存或 `sessionStorage`，且保存的信息可能涉及敏感数据。网站自身仍可让登录凭据失效，应用需要识别重新认证的情况。[数据持久化](https://docs.browserbase.com/platform/browser/core-features/contexts)

## 使用场景与接入方式

典型用途包括网页资料收集、表单处理、浏览器 Agent 和端到端测试。需要自然语言驱动网页操作时，可以结合 Browserbase 的 Stagehand；已有自动化脚本也可以直接使用云浏览器。[平台与集成入口](https://docs.browserbase.com/welcome/introduction)

接入时创建账号和 API Key，安装 Browserbase SDK 与相应的浏览器控制库，完成“创建会话 → 连接浏览器 → 执行操作 → 结束会话”的调用流程。官方教程同时提供 Python 和 Node.js 示例。[快速开始](https://docs.browserbase.com/welcome/quickstarts/playwright)

### 用一项显示偏好验证跨会话保留

在自己的测试站点放一个“紧凑视图”开关。打开时向 `localStorage` 写入 `layout=compact`，同时把本次向导页码 `step=2` 写进 `sessionStorage`。整个练习只用虚构偏好，避免真实账号与客户数据。

| 会话 | 配置和动作 | 重开同源页面后要检查什么 |
| --- | --- | --- |
| A | 用新 Context 并启用 `persist: true`，设置偏好后正常结束 | 结束前两项均能读到 |
| B | 等保存同步完成，用同一 Context 新建会话 | 仍为紧凑视图，向导页码应重新开始 |
| C | 换一份全新的 Context | 两项都应使用页面默认值 |

[Contexts 文档](https://docs.browserbase.com/platform/browser/core-features/contexts)说明了保存范围、持久化开关及会话结束后的同步等待。若 B 读不到偏好，先核对两次访问的协议、主机和端口，再核对 Context 标识、保存设置和结束时间。页面若会主动重写默认值，先记录初始化之前读到的值。

可用 [Playwright MCP](playwright-mcp.md#实验从快照找到按钮再验证变化)检查界面。按钮显示“已保存”只证明页面给出了反馈，跨会话读回的结果才能回答偏好是否保留。托管会话可能产生费用，实验后结束会话并按需清理测试 Context。
