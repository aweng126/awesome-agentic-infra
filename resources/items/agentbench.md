---
name: "AgentBench: Evaluating LLMs as Agents"
summary: 在多种交互环境中评估 LLM 作为 Agent 的能力，提供环境接口、任务执行与评测流程。附 [官方实现](https://github.com/THUDM/AgentBench)。
type: paper
topic: observability-and-evaluation
aliases: ["AgentBench"]
keywords: ["Agent 评估", "benchmark", "交互环境", "任务基准"]
url: https://arxiv.org/abs/2308.03688
anchor: resource-agentbench
order: 4
publication: 2024，ICLR；预印本首发于 2023 年
reviewedAt: '2026-12-03'
links:
  - label: 官方来源
    url: https://arxiv.org/abs/2308.03688
  - label: 官方实现
    url: https://github.com/THUDM/AgentBench
---

## 研究问题

单轮问答的正确率不能充分描述模型面对环境反馈、连续决策和多步任务时的表现。AgentBench 将模型作为交互式 Agent 来评估，研究它能否在不同环境中理解任务、选择行动并根据执行反馈继续推进。

## 主要工作

- **多环境基准**：论文构造八种交互环境，覆盖数据库、知识图谱、游戏及购物等不同任务形态，以考察不同类型的推理和决策。
- **交互与终止条件**：评价不仅涉及输出文本，也涉及环境中的实际执行结果、任务完成情况与无效操作等失败现象。
- **错误分析**：作者讨论长程推理、决策与指令遵循等因素对表现的影响。参见[论文正文](https://arxiv.org/html/2308.03688)。

## 适用场景

适合用于理解通用交互基准的设计、比较模型或 Agent 配置在固定环境中的任务结果，并为内部评估选择具有代表性的任务和失败分类。比较实验时应记录模型版本、运行配置、交互预算和评估环境；不同环境的任务难度和成功标准并不相同。

它与 [τ-bench](tau-bench.md) 有不同的侧重点：AgentBench 强调跨环境的任务执行能力，后者聚焦用户多轮交互、业务规则及重复运行可靠性。二者均不能替代对实际业务工具和权限边界的独立验收。更多评估层次见 [Observability & Evaluation 全景](../../notes/observability-evaluation-landscape.md)。

## 论文与实现

论文发表于 ICLR 2024，arXiv 版本于 2025 年修订。[论文与版本历史](https://arxiv.org/abs/2308.03688) · [官方实现](https://github.com/THUDM/AgentBench)。本文介绍评测设计，不使用历史模型成绩作为当前模型排名。
