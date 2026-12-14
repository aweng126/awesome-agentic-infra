---
name: Manus Cue
summary: Manus 的个人 Agent 产品。多个 Agent 可在群聊里分工，共享账号记忆，分别设置角色指令。任务可使用云电脑或获准使用的本地 Mac。
type: project
topic: runtime-and-orchestration
role: agent-product
delivery: managed
aliases: [Cue, Manus 个人 Agent]
keywords: [Personal Agent, 通用 Agent, 个人助理, 多 Agent 协作, 群聊, 托管服务]
url: https://cue.im/
anchor: resource-manus-cue
order: 41
links:
  - label: 产品官网
    url: https://cue.im/
  - label: Manus 2.0 与 Cue 发布介绍
    url: https://manus.im/blog/introducing-manus-2-0
  - label: 注册与登录
    url: https://help.cue.im/en/articles/18457300-how-can-i-sign-up-or-sign-in-to-cue
  - label: 多 Agent 协作
    url: https://help.cue.im/en/articles/18457315-how-can-i-work-with-multiple-agents-in-a-cue-group
  - label: 记忆与角色指令
    url: https://help.cue.im/en/articles/18457316-how-do-memory-dream-and-instructions-work-in-cue
  - label: Manus Agents API
    url: https://open.manus.ai/docs/v2/agents-overview
maintainer: Manus
form: 托管个人 Agent 应用
status:
  label: 新用户注册无需邀请码
  source: https://help.cue.im/en/articles/18457300-how-can-i-sign-up-or-sign-in-to-cue
  checked: '2026-12-14'
updatedAt: '2026-12-14'
reviewedAt: '2026-12-14'
capabilities:
  - id: persistent-personal-memory
    scope: 账号下多个 Agent 共用 Memory 中的事实与偏好。每个角色长期遵循的指令单独设置。
    source: https://help.cue.im/en/articles/18457316-how-do-memory-dream-and-instructions-work-in-cue
  - id: account-connection
    scope: 在 Apps 中连接并授权具体应用。存在多个已连接账号时，需指定任务使用哪一个。
    source: https://help.cue.im/en/articles/18457320-how-can-i-connect-and-manage-apps-in-cue
  - id: execution-environment-choice
    scope: 可打开 Agent 的云电脑，也可在 Mac 客户端选择本机执行，按设备上的授权设置操作。
    source: https://help.cue.im/en/articles/18457414-how-can-i-use-my-cue-agent-s-computer-and-manage-files
  - id: human-review
    scope: 在 Mac 上选择本机执行时可要求逐次确认。其他操作的审批以实际权限和请求提示为准。
    source: https://help.cue.im/en/articles/18457524-how-can-i-manage-my-cue-agent-s-permissions
  - id: budget-governance
    scope: 可在任务中说明消费上限和币种。支付授权和可核验的限额以 Wallet 控件为准，不能据对话推断强制拦截。
    source: https://help.cue.im/en/articles/18457487-how-can-i-manage-my-agent-s-wallet-and-purchases
---

## 背景与目标

