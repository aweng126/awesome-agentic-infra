---
name: OpenLLMetry
summary: 基于 OpenTelemetry 的 LLM 应用插桩工具与 SDK，覆盖模型服务和向量数据库等调用，可将 Agent 依赖组件的遥测接入已有观测系统。
type: project
topic: observability-and-evaluation
aliases: ["OpenLLMetry", "Traceloop SDK"]
keywords: ["OpenTelemetry", "OTel", "插桩", "遥测", "Span", "Collector"]
role: telemetry-instrumentation
delivery: library
url: https://github.com/traceloop/openllmetry
anchor: resource-openllmetry
order: 2
links:
  - label: Python 仓库
    url: https://github.com/traceloop/openllmetry
  - label: 官网
    url: https://www.traceloop.com/openllmetry
  - label: Python 入门
    url: https://traceloop.com/docs/openllmetry/getting-started-python
  - label: Collector 接入
    url: https://www.traceloop.com/docs/openllmetry/integrations/otel-collector
maintainer: Traceloop 团队与社区
form: 开源 OpenTelemetry 插桩组件与 SDK
license: Apache-2.0
updatedAt: '2026-12-14'
reviewedAt: '2026-12-03'
capabilities:
  - id: dependency-instrumentation
    scope: 为支持的模型 SDK、向量数据库及框架提供 OpenTelemetry 插桩。
    source: https://github.com/traceloop/openllmetry
  - id: otel-export
    scope: 导出标准 OpenTelemetry 数据，由兼容观测系统负责接收与展示。
    source: https://github.com/traceloop/openllmetry
---

## 背景与目标

OpenLLMetry 为已有 OpenTelemetry 观测体系补充 LLM 应用相关的插桩能力。它记录模型服务、向量数据库和 Agent 框架中的调用，让应用团队可以把这些步骤与普通服务请求一起送入观测系统。项目由 Traceloop 维护，仓库提供独立插桩包及便于初始化的 SDK，同时提供独立的 JS/TS 实现。[项目介绍](https://github.com/traceloop/openllmetry)

## 核心能力

- **依赖调用插桩**：为受支持的模型 SDK、向量存储和应用框架记录调用信息。[支持范围](https://github.com/traceloop/openllmetry#-what-do-we-instrument)
- **业务步骤关联**：通过装饰器标记工作流与自定义函数，使其与自动记录的模型调用形成完整 Trace。[Python 入门](https://traceloop.com/docs/openllmetry/getting-started-python)
- **标准格式导出**：输出 OpenTelemetry 数据，可以发送到 Collector，再转发给现有观测后端。[Collector 接入](https://www.traceloop.com/docs/openllmetry/integrations/otel-collector)

## 核心概念与工作方式

插桩代码在应用调用受支持组件时创建 Span，记录该步骤的属性和执行信息；多个关联 Span 描述一次工作流。SDK 负责初始化相关插桩与导出配置。已有 OpenTelemetry 配置的应用，也可以直接使用所需的独立插桩包。[组件组成](https://github.com/traceloop/openllmetry)

OpenLLMetry 提供的是数据采集与导出组件；Trace 的存储、检索和可视化由接收端承担。Traceloop 是可选择的后端之一，也可以配置标准 Collector 地址，将数据交给其他兼容系统。使用不同后端时，需要分别配置接收地址与认证信息。[导出设置](https://traceloop.com/docs/openllmetry/getting-started-python) · [Collector 说明](https://www.traceloop.com/docs/openllmetry/integrations/otel-collector)

OpenLLMetry 的语义约定已参与 OpenTelemetry GenAI 语义约定的建设；应区分具体插桩库与 [OpenTelemetry GenAI 规范](opentelemetry-genai-semantic-conventions.md) 的职责，并核对所用 SDK 与后端支持的字段版本。[项目说明](https://github.com/traceloop/openllmetry)

## 使用场景与接入方式

已有统一监控平台、希望把 Agent 模型调用和检索步骤纳入现有链路的应用，可以使用 OpenLLMetry。Python 项目可安装 `traceloop-sdk` 并初始化，对业务函数补充工作流标记，再设置数据导出目的地。具体能自动记录哪些组件取决于所用语言、SDK 和集成版本；自定义步骤可以手动补充记录。[快速开始](https://traceloop.com/docs/openllmetry/getting-started-python)

### 实验：在内存里查清两条 Span 的关系

一张报表包含两笔费用，分别是 3200 分和 4800 分。先让工作流调用一次小计函数，在本进程内核对追踪关系。这样如果后来平台上只有一条记录，可以从采集、传输和展示三个阶段逐个排查。

参考 [Python 业务步骤标记](https://traceloop.com/docs/openllmetry/getting-started-python)和 [SDK 初始化参数](https://github.com/traceloop/openllmetry/blob/main/packages/traceloop-sdk/traceloop/sdk/__init__.py)。把下面的程序保存为 `trace_demo.py`，在新的 Python 虚拟环境运行。安装需要联网，示例不用模型、平台密钥或 Collector。

```python
from opentelemetry.sdk.trace.export.in_memory_span_exporter import InMemorySpanExporter
from traceloop.sdk import Traceloop
from traceloop.sdk.decorators import task, workflow

sink = InMemorySpanExporter()
Traceloop.init(app_name="report-demo", exporter=sink, disable_batch=True,
               telemetry_enabled=False, trace_content=False)

@task(name="subtotal")
def subtotal():
    return 3200 + 4800

@workflow(name="report")
def report():
    return subtotal()

print(report())
spans = sink.get_finished_spans()
print(sorted(span.name for span in spans))
parent = next(span for span in spans if span.parent is None)
child = next(span for span in spans if span.parent is not None)
print(child.context.trace_id == parent.context.trace_id,
      child.parent.span_id == parent.context.span_id)
```

```sh
python -m pip install traceloop-sdk==0.64.0 opentelemetry-sdk==1.42.1
python trace_demo.py
```

在 Python 3.12.13 的空环境中验证，略去 SDK 的启动提示，输出为

```text
8000
['report.workflow', 'subtotal.task']
True True
```

第一个 `True` 表示工作流与小计在同一条 Trace 里。第二个表示小计的父标识正好对应报表工作流。两段耗时是嵌套的，统计请求总耗时时不要再把小计加一遍。内存记录随进程退出而消失。

### 为什么固定这组依赖

现场复核时，单装 [traceloop-sdk 0.64.0](https://pypi.org/project/traceloop-sdk/0.64.0/) 的一次解析结果配到了 `opentelemetry-sdk 1.46.1`。导入阶段发生 `ImportError: cannot import name 'LogExporter'`，业务函数尚未开始。上面的组合在独立环境可以运行。这里只记录测过的两组结果，不推断中间所有版本的兼容性。

若要接到远端，按 [Collector 配置](https://www.traceloop.com/docs/openllmetry/integrations/otel-collector)单独测试导出地址、接收端与展示结果。这个本地实验只验证 SDK 能在内存里产出关联正确的 Span。
