---
name: "τ-bench: A Benchmark for Tool-Agent-User Interaction in Real-World Domains"
summary: 评估用户交互、工具调用和领域规则约束下的任务完成情况，涵盖工具执行结果与重复运行的一致性。附 [官方实现](https://github.com/sierra-research/tau-bench)。
type: paper
topic: observability-and-evaluation
aliases: ["tau-bench", "τ-bench", "Tau Bench"]
keywords: ["Agent 评估", "benchmark", "工具调用", "用户交互", "领域规则", "重复运行一致性"]
url: https://arxiv.org/abs/2406.12045
anchor: resource-tau-bench
order: 5
publication: 2025，ICLR；预印本首发于 2024 年
reviewedAt: '2026-12-03'
links:
  - label: 官方来源
    url: https://arxiv.org/abs/2406.12045
  - label: ICLR 2025 论文
    url: https://proceedings.iclr.cc/paper_files/paper/2025/hash/1b126cc38b8638e07bef37e7b2bb72bf-Abstract-Conference.html
  - label: 官方实现
    url: https://github.com/sierra-research/tau-bench
---

## 研究问题

面向客户服务等真实业务形态，Agent 需要同时理解用户多轮请求、正确使用领域工具，并遵循业务政策。τ-bench 关注完成一项任务的真实结果以及多次重复执行是否仍然可靠，而非只根据最终自然语言回复判断质量。

## 主要工作

- **交互环境**：原论文使用零售与航空两个模拟领域，为 Agent 提供业务 API 与规则，由语言模型模拟用户交互。
- **结果验证**：将对话结束时的数据库与标注目标状态比较，并检查回复是否包含必要信息。论文也指出，该方式不必然覆盖每一步是否满足政策，例如执行前所需的确认流程。
- **重复可靠性**：pass^k 衡量同一任务的 k 次独立试验全部成功的概率；pass@k 则关注至少一次成功。两者回答的是不同问题，不能混用。[论文第 3 节](https://arxiv.org/html/2406.12045)。

## 适用场景

适合设计需要多轮沟通和业务状态变更的 Agent 评估。以售后助手为例，除了检查模拟数据是否达到预期结果，还应独立核查授权、必要的人类确认及执行日志；使用多次试验暴露偶发失败。

原论文使用简化的领域环境及模拟用户。分数依赖具体任务、用户模拟器、工具实现和运行设置，不能直接代表真实客户体验或上线安全性。对照 [AgentBench](agentbench.md) 可理解跨环境能力与特定业务规则可靠性之间的区别，更多评估方式见 [Observability & Evaluation 全景](../../notes/observability-evaluation-landscape.md)。

## 论文与实现

预印本于 2024 年发布，正式论文发表于 ICLR 2025。[论文](https://arxiv.org/abs/2406.12045) · [会议论文入口](https://proceedings.iclr.cc/paper_files/paper/2025/hash/1b126cc38b8638e07bef37e7b2bb72bf-Abstract-Conference.html) · [官方实现](https://github.com/sierra-research/tau-bench)。引用实验结果时应注明版本、领域和指标，避免把后续基准版本的结果混作原论文结果。
