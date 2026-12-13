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

### 初始会话为什么值得单独设计

[原文的环境设计](https://www.anthropic.com/research/effective-harnesses-for-long-running-agents)针对跨越多个上下文窗口的开发任务。初始会话能够看到完整需求，适合将其拆成可重复检查的行为，准备启动脚本，并留下后续执行者能够读取的记录。后续会话只接一项有限变更，先确认现有环境是否工作，再修改代码。

以筛选资源的网页为例，“搜索已经完成”很难验证。可以改写成“输入一个已知项目名，列表仅保留匹配项目。清空输入后恢复原列表。刷新页面后仍能按链接中的关键词重现结果”。这三条都能独立检查。若第三项失败，交接时就能说明问题在 URL 恢复，接班者无需重新实现整个搜索框。

| 原作者讨论的问题 | 在自己的项目里怎样观察 | 可留下的证据 |
| --- | --- | --- |
| 单轮尝试过多工作 | 多个页面一起改，退出时无法单独验收 | 一个功能的最小差异和可回退版本 |
| 过早宣布完成 | 界面出现了输入框，实际操作无效果 | 从输入到清空的操作记录和预期结果 |
| 接班者重做已完成部分 | 用旧基线启动，重复修改同一组件 | 基线提交、变更记录、当前待办 |
| 环境变更导致旧功能失效 | 上一轮通过，重启后无法启动应用 | 启动入口、依赖版本和最小检查 |

### 一份可以交给下一轮的记录

以下为本站设计的简化示例。把“历史上通过”与“本轮重验通过”分别记录，避免昨天的结果覆盖今天的回归。

```json
{
  "feature": "search-restore",
  "base": "catalog-v2",
  "steps": ["输入 E2B", "刷新页面", "清空输入"],
  "observed": "刷新后显示全部项目",
  "next": "检查初始化时读取查询参数的顺序",
  "verified": false
}
```

当网页依赖登录状态、后台任务或远程数据时，记录中还要说明演练使用的测试身份和数据版本。不要把真实凭据或用户数据写进进度文件。工作区清理前，确认记录和产物可由另一台机器取回。

## 阅读与实践

选一个包含几个相互独立功能的小项目。完成一项后换到空白会话，只交付仓库、启动说明和进度记录。让新会话先复现测试，再挑选下一项工作。若新会话仍须询问上次执行者，就把缺失的环境条件、验收方法或待处理项补进交接说明。

这种交接依赖可复现的工作产物。对已经提交到外部系统的操作，还要另行核对回执。延伸阅读 [Claude Agent SDK](claude-agent-sdk.md) 和 [长任务恢复指南](../../notes/durable-execution.md)。

### 如何判断这套方法是否适用

先找两个规模相近的任务，一个允许一次执行到底，一个强制在功能完成一半时换会话。给两者相同的总时间预算，记录第二个任务重新定位问题用了多久、重复修改了哪些文件、是否退化了之前通过的功能。再去掉启动脚本或进度文件中的一项，观察哪类交接成本上升。

这种方法更适合有明确增量目标和可观察结果的开发。探索性研究可能会改变原始目标，强行冻结清单会鼓励执行者继续验证已经失效的假设。此时需要版本化目标和废弃理由。原文描述的是特定开发环境下的实践经验，不能据此承诺某种交接格式在任意模型或项目中都有同样收益。
