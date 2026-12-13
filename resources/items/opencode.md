---
name: OpenCode
summary: 开源编码 Agent，提供可独立运行的服务、客户端 API 与内嵌 SDK，支持围绕会话、工具和插件构建自定义 Agent 界面与自动化流程。
type: project
topic: runtime-and-orchestration
aliases: ["OpenCode SDK", "opencode-ai", "@opencode/sdk", "@opencode/client"]
keywords: ["Agent Harness", "Coding Agent", "会话管理", "插件", "HTTP API", "内嵌 SDK"]
role: agent-harness
delivery: self-hosted
url: https://opencode.ai/v2/docs/build/
anchor: resource-opencode
order: 23
links:
  - label: 开发者文档
    url: https://opencode.ai/v2/docs/build/
  - label: 代码仓库
    url: https://github.com/anomalyco/opencode
  - label: 内嵌 SDK
    url: https://opencode.ai/v2/docs/build/sdk
  - label: JavaScript 客户端
    url: https://opencode.ai/v2/docs/build/client/
maintainer: Anomaly 与社区
form: 开源编码 Agent、独立服务与可嵌入 SDK
license: MIT（OpenCode 仓库）
updatedAt: '2026-12-14'
reviewedAt: '2026-09-28'
capabilities:
  - id: session-state
    scope: SDK 提供显式会话资源，用于组织交互；应用需独立规划业务状态和项目文件的管理。
    source: https://opencode.ai/docs/build/sdk
  - id: execution-events
    scope: 客户端支持实时事件订阅；官方说明该订阅不回放历史事件，不能代替持久审计记录。
    source: https://opencode.ai/docs/build/client/
---

## 背景与目标

OpenCode 是开源编码 Agent，除终端和桌面交互外，也提供供其他应用复用的执行能力。开发者可以扩展现有 Agent、连接独立服务，或把 OpenCode 嵌入自己的程序，构建定制界面和工作流。项目仓库采用 MIT 许可证。[项目仓库](https://github.com/anomalyco/opencode) · [开发入口](https://opencode.ai/v2/docs/build/) · [许可证](https://github.com/anomalyco/opencode/blob/dev/LICENSE)

## 核心能力

- **会话执行**：创建会话、提交任务并订阅执行事件，让外部应用展示和控制 Agent 工作。
- **插件扩展**：通过插件增加工具、命令、Agent 及自定义行为，也可调整模型与工具配置。
- **程序化接入**：提供 HTTP API 的 TypeScript 客户端，以及直接在应用进程中运行的 SDK。[客户端](https://opencode.ai/v2/docs/build/client/) · [SDK](https://opencode.ai/v2/docs/build/sdk)

## 核心概念与工作方式

v2 的 `@opencode/client` 通过网络连接 OpenCode 服务，调用会话等 API 并消费事件流。`@opencode/sdk` 则在应用内创建宿主，通过内存中的 HTTP 路由处理调用，不另外打开 HTTP 监听端口。两者共享接口约定，分别面向独立服务与进程内嵌入。[客户端机制](https://opencode.ai/v2/docs/build/client/) · [SDK 机制](https://opencode.ai/v2/docs/build/sdk)

## 使用场景与接入方式

可用于自定义编码界面、内部开发工具和自动化任务。已有 OpenCode 服务时，使用客户端连接其地址；需要控制整个宿主生命周期时，使用 SDK 创建实例，配置工作目录和插件，并在结束时关闭实例。插件也可直接扩展现有 OpenCode 交互，而不另建应用。[接入方式](https://opencode.ai/v2/docs/build/) · [宿主管理](https://opencode.ai/v2/docs/build/sdk)

## 两种接入方式怎样划分责任

假设团队准备做一个内部开发助手。第一版只有一个本地进程，用户关闭应用后可以停止执行。第二版有一个长期运行的服务，多个浏览器页面会临时接入。两种设计都需要展示会话和工具，但进程的所有者不同。

| 问题 | 连接已有服务 | 在应用内创建宿主 |
| --- | --- | --- |
| 谁负责启动 | 部署服务的一方 | 当前应用 |
| 页面关闭时怎么办 | 解绑页面订阅，单独判断服务端任务状态 | 按应用约定关闭持有的资源 |
| 发生断线先查什么 | 服务是否仍在运行，会话有没有新结果 | 应用实例是否已经销毁 |
| 验收重点 | 重连后状态能否补齐 | 连续创建和关闭是否释放资源 |

[客户端](https://opencode.ai/docs/build/client/)适用于通过接口使用已有服务。[内嵌 SDK](https://opencode.ai/docs/build/sdk) 创建的宿主有自己的生命周期。文档给出显式资源管理和调用 `close()` 的释放方法。即使主任务抛错，也要为清理动作留出执行位置。

### 实时事件为什么会出现空白

JavaScript 客户端文档说明订阅面向实时事件，来源失败会结束当前订阅。晚加入的订阅者不能指望自动补回先前内容。[事件订阅约定](https://opencode.ai/docs/build/client/)

考虑一次测试输出。页面收到“测试已启动”，随后断网。执行端在这段时间已经结束，页面回来时看到了新的连接事件。后者只说明连接可用。如果前端等着旧的完成通知再次到达，进度条可能一直停在运行中。

以下是本站建议的重连过程，伪代码省略具体版本的字段和请求方法。

```text
连接恢复
  重新建立订阅，暂存新事件
  获取目标会话的当前记录
  用记录重建列表，合并可识别的增量
  若顺序不确定或记录有缺口，再读取当前状态
  核对测试退出值及工作区中的补丁
```

先读历史再建立订阅，中间仍可能错过变化。先订阅再读也需要处理重复事件。若数据没有可靠顺序，可让事件触发重新读取，将当前状态作为显示依据。为高频事件合并刷新请求，避免每个输出片段都触发一次全量加载。

### 一次断线验收

在临时目录里准备一个输出两段日志的测试任务。第一个页面只看前半段，第二个页面在任务结束后才连接。再让第一个页面重连。两个页面应能指向同一会话、同一产物和同一终态。累计日志行数不应因反复重连而增长。

另做一次取消实验。分别记录用户点击取消、执行端确认、子进程退出和目录清理完成的时间。关闭标签页只能说明观察者离开了。若任务是否继续有业务要求，需要向执行端单独核实。对照 [Codex 的分轮展示](codex.md)可进一步检查交互界面的状态模型。
