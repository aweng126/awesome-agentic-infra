---
name: Phoenix
summary: 提供基于 OpenTelemetry 的执行追踪，以及评估、数据集和实验管理，可结合执行记录与数据集比较 Agent 的运行结果。
type: project
topic: observability-and-evaluation
aliases: ["Arize Phoenix"]
keywords: ["可观测性", "OpenTelemetry", "OpenInference", "Trace", "评估", "实验管理"]
role: observability-platform
delivery: self-hosted
url: https://github.com/Arize-ai/phoenix
anchor: resource-phoenix
order: 3
links:
  - label: 代码仓库
    url: https://github.com/Arize-ai/phoenix
  - label: 文档
    url: https://arize.com/docs/phoenix
  - label: 追踪入门
    url: https://arize.com/docs/phoenix/get-started/get-started-tracing
  - label: 数据集与实验
    url: https://arize.com/docs/phoenix/datasets-and-experiments/overview-datasets
maintainer: Arize AI 团队与社区
form: 源码可用的自托管观测与评估平台
license: Elastic License 2.0（主仓库）
updatedAt: '2026-12-14'
reviewedAt: '2026-12-03'
capabilities:
  - id: trace-analysis
    scope: 接收、查看模型及应用执行的追踪记录。
    source: https://arize.com/docs/phoenix/get-started/get-started-tracing
  - id: dataset-experiments
    scope: 组织输入与可选参考输出的样例，比较实验及历次结果。
    source: https://arize.com/docs/phoenix/datasets-and-experiments/overview-datasets
  - id: evaluation-scoring
    scope: 通过数据集关联的评估器对实验输出进行自动评分。
    source: https://arize.com/docs/phoenix/datasets-and-experiments/overview-datasets
---

## 背景与目标

Phoenix 面向 AI 应用的实验、评估和问题排查，帮助开发者同时查看“任务如何执行”与“结果是否符合预期”。它接收应用的执行记录，再把这些记录与评估、提示词和测试数据组织到同一个工作环境中。[项目介绍](https://github.com/Arize-ai/phoenix)

## 核心能力

- **调用追踪**：基于 OpenTelemetry 和 OpenInference 接收模型、Agent 与工具调用，展示步骤关系及耗时。[追踪入门](https://arize.com/docs/phoenix/get-started/get-started-tracing)
- **数据集与实验**：管理带版本的数据样例，在同一批输入上运行不同应用配置，并记录输出与评价结果。[数据集与实验](https://arize.com/docs/phoenix/datasets-and-experiments/overview-datasets)
- **评估与提示词迭代**：提供评估工具、提示词版本和 Playground，用于检查结果、调整模型参数并重新尝试请求。[功能概览](https://github.com/Arize-ai/phoenix)

- **辅助分析与编程接口**：项目新增内置 PXI 分析助手（文档标记为 Beta），可辅助排查 Trace 和迭代提示词；Phoenix 实例也提供 MCP 接口，用于查询追踪、数据集和实验等资料。[官方功能](https://github.com/Arize-ai/phoenix)

## 核心概念与工作方式

Trace 记录一次应用运行，Span 表示其中的具体步骤，例如一个 Agent、工具或模型调用。应用端通过对应框架的插桩组件生成数据，再发送到 Phoenix 实例；界面沿调用关系展示过程，便于从单个异常结果回到相关执行步骤。[追踪流程](https://arize.com/docs/phoenix/get-started/get-started-tracing)

Dataset 提供可复用的输入样例，Experiment 则记录某个任务实现对这些样例的运行结果。评估器进一步对输出打分或标注，使不同提示词、模型和检索配置能够在一致样例上比较。[实验组织](https://arize.com/docs/phoenix/datasets-and-experiments/overview-datasets)

## 使用场景与接入方式

Phoenix 可用于本地开发排查、Agent 回归验证和团队评估。可以安装 `arize-phoenix` 启动本地服务，也可以使用容器自行部署；应用安装相应 OpenInference 插桩包，配置实例地址后发送 Trace。[接入教程](https://arize.com/docs/phoenix/get-started/get-started-tracing)

Phoenix 主仓库采用 Elastic License 2.0，应按该许可理解代码使用范围；主仓库采用源码可用而非宽松开源许可，具体限制以 [LICENSE](https://github.com/Arize-ai/phoenix/blob/main/LICENSE) 为准。Arize 另有托管产品 Arize AX，两者的交付形态不同，不能把托管平台功能统一视为 Phoenix 自托管实例的能力。[产品边界与许可](https://github.com/Arize-ai/phoenix)

### 先做一个可以独立检验的评估器

沿用 [Langfuse 页的三条金额样例](langfuse.md)。假设输入为人民币分或空值，应用输出为不带货币符号的数字字符串或“待核对”。先写一个只检查数值与缺失状态的 Python 函数，再把它用在实验中。这个函数不依赖 Phoenix，能把业务规则和平台接入问题分开。

```python
from decimal import Decimal, InvalidOperation

def matches(fen, display):
    if fen is None:
        return display == "待核对"
    try:
        value = Decimal(display)
    except InvalidOperation:
        return False
    return value.is_finite() and value == Decimal(fen) / 100

for amount, value in [(8000, "80.00"), (0, "0.00"), (None, "待核对"),
                      (8000, "8000"), (None, "0.00")]:
    print(matches(amount, value))
```

保存为 `amount.py`，运行 `python amount.py`。在 Python 3.12.13 下验证，依次输出三次 `True` 和两次 `False`。这里采用十进制比较，`80` 与 `80.00` 都表示相同金额。如果业务还要求两位小数，需单独检查展示格式。本例不会解析带单位的自然语言答案。

### 对照两次实验，留心被平均值掩盖的退化

[Phoenix 数据集与实验文档](https://arize.com/docs/phoenix/datasets-and-experiments/overview-datasets)说明，任务逐项产生结果，评估器再根据输入、输出或参考答案评价。将上面的函数包装为所用 SDK 版本的评估器，保存数据集版本、任务版本和评分代码版本。下表是说明比较方法的合成结果。

| 输入 | 版本一返回 | 版本二返回 |
| --- | --- | --- |
| 8,000 分 | 8000 | 80.00 |
| 0 分 | 0.00 | 0.00 |
| 缺失 | 待核对 | 0.00 |

两个版本都对了两项。第二版修复了单位换算，却把未知金额误写为零。若只看平均分，两个变化都会被遗漏。再保存一条仅有退款的负数样例，确认金额符号也被保留。

### 评分不通过后回到执行现场

按[追踪接入说明](https://arize.com/docs/phoenix/get-started/get-started-tracing)核对导出地址和相应插桩。先寻找输入缺失值第一次被改成零的位置。若采集端已缺字段，检查导出记录；若业务输出正常而评分失败，检查评分函数拿到的是字符串还是整个结果对象。这里验证了纯 Python 函数，平台实验需在对应测试实例上另行运行。
