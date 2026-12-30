# Observability & Evaluation

收录 Agent 执行追踪、模型与工具调用观测、任务评估和实验管理平台，以及基准论文与遥测规范。

### 方案定位

- **语义约定**：[OpenTelemetry GenAI Semantic Conventions](items/opentelemetry-genai-semantic-conventions.md) 规定遥测字段的含义，不负责采集或存储。
- **采集与传输**：[OpenLLMetry](items/openllmetry.md) 为应用和依赖组件提供插桩，可借助 OpenTelemetry Collector 将调用链发送到兼容后端。
- **分析与改进**：[Langfuse](items/langfuse.md) 和 [Phoenix](items/phoenix.md) 提供追踪检索、实验管理、提示词及评估工具；选型需考虑自托管方式、许可、数据治理和所用框架的兼容性。
- **任务基准**：[AgentBench](items/agentbench.md) 与 [τ-bench](items/tau-bench.md) 属于评测研究资源，用于理解任务成功率、一致性等指标，不是线上观测后端。

这些组件可以共同使用：应用采集执行信息，观测平台帮助定位问题，把具有代表性的任务组织进测试集，再评估修改后的表现。采集输入输出时应根据数据敏感性和用途确定记录范围。

### 追踪一次回答错误的请求

如果还没有接入观测平台，可以先用[两条 Span 的本地实验](items/openllmetry.md#实验在内存里查清两条-span-的关系)识别父子步骤。再拿[金额评分器](items/phoenix.md#先做一个可以独立检验的评估器)判断业务数值是否正确。

一个助手生成周报时漏掉一笔退货。前端看起来一切正常，最终文字也很流畅。先用任务编号找到那次执行，再沿输入、检索、工具和输出逐段核对。只有找到了最早出现偏差的步骤，才知道改动应该落在哪里。

| 现场证据 | 可以先检查的原因 | 应补进回归集的例子 |
| --- | --- | --- |
| 查询范围截止到周六 | 日期边界或时区约定 | 周日最后一分钟发生的退货 |
| 第一页有结果，第二页没有请求 | 翻页状态丢失 | 恰好多一页的订单列表 |
| 工具给出了完整金额，汇总时漏记 | 结果裁剪或多次合并 | 多笔同金额、不同编号的记录 |
| 数字正确却归到上周 | 输出引用了旧版本 | 同名周报有两个数据截止时间 |

若一次修改有多份输入，除了任务号还要记录触发事件与输入版本。试着[让旧提交的测试晚于新提交完成](../notes/observability-evaluation-landscape.md#同一个-pr-为什么会有两份结论)，看当前结果是否会被旧记录覆盖。

### 指标、轨迹和样例怎样配合

```mermaid
flowchart TD
  accTitle: 从线上异常构造可复查的评估样例
  accDescr: 从异常分组回查执行记录，核对真实业务结果。将脱敏的失败输入固定下来，对照两个版本的结果、延迟和成本，上线后继续观察同一组。
  A[指标发现某组错误增加] --> B[按任务号定位执行轨迹]
  B --> C[核对输入与业务结果]
  C --> D[脱敏并冻结失败样例]
  D --> E[旧版和新版处理相同输入]
  E --> F[比较结果、延迟和成本]
  F --> G[发布后继续观察原分组]
```

指标适合判断一类问题是否变多。一次 Trace 记录某次执行及组成它的操作，Span 可描述一次查找、一轮模型调用或一次写入。跨进程或分支时要保留业务标识和调用关系。评估样例还需要有独立的预期结果，不能默认旧版生成的答案正确。

### 给成功率加上分母

设 100 个请求里有 8 个超时、2 个返回错误、90 个生成了报告，其中 81 个总额正确。生成报告的成功率为 90%，在已生成的报告里金额正确率也为 90%，用户实际拿到正确报告的比例却是 81%。这组数字用于演示统计口径。汇报时说明超时、取消和人工接手是如何处理的。

两次评估都是满分时，试着[让新旧规则给同一份输出打分](../notes/observability-evaluation-landscape.md#两次都是满分究竟改对了什么)。如果得分跟着规则变，先核对哪一条规则符合业务要求，再评价应用是否改进。

当格式分数上升而用户投诉增加，单列报错和空结果。用[十份周报的简洁性对照](../notes/observability-evaluation-landscape.md#没有答案为什么简洁性更高)检查同一项指标在全部请求与已交付结果中的分母。

费用也要选对分母。给[四次缺陷修复和六次告警调查](../notes/observability-evaluation-landscape.md#没有合并代码的排查成本算给谁)分别定验收条件，看看有复现记录且无需修改代码的任务该怎样计入。

试着只记录任务号、模型与工具版本、输入批次、每步耗时、结果摘要及失败类型。若仍无法解释关键错误，再在授权范围内增加必要字段。把敏感正文换成可控的测试样本，用相同评分规则比较两版实现。详细对照见[观测与评估全景](../notes/observability-evaluation-landscape.md)，针对生成延迟可继续读[推理专题](../notes/inference-serving.md)。

延伸阅读 · [技术演进：从核对引用到检查交易记录与重复执行](../notes/agentic-infra-evolution.md#可观测性与评估)

<!-- resources:start -->

## Projects & Platforms

- <a id="resource-langfuse"></a> [Langfuse](https://github.com/langfuse/langfuse) — LLM 应用观测与评估平台，提供执行追踪、数据集和提示词管理，可将模型调用、检索和 Agent 操作关联到同一次执行。 [项目介绍](items/langfuse.md)
- <a id="resource-openllmetry"></a> [OpenLLMetry](https://github.com/traceloop/openllmetry) — 基于 OpenTelemetry 的 LLM 应用插桩工具与 SDK，覆盖模型服务和向量数据库等调用，可将 Agent 依赖组件的遥测接入已有观测系统。 [项目介绍](items/openllmetry.md)
- <a id="resource-phoenix"></a> [Phoenix](https://github.com/Arize-ai/phoenix) — 提供基于 OpenTelemetry 的执行追踪，以及评估、数据集和实验管理，可结合执行记录与数据集比较 Agent 的运行结果。 [项目介绍](items/phoenix.md)

## Papers

- <a id="resource-agentbench"></a> [AgentBench: Evaluating LLMs as Agents](https://arxiv.org/abs/2308.03688)（2024，ICLR；预印本首发于 2023 年）— 在多种交互环境中评估 LLM 作为 Agent 的能力，提供环境接口、任务执行与评测流程。附 [官方实现](https://github.com/THUDM/AgentBench)。 [论文导读](items/agentbench.md)
- <a id="resource-tau-bench"></a> [τ-bench: A Benchmark for Tool-Agent-User Interaction in Real-World Domains](https://arxiv.org/abs/2406.12045)（2025，ICLR；预印本首发于 2024 年）— 评估用户交互、工具调用和领域规则约束下的任务完成情况，涵盖工具执行结果与重复运行的一致性。附 [官方实现](https://github.com/sierra-research/tau-bench)。 [论文导读](items/tau-bench.md)

## Specifications

- <a id="resource-opentelemetry-genai-semantic-conventions"></a> [OpenTelemetry GenAI Semantic Conventions](https://github.com/open-telemetry/semantic-conventions-genai) — 为生成式 AI 遥测定义共享的语义约定，统一表达模型、Agent 和工具调用的观测数据。具体字段的稳定性状态见对应规范。 [规范导读](items/opentelemetry-genai-semantic-conventions.md)

<!-- resources:end -->

## 方案总览

- [Observability & Evaluation 全景：执行追踪、任务评估与持续改进](../notes/observability-evaluation-landscape.md)

[返回首页](../README.md)
