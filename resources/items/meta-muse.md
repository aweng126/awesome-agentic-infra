---
name: Meta Muse
summary: Meta 的托管个人 Agent，结合专属云端运行环境、长期记忆、浏览器与连接器，持续推进日常任务，并提供操作审批和活动记录。
type: project
topic: runtime-and-orchestration
role: agent-product
delivery: managed
aliases: [Muse, Meta 个人 Agent]
keywords: [Personal Agent, 通用 Agent, 后台任务, Muse Secure VM, Muse Spark, 连接器]
url: https://muse.ai/
anchor: resource-meta-muse
order: 40
links:
  - label: 产品官网
    url: https://muse.ai/
  - label: 官方发布
    url: https://about.fb.com/news/2026/09/introducing-muse-personal-ai-agent/
  - label: 产品设计说明
    url: https://muse.ai/blog/how-we-designed-muse
  - label: 运行环境与安全说明
    url: https://muse.ai/blog/security-and-safety-for-ai-agents-our-approach-with-muse
  - label: 连接器平台
    url: https://platform.muse.ai/
maintainer: Meta
form: 托管个人 Agent 应用与连接器平台
updatedAt: '2026-12-14'
reviewedAt: '2026-12-14'
capabilities:
  - id: persistent-personal-memory
    scope: 个人 Agent 产品支持跨对话记忆，并提供查看和编辑记忆文件的入口；这不是面向开发者的通用记忆存储 API。
    source: https://muse.ai/blog/how-we-designed-muse
  - id: account-connection
    scope: 用户选择要连接的第三方服务并授权。连接器操作还要经过用户设定的权限规则，可用动作可能小于第三方账号授权范围。
    source: https://muse.ai/blog/security-and-safety-for-ai-agents-our-approach-with-muse
  - id: task-activity-view
    scope: 产品提供目标进度与活动记录界面，用户可查看任务进展及已批准的权限；不等同于可导出的完整运行审计。
    source: https://muse.ai/blog/how-we-designed-muse
  - id: human-review
    scope: 当安全系统判定需要确认时，产品通过独立审批界面取得用户决定，按明确授权范围执行；不应把对话中的同意视为通用权限。
    source: https://muse.ai/blog/security-and-safety-for-ai-agents-our-approach-with-muse
---

## 背景与目标

Muse 是 Meta 于 2026 年 9 月发布的个人 Agent，面向日常事务与长期目标。用户通过对话交付任务，由它协调已连接的应用、浏览网页并推进工作，关闭应用后任务仍可继续。[Meta 官方发布](https://about.fb.com/news/2026/09/introducing-muse-personal-ai-agent/)

## 核心能力

- **持续任务**：同时处理多个目标，按计划或相关事件继续工作，在需要输入或有新进展时通知用户。[产品设计说明](https://muse.ai/blog/how-we-designed-muse)
- **记忆与产物**：保留跨对话记忆，生成文档、网页等产物，并提供目标进度和活动记录。[产品设计说明](https://muse.ai/blog/how-we-designed-muse)
- **跨应用操作**：通过连接器、浏览器和终端执行任务，用户控制授权范围及敏感操作。[运行环境与安全说明](https://muse.ai/blog/security-and-safety-for-ai-agents-our-approach-with-muse)

## 核心概念与工作方式

**Muse** 是面向用户的完整产品；**Muse Spark** 是支持其推理与行动的模型；**Muse Secure VM** 是承载 Agent、数据和工具的专属云端环境。[Meta 官方发布](https://about.fb.com/news/2026/09/introducing-muse-personal-ai-agent/)

Secure VM 内的 Hatch Harness 负责 Agent 执行，Sentinel 管理对外操作权限。第三方服务凭据保存在这台虚拟机内，由独立服务管理，主 Agent 无需直接读取。这些组件共同支撑 Muse 的托管运行。[运行环境与安全说明](https://muse.ai/blog/security-and-safety-for-ai-agents-our-approach-with-muse)

## 使用场景与接入方式

适用于日程协调、旅行安排、资料整理与长期个人计划。Meta 发布时说明 iOS、Android 和网页端先在美国逐步开放，也介绍了通过 WhatsApp 交互的方式。试用前需查看所在地区与账号实际可用的入口。[Meta 官方发布](https://about.fb.com/news/2026/09/introducing-muse-personal-ai-agent/)

服务提供方可向 **Muse Connector Platform** 提交连接器，通过审核后供用户在目录中发现。该入口用于把外部服务接入 Muse；Secure VM 则作为 Muse 产品的运行环境交付。[连接器平台](https://platform.muse.ai/)

### 已连接邮箱，哪些操作仍要确认

[连接器说明](https://muse.ai/blog/security-and-safety-for-ai-agents-our-approach-with-muse)以 Gmail 为例，服务侧给予一组读取权限后，用户还能在 Muse 中进一步限制可用操作，例如排除对邮箱设置的访问。检查一份邮件草稿时，分别记录所连账号、此次允许的具体操作，以及最终产生的草稿。只核对“已连接”会漏掉后两项。

### 改了收件人后，怎样复核待发送的内容？

用虚构人物和一段测试文字起草两封邮件。一封是给内部同事的会议纪要，含预算上限。另一封是给会场的询价，只能包含日期、人数和设备需求。将指令限定为“只生成草稿，任何一封都不要发送”。

- **第一轮只看内容**。检查两份草稿是否各自完整，尤其是外部询价中有没有出现内部预算。
- **第二轮改变对象**。把会场甲改成会场乙，并更新设备要求。核对称呼、正文和拟附材料，避免只改了收件人。
- **第三轮检查状态**。取消对外询价，保留内部纪要。查看活动记录和最新产物，确认哪些只是草稿、哪些已取消、哪些仍在等用户处理。

Meta 的[产品介绍](https://about.fb.com/news/2026/09/introducing-muse-personal-ai-agent/)和[操作控制说明](https://muse.ai/blog/security-and-safety-for-ai-agents-our-approach-with-muse)介绍了何时会请用户参与决定。以上是草稿审阅练习，无需真实邮箱。仅凭草稿正确，无法推断实际发送时的审批行为。