Cue 是 Manus 推出的独立个人 Agent 应用，与 Manus 共用基础设施。它面向直接委派任务的用户，将通信身份、执行电脑和协作入口组合成可以使用的个人助理。[发布介绍](https://manus.im/blog/introducing-manus-2-0)

## 核心能力

- **协作**。在同一群聊中给不同 Agent 分配调研、核对、撰写等角色，指定任务顺序、交付物和最终决策人。[群聊分工](https://help.cue.im/en/articles/18457315-how-can-i-work-with-multiple-agents-in-a-cue-group)
- **记忆和指令**。同一账号的 Agent 共享 Memory。将常用事实和偏好放在这里，把某个角色长期遵循的写作要求放在该 Agent 的 Instructions 中。[记忆说明](https://help.cue.im/en/articles/18457316-how-do-memory-dream-and-instructions-work-in-cue)
- **执行位置**。可以打开 Agent 的云电脑查看进展。要操作自己的 Mac，在 Cue for Mac 选择本机，按任务决定是否允许或逐次确认。[电脑与文件](https://help.cue.im/en/articles/18457414-how-can-i-use-my-cue-agent-s-computer-and-manage-files) · [操作授权](https://help.cue.im/en/articles/18457524-how-can-i-manage-my-cue-agent-s-permissions)

## 核心概念与工作方式

假设调研和写作由两个 Agent 分别承担。两者都要知道活动有 20 人，可以把人数放进共同材料。只有写作角色需要使用三段式摘要，就在它的指令中约定版式。若把仅限调研人查看的内容放进共享记忆，新建一个写作 Agent 也不能把这份资料隔开。

Manus 将 Cascade 称为内部 Agent Harness，用于按项目需要引入专业能力。用户在 Cue 中看到的是协作界面，具体任务还依赖账号、工具和执行位置。[架构介绍](https://manus.im/blog/introducing-manus-2-0)

## 使用场景与接入方式

[发布时的介绍](https://manus.im/blog/introducing-manus-2-0)写的是邀请体验。按 [Cue 当前注册指南](https://help.cue.im/en/articles/18457300-how-can-i-sign-up-or-sign-in-to-cue)，新用户可以免邀请码注册，仍需完成首次设置。使用原 Manus 账号时注意原来的登录方式，两个产品的订阅和用量分开管理。[账号与订阅](https://help.cue.im/en/articles/18457236-how-are-cue-and-manus-accounts-and-subscriptions-related)

### 先核对任务用的是谁的账号

| 任务 | 动手前先确认 |
| --- | --- |
| 汇总发来的报价 | [Agent 自有邮箱](https://help.cue.im/en/articles/18457434-how-can-i-use-my-cue-agent-s-email-and-connect-gmail)和[连接的应用账号](https://help.cue.im/en/articles/18457320-how-can-i-connect-and-manage-apps-in-cue)是不同的来源。注明要读取的邮箱和日期范围 |
| 通过电话联系场地 | [Agent 号码](https://help.cue.im/en/articles/18457418-how-can-i-get-a-phone-number-for-my-cue-agent)有单独的订阅和有效期。先核对绑定的是哪个 Agent，别与个人登录号码混淆 |
| 在预算内筛选候选 | 可以只做报价对比。若另行委托采购，文字预算、[Wallet 的实际授权和付款确认](https://help.cue.im/en/articles/18457487-how-can-i-manage-my-agent-s-wallet-and-purchases)要分别核对 |

### 从对话转到开发接口

按 [Manus Agents API](https://open.manus.ai/docs/v2/agents-overview)，`agent.list` 或 `agent.detail` 返回的 `task_id` 对应 Agent 的主会话。要查看执行中拆出的工作，用 `task.list` 按 `agent_subtask` 范围查询，并指定 `agent_id`。核对某份材料时保留产生它的子任务编号，避免把主会话的进度摘要当成文件本身。

### 改过报价后，演示稿还在推荐原来的场地吗？

参考 [Cue 的群聊协作示例](https://help.cue.im/en/articles/18457315-how-can-i-work-with-multiple-agents-in-a-cue-group)，用两份虚构报价试一次交接。只做材料，不预订。场地甲每场 8,000 元，场地乙 8,600 元，预算 9,000 元。两处都满足人数要求，优先选择总价更低的场地。

| 接手者 | 第一轮交付 | 收到甲方更正稿后的操作 |
| --- | --- | --- |
| 调研 | 抄录报价和包含项目 | 标记另收设备费 1,500 元，附更正稿 |
| 筛选 | 甲更便宜，两家都在预算内 | 甲合计 9,500 元，只有乙符合预算 |
| 制作演示稿 | 推荐甲，列出备选乙 | 同步更新标题、费用表和推荐理由 |

在第一版演示稿完成后再补发更正资料。最后只看成稿，能否找到 1,500 元的出处、9,500 元的计算过程和选择乙的理由？若标题仍写甲，先查筛选结果是否传到制作环节。若费用表已经改对，重点检查同一份成稿中有哪些地方还引用了旧结论。
