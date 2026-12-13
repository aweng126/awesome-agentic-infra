---
name: "ReAct: Synergizing Reasoning and Acting in Language Models"
summary: 将推理、行动和外部反馈交替组织的研究。可用来理解工具结果如何改变下一步决策，以及为何需要观察任务过程。
type: paper
topic: runtime-and-orchestration
aliases: [ReAct]
keywords: [执行循环, 工具调用, 交互决策]
url: https://arxiv.org/abs/2210.03629
anchor: resource-react-paper
order: 101
publication: 2023，ICLR
reviewedAt: '2026-12-14'
updatedAt: '2026-12-14'
links:
  - label: 作者论文
    url: https://arxiv.org/abs/2210.03629
  - label: 会议论文
    url: https://openreview.net/pdf?id=WE_vluYUL-X
---

## 研究问题

一个助手要核对两家公司的成立顺序。查到第一家公司的资料后，它发现同名公司有三家。此时如果照原计划继续查年份，最后可能比较了两个错误的主体。怎样让一次外部查询的结果改变后续行动？

## 主要工作

[ReAct 论文](https://arxiv.org/abs/2210.03629)把推理与行动安排在同一交互序列中。模型可以利用外部返回的新信息调整计划，也可以在信息不足时继续查询。作者在多跳问答、事实核查和交互决策环境中考察这种方式。

## 适用场景

用它理解需要逐步补齐信息的任务。可以对照两次运行，一次提供明确的公司全称，一次只给简称。检查助手有没有在歧义出现时暂停比较、补查证据或向用户提问。验收时记录可观察的请求、返回来源和最终结论即可。

## 论文与实现

[ICLR 2023 版本](https://openreview.net/pdf?id=WE_vluYUL-X)适合阅读研究设计和实验条件。落地时，工具权限、失败重试和跨进程恢复需要在应用中另行设计。参阅 [Agent Harness 导览](../../notes/agent-harness.md)。
