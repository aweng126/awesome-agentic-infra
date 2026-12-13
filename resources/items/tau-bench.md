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
updatedAt: '2026-12-14'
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

### 从一次退货看三个参与方

用户说要退掉订单中较大的那件外套。模拟用户知道订单背景，但开始时可能只说出一部分。助手需要找到正确订单，确认商品和所需信息，再调用业务工具。环境维护订单状态，评价程序在交互结束时核对结果。对这类问题，确认商品身份和识别允许的业务流程同样重要。

| 观察位置 | 一次看似成功的回复可能漏掉什么 |
| --- | --- |
| 用户对话 | 实际需要更换尺码，助手理解成退款 |
| 工具结果 | 目标商品只被查询，还没有创建退货 |
| 最终数据库 | 退货成功，但选中了同订单的另一件商品 |
| 操作顺序 | 最终状态正确，必要的确认却发生在写入之后 |

末行是工程复测时值得增加的过程检查。用目标数据库状态做评价，便于接受多种合理操作顺序。对于明确有先后要求的步骤，还要检查可观察事件之间的关系。

### 领域平均怎样计算

[原论文第 5 节和表 2](https://arxiv.org/pdf/2406.12045#page=7)的主实验限制每项任务最多 30 次 Agent 行动，每项任务至少做三次试验。模型配置中，助手温度设为 0，用户模拟器温度设为 1。下面摘录使用函数调用的两组历史成绩，单位为百分比。

| 论文模型 | 零售 | 航空 | 领域平均 |
| --- | ---: | ---: | ---: |
| GPT-4o | 61.2 | 35.2 | 48.2 |
| GPT-4 Turbo | 57.7 | 32.4 | 45.1 |

第一行可以直接用 (61.2 + 35.2) ÷ 2 验算。若自己的业务中大部分请求来自零售，按实际任务量汇总会得到另一种数值。两种口径都需要附上任务分布。

## 适用场景

适合设计需要多轮沟通和业务状态变更的 Agent 评估。以售后助手为例，除了检查模拟数据是否达到预期结果，还应独立核查授权、必要的人类确认及执行日志；使用多次试验暴露偶发失败。

原论文使用简化的领域环境及模拟用户。分数依赖具体任务、用户模拟器、工具实现和运行设置，不能直接代表真实客户体验或上线安全性。对照 [AgentBench](agentbench.md) 可理解跨环境能力与特定业务规则可靠性之间的区别，更多评估方式见 [Observability & Evaluation 全景](../../notes/observability-evaluation-landscape.md)。

### 用四次试验算一遍

如果手边没有 Python 环境，先[打开交互演练](https://blog.kingwen.cn/awesome-agentic-infra/notes/observability-evaluation-landscape/#exercise)。先改为四次一组，观察两列分数的差距。再把失败的 C 改为通过，看看两列何时重新相等。

设某项任务在四次独立重置的试验中通过三次。从已有四次里任选两次，共有六种组合。两次都成功的组合只有三种，至少一次成功的组合有六种。下面用 Python 3.10 以上的标准库直接枚举，保存为 `reliability.py` 后运行 `python3 reliability.py`。

```python
from itertools import combinations

trials = [True, True, False, True]
pairs = list(combinations(trials, 2))
for criterion in (all, any):
    hits = sum(criterion(pair) for pair in pairs)
    print(criterion.__name__, hits, len(pairs), hits / len(pairs))
```

预期输出中的 all 为 0.5，any 为 1.0。这是对这四次观测的组合统计。它与假定真实单次成功概率已知、直接对概率取幂的计算有区别。多任务时先按任务分别计算，避免把不同难度的样例揉成一次抽样。参阅[原文的可靠性指标与图 4](https://arxiv.org/pdf/2406.12045#page=7)。

如果系统能自动验证多个候选且只采纳一个正确答案，至少一次成功有参考意义。用户每次请求都希望得到正确处理时，多次均成功更能揭示偶发失误。实际有写入的业务不要为了测量在真实账户上重复操作，使用可复位的模拟环境，并把模型、规则、工具和模拟用户配置与成绩一起保存。

## 论文与实现

预印本于 2024 年发布，正式论文发表于 ICLR 2025。[论文](https://arxiv.org/abs/2406.12045) · [会议论文入口](https://proceedings.iclr.cc/paper_files/paper/2025/hash/1b126cc38b8638e07bef37e7b2bb72bf-Abstract-Conference.html) · [官方实现](https://github.com/sierra-research/tau-bench)。引用实验结果时应注明版本、领域和指标，避免把后续基准版本的结果混作原论文结果。
