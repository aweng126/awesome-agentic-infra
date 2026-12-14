---
name: OpenAI Dots
summary: ChatGPT 中持续处理事务的个人 Agent，结合记忆、云电脑、应用连接与后台任务，在多轮交流之间推进工作，并可委派 ChatGPT Work 或 Codex 执行任务。
type: project
topic: runtime-and-orchestration
role: agent-product
delivery: managed
aliases: [Dots, ChatGPT Dots, OpenAI 个人 Agent]
keywords: [Personal Agent, 通用 Agent, 个人助理, 持续任务, 云电脑, 后台任务, 托管服务]
url: https://learn.chatgpt.com/docs/dots
anchor: resource-openai-dots
order: 42
links:
  - label: 产品概览
    url: https://learn.chatgpt.com/docs/dots
  - label: 入门文档
    url: https://learn.chatgpt.com/docs/dots/getting-started
  - label: 任务与记忆
    url: https://learn.chatgpt.com/docs/dots/tasks-and-memory
  - label: 电脑与应用
    url: https://learn.chatgpt.com/docs/dots/computers-and-apps
  - label: 联系渠道
    url: https://learn.chatgpt.com/docs/dots/channels
  - label: 权限与运行控制
    url: https://learn.chatgpt.com/docs/dots/controls
maintainer: OpenAI
form: ChatGPT 内的托管个人 Agent
status:
  label: 按套餐、地区和工作区开放，Plus 逐步推出
  source: https://learn.chatgpt.com/docs/dots#access
  checked: '2026-12-14'
updatedAt: '2026-12-14'
reviewedAt: '2026-12-14'
capabilities:
  - id: persistent-personal-memory
    scope: Dots 使用相关 ChatGPT 记忆与自身保存的工作笔记延续偏好和职责；两类记忆不同，且笔记不是完整对话转录。
    source: https://learn.chatgpt.com/docs/dots/tasks-and-memory
  - id: account-connection
    scope: 已启用且获准的插件使用所连接账号的权限。连接聊天渠道后，邮箱和本地电脑仍需分别配置。
    source: https://learn.chatgpt.com/docs/dots
  - id: execution-environment-choice
    scope: 可以在已连接的电脑上委派本地任务，也可在预先配置的 Codex 云环境新开编码任务。切换选择不会搬迁已有任务。
    source: https://learn.chatgpt.com/docs/dots/tasks-and-memory
  - id: task-activity-view
    scope: Activity 用于查看任务进度、文件、结果及待用户决定的事项；界面展示不代表完整遥测和审计。
    source: https://learn.chatgpt.com/docs/dots/controls
  - id: human-review
    scope: 可能影响账户或共享信息的操作接受权限和安全检查，必要时用户审批或亲自完成；连接应用不等同于授权其所有操作。
    source: https://learn.chatgpt.com/docs/dots/controls
---

## 背景与目标

