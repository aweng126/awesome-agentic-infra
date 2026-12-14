---
name: LightVela
summary: 腾讯轻量云团队的托管个人 Agent 产品，在云端持续运行 Hermes Agent，通过网页和聊天软件接收任务，支持长期记忆、技能扩展与定时执行。
type: project
topic: runtime-and-orchestration
role: agent-product
delivery: managed
aliases: [腾讯 LightVela, 云端 Hermes Agent]
keywords: [Personal Agent, 通用 Agent, Hermes Agent, 长期记忆, 定时任务, 聊天通道]
url: https://lightvela.com/
anchor: resource-lightvela
order: 43
links:
  - label: 产品官网
    url: https://lightvela.com/
  - label: 产品介绍
    url: https://lightvela.com/docs/overview
  - label: 配置文档
    url: https://lightvela.com/docs/configuration
  - label: 应用连接器
    url: https://lightvela.com/docs/configuration/connectors/
  - label: 更新日志
    url: https://lightvela.com/changelog
maintainer: 腾讯轻量云团队
form: 托管个人 Agent 服务与可视化管理台
status:
  label: 中国站正式上线，提供订阅服务
  source: https://lightvela.com/changelog
  checked: '2026-12-14'
updatedAt: '2026-12-14'
reviewedAt: '2026-12-14'
capabilities:
  - id: persistent-personal-memory
    scope: 同一托管 Bot 的长期记忆可在不同会话延续，管理台可查看持久记忆和用户画像、调整容量；通过对话维护后需要核对。
    source: https://lightvela.com/docs/configuration/memory/
  - id: account-connection
    scope: 在应用连接器中授权外部账号，再检查实例配置和当前 Bot 的使用权限。标明共用的连接在换账号或断开时会影响实例内全部 Bot。
    source: https://lightvela.com/docs/configuration/connectors/
  - id: scoped-memory
    scope: 长期记忆以当前 Bot 为范围；同一 Bot 的已连接通道可使用共同记忆，其他 Bot 的内容应分别复核。
    source: https://lightvela.com/docs/configuration/memory/
---

## 背景与目标

LightVela 面向希望直接使用个人 Agent、无需自行管理服务器的用户。腾讯轻量云团队将 Hermes Agent 的部署、运行与维护整合为托管服务，用户通过网页配置自己的 Agent，再从日常聊天软件交付任务。[产品介绍](https://lightvela.com/docs/overview)

## 核心能力

- **持续在线与记忆**：Agent 在专属云端环境中持续运行，保留跨会话记忆与文件，不依赖个人电脑保持开机。[产品介绍](https://lightvela.com/docs/overview)
- **多入口交互**：支持网页对话，以及微信、QQ、企业微信、飞书、钉钉等聊天通道；管理台提供通道测试和运行诊断。[配置文档](https://lightvela.com/docs/configuration)
- **可配置的任务能力**：选择模型、安装技能、调整人设，并设置按计划执行的任务。定时任务还支持直接发送通知或运行预设脚本。[配置文档](https://lightvela.com/docs/configuration)、[更新日志](https://lightvela.com/changelog)
- **多个专用 Bot**：在同一个云端 Agent 中配置不同用途的 Bot，各自维护记忆、技能、定时任务、模型和通道配置。[更新日志](https://lightvela.com/changelog)

## 核心概念与工作方式

**LightVela** 提供托管产品和管理界面，**Hermes Agent** 是其托管运行的 Agent，**模型**负责推理与生成，**通道**连接用户所在的聊天软件。用户可以使用套餐提供的模型能力，也可以配置自己的模型服务；技能用于扩展任务能力。[产品介绍](https://lightvela.com/docs/overview)

管理台围绕具体 Bot 组织配置。首次使用先确认模型可用，在网页内即可开始对话。需要从聊天软件发来消息时再接入通道。需要读取外部资料时，单独核对应用连接器和授权账号。[配置文档](https://lightvela.com/docs/configuration)

## 使用场景与接入方式

适用于个人资料整理、定期信息汇总、提醒与日常事务处理。用户从 [产品官网](https://lightvela.com/) 开通服务，通过网页或已连接的聊天软件使用，模型和任务配置在管理台维护。[配置文档](https://lightvela.com/docs/configuration)

中国站提供订阅服务，开通套餐前须按[账号说明](https://lightvela.com/docs/account/)完成实名认证。产品面向直接使用云端 Agent 的用户；官方介绍将“把 Agent 集成到自有网站或应用”列为当前不适合的场景。[产品介绍](https://lightvela.com/docs/overview)、[更新日志](https://lightvela.com/changelog)

### 能收到 QQ 消息，就能读 QQ 邮箱吗？

聊天通道负责收发对话。2026 年 12 月的[更新日志](https://lightvela.com/changelog)另列了 QQ 邮箱连接器，授权后可以搜索和阅读收件箱中的邮件。要做一份公告摘要，先看三个位置。

| 查看位置 | 能确认什么 |
| --- | --- |
| 通道 | 哪个 Bot 能从 QQ 接收整理请求 |
| 应用连接器 | 连接的是哪个邮箱账号，实例配置是否就绪 |
| 当前 Bot | 这个 Bot 是否有权使用该连接，所需操作是否开放 |

[连接器说明](https://lightvela.com/docs/configuration/connectors/)还区分了主 Bot 专用、所有 Bot 共用和有单独使用开关的情况，以各应用卡片为准。若只想让一个 Bot 停用某项能力，先看是否有独立开关。对共用连接改绑或断开，会影响同一实例里的其他 Bot。各 Bot 分别保存记忆，并不能推出每个账号连接也独立。

### 一次临时要求，会变成下周的默认偏好吗？

一份周报平时先列风险，本周临时改为先列进展。要判断助理保存了哪条偏好，可以在同一个 Bot 上做三次短对话。每次都给相同的两条虚构素材，“完成排版”和“样张未确认”。

1. **建立习惯**。请它记住“我的周报默认先列风险”，生成第一份草稿。在管理台看这条偏好被记在哪里。
2. **给出例外**。明确说明“仅本周先列进展”，重新生成。检查标题顺序，同时查看长期偏好有没有被覆盖。
3. **换入口重试**。在另一个已连接的通道新开对话，只说“按平时习惯整理周报”。第一条应回到“样张未确认”。

[记忆管理文档](https://lightvela.com/docs/configuration/memory/)说明了同一 Bot 的通道如何共享记忆，以及如何通过对话增删内容。若第三份仍先列进展，核实是否使用同一个 Bot、是否沿用上次对话，并检查保存的偏好。删掉测试偏好后再看一次管理台。
