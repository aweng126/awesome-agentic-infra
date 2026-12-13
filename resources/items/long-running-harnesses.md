---
name: Effective harnesses for long-running agents
summary: Anthropic 用跨会话软件开发案例说明如何初始化工作区、分解功能、验证进度，并让下一个会话接续任务。
type: article
topic: runtime-and-orchestration
aliases: [长任务 Harness]
keywords: [Coding Agent, 任务交接, 长任务, 功能验收]
url: https://www.anthropic.com/research/effective-harnesses-for-long-running-agents
anchor: resource-long-running-harnesses
order: 102
reviewedAt: '2026-12-14'
updatedAt: '2026-12-14'
links:
  - label: 工程原文
    url: https://www.anthropic.com/research/effective-harnesses-for-long-running-agents
  - label: Agent SDK 文档
    url: https://code.claude.com/docs/en/agent-sdk/overview
---

## 内容概览

长时间开发任务可能跨越多个上下文窗口。下次启动时，助手如何知道环境能否运行、哪些功能真正完成，以及哪些改动尚未验证？[Anthropic 的工程案例](https://www.anthropic.com/research/effective-harnesses-for-long-running-agents)从会话之间如何交接工作入手。

## 主要内容

案例让首次运行的助手准备启动脚本、进度记录和初始版本。后续会话在此基础上逐步实现功能，并把可核验的结果留给下一轮。阅读时关注功能清单如何描述预期行为、结果由谁验证，以及中断后怎样重新建立工作环境。

## 阅读与实践

选一个包含几个相互独立功能的小项目。完成一项后换到空白会话，只交付仓库、启动说明和进度记录。让新会话先复现测试，再挑选下一项工作。若新会话仍须询问上次执行者，就把缺失的环境条件、验收方法或待处理项补进交接说明。

这种交接依赖可复现的工作产物。对已经提交到外部系统的操作，还要另行核对回执。延伸阅读 [Claude Agent SDK](claude-agent-sdk.md) 和 [长任务恢复指南](../../notes/durable-execution.md)。