Dots 是 ChatGPT 中面向持续事务的个人 Agent。用户可以交给它一项长期职责，例如跟进项目或准备会议材料，之后继续补充信息、调整方向，由同一个 dot 接续工作。[官方更新介绍](https://learn.chatgpt.com/docs/whats-new/september-28-october-2-2026)

## 核心能力

- **持续任务与记忆**：结合相关 ChatGPT 记忆和自身保存的笔记跟进工作，支持定时任务及受支持的事件触发。[任务与记忆](https://learn.chatgpt.com/docs/dots/tasks-and-memory)
- **云端执行与应用连接**：拥有云电脑和浏览器，通过插件使用已授权应用；也可连接用户电脑处理本地文件、代码与应用。[入门文档](https://learn.chatgpt.com/docs/dots/getting-started)
- **并行与委派**：将工作拆给后台 Agent，也可委派 ChatGPT Work 或 Codex。用户在 Activity 中查看进度、产物和需要介入的事项。[任务与记忆](https://learn.chatgpt.com/docs/dots/tasks-and-memory)

## 核心概念与工作方式

例如，从 ChatGPT 切到已连接的 Slack，联系的仍是同一个 dot。它可以沿用已知的偏好，各处的可见消息分别保留。提醒它“把风险放在周报第一段”，与请它把一段私聊内容转到团队频道，涉及的授权不同。[联系渠道](https://learn.chatgpt.com/docs/dots/channels) · [任务与记忆](https://learn.chatgpt.com/docs/dots/tasks-and-memory)

联系渠道、数据来源和执行电脑需要分别检查。能从 Slack 收到请求时，还要看所需的插件是否启用、连接了哪个账号，以及该账号能否读取目标文件。[应用与电脑](https://learn.chatgpt.com/docs/dots/computers-and-apps)

用户通过对话设定职责，在 Activity 和 Scheduled 中管理执行与计划。涉及账户操作或信息共享时，系统依据指令、权限与规则进行操作审查，并在需要时请求用户决定。[运行控制](https://learn.chatgpt.com/docs/dots/controls)

## 使用场景与接入方式

适用于持续资料整理、项目跟进及需要多次补充信息的个人工作。可从 ChatGPT 桌面应用、桌面浏览器或新版手机应用创建 dot。手机浏览器暂不支持这一步。按需连接应用、联系渠道或本地电脑。[开始使用](https://learn.chatgpt.com/docs/dots/getting-started)

可用性取决于套餐、地区和工作区配置。Plus 仍在逐步推出，符合条件的账号也可能暂未显示入口。核算用量时，官方对 Pro 和 Business Premium 区分了与 dot 对话和委派工作。交给 Work 或 Codex 的任务仍按相应产品计算用量。具体以[开放范围与用量说明](https://learn.chatgpt.com/docs/dots#access)为准。

### 关掉电脑，哪份周报还能继续

假设要从一份公告和一个代码仓库整理周报。先按[任务执行位置](https://learn.chatgpt.com/docs/dots/tasks-and-memory)把它拆成三段，再判断合上电脑会影响哪一步。

| 工作 | 必要的输入 | 本机离线后 |
| --- | --- | --- |
| 从已经交给 dot 的公告整理提纲 | 云端可读的文件 | 云端工作可继续，若需要登录或确认仍要等待 |
| 核对仅存在本机的未提交补丁 | 原电脑的工作区和本地工具 | 需要这台电脑在线并打开 ChatGPT 应用 |
| 从已提交代码生成变更摘要 | 已配置仓库与启动步骤的 Codex 云环境 | 可在云端新建任务，先确认目标提交已经同步 |

选择另一台电脑不会把已有任务一起搬过去。可把“提纲已写好”和“补丁已核对”分成两条进度。用[工作树实验](qwen-code.md#实验对照提交暂存区和两个工作目录)先确认哪一版代码能从提交恢复，再决定是否能换环境复核。

### 两项工作并行时，只改其中一项

假设你同时在整理两份虚构材料。给同一个 dot 两个明确命名的任务，要求只生成草稿，在完成前先列出提纲。等两项都有初稿，再给出一次只涉及其中一项的变更。可在[任务与记忆说明](https://learn.chatgpt.com/docs/dots/tasks-and-memory)中了解后台任务的处理方式。

| 任务 | 初始约定 | 中途补充 | 最后应检查 |
| --- | --- | --- | --- |
| 甲组简报 | 从三条公告各取一句 | 第二条已撤回，改用更正稿 | 能追溯到更正稿，旧数字消失 |
| 乙组议程 | 按原公告顺序列出三个讨论题 | 无 | 三题顺序和原有出处不变 |

打开 [Activity](https://learn.chatgpt.com/docs/dots/controls)，分别核对两个任务的进展、待回答问题和实际产物。若乙组也被改动，先看补充指令是否说清了任务名和作用范围。再将一句“以后都改用更正稿”改成“仅替换甲组简报中的第二条”，比较两份结果。这个练习只检查委派范围，无需连接真实工作区或发送简报。
