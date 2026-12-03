---
name: "MemGPT: Towards LLMs as Operating Systems"
summary: 借鉴操作系统的分层存储思想，在有限上下文窗口内管理不同层级的记忆，提出虚拟上下文管理、记忆层间数据移动和流程中断机制。
type: paper
topic: memory-and-context
aliases: ["MemGPT"]
keywords: ["分层记忆", "虚拟上下文", "上下文窗口", "操作系统", "记忆管理"]
url: https://arxiv.org/abs/2310.08560
anchor: resource-memgpt-towards-llms-as-operating-systems
order: 5
publication: 2023，arXiv 预印本；2024 年修订
reviewedAt: '2026-12-03'
links:
  - label: 官方来源
    url: https://arxiv.org/abs/2310.08560
  - label: 作者研究页
    url: https://research.memgpt.ai/
---

## 研究问题

一个客服助手今天收到“还按上次的方式寄送”的请求，应该怎样找到上次对话中的偏好？即使历史消息远超模型一次能读入的长度，助手仍需要挑出与这次请求有关的记录。

## 主要工作

MemGPT 将记忆分层。模型在有限的主上下文中作出决定，通过函数读写外部存储，把需要的片段调回上下文。论文分别用长文档问答和跨会话对话检验这种机制。阅读实验时，可以沿一次回答追踪三个环节：信息何时写入、依据什么查询取回，以及取回的内容是否足以支持回答。[论文](https://arxiv.org/abs/2310.08560)

## 适用场景

在寄送示例中，可以把上次确认的偏好及其日期存入外部记忆，在新会话中取回，再由用户确认。评估时可同时放入新旧两条偏好，观察系统能否选出较新的记录。请求进入模型服务后，输入序列的计算缓存由推理引擎管理。[PagedAttention 导读](pagedattention.md)

## 论文与实现

预印本于 2023 年发布，2024 年修订。先阅读论文的记忆层级和控制流，再对照作者提供的实验资料，分别检查长文档检索和跨会话回忆的设置。[版本记录](https://arxiv.org/abs/2310.08560) · [作者研究页](https://research.memgpt.ai/)
