---
name: vLLM
summary: 大语言模型推理与服务引擎，提供连续批处理、前缀缓存和工具调用解析等能力，可承载 Agent 的多轮模型请求。
type: project
topic: inference-and-model-serving
aliases: []
keywords: ["推理引擎", "模型服务", "KV cache", "前缀缓存", "连续批处理", "工具调用"]
role: inference-engine
delivery: self-hosted
url: https://github.com/vllm-project/vllm
anchor: resource-vllm
order: 4
links:
  - label: 官网
    url: https://vllm.ai/
  - label: 代码仓库
    url: https://github.com/vllm-project/vllm
  - label: 文档
    url: https://docs.vllm.ai/
  - label: 快速开始
    url: https://docs.vllm.ai/en/latest/getting_started/quickstart/
  - label: 工具调用配置
    url: https://docs.vllm.ai/en/latest/features/tool_calling/
maintainer: vLLM 团队与社区
form: 开源模型推理库与在线服务引擎
license: Apache-2.0
updatedAt: '2026-12-30'
reviewedAt: '2026-12-03'
capabilities:
  - id: prefix-cache
    scope: 自动前缀缓存允许共享相同输入前缀的请求复用已保留的 KV 状态；不替代发送对话上下文。
    source: https://docs.vllm.ai/en/latest/features/automatic_prefix_caching/
  - id: structured-output
    scope: 提供 JSON Schema、正则等结构约束，输出结构符合约束不代表内容准确或业务操作获准。
    source: https://docs.vllm.ai/en/latest/features/structured_outputs/
  - id: prefill-decode-separation
    scope: 文档标为实验性。独立实例可分别执行 Prefill 与 Decode，需配置匹配的 KV 传输连接器。
    source: https://docs.vllm.ai/en/latest/features/disagg_prefill/
---

## 背景与目标

vLLM 起源于 UC Berkeley 的 Sky Computing Lab，面向大语言模型推理中的吞吐与内存管理需求。它将模型执行封装为可嵌入 Python 的推理库和在线 API 服务，让应用在自有计算资源上提供模型能力。对于 Agent，vLLM 承担多轮对话与工具决策所需的模型推理。[项目概览](https://github.com/vllm-project/vllm)

## 核心能力

- **模型请求调度**：使用连续批处理和分块 Prefill 等方式处理并发请求，并提供分布式推理和多种硬件支持。[能力列表](https://github.com/vllm-project/vllm)
- **KV 缓存复用**：管理推理过程中产生的注意力状态，通过自动前缀缓存复用已有请求的相同输入部分。[前缀缓存](https://docs.vllm.ai/en/latest/features/automatic_prefix_caching/)
- **应用接口**：提供兼容 OpenAI 的服务接口、Anthropic Messages API、gRPC、流式输出，以及结构化输出和工具调用解析等能力。[工具调用](https://docs.vllm.ai/en/latest/features/tool_calling/)

## 核心概念与工作方式

离线模式下，应用通过 Python 中的模型对象提交输入并获得生成结果；在线模式下，服务进程加载模型，接收 API 请求并将其交给推理引擎。客户端可以使用已有的兼容 SDK，将服务地址指向 vLLM 端点。[两种接入模式](https://docs.vllm.ai/en/latest/getting_started/quickstart/)

自动前缀缓存保留已计算输入的 KV 状态，新请求具有相同前缀时可以复用相应计算。对于反复携带共同系统提示词或文档内容的请求，这提供了重复输入的计算复用能力；具体收益取决于前缀重合和工作负载。[缓存说明](https://docs.vllm.ai/en/latest/features/automatic_prefix_caching/)

## 使用场景与接入方式

vLLM 可用于自建模型 API、Agent 多轮交互和离线批量生成。启用工具调用时，需要匹配模型、聊天模板与解析器；模型返回函数名称和参数后，由调用方执行实际工具，并将结果加入后续消息。当前工具调用文档区分调用义务、输出结构约束及参数 Schema 约束；能解析不等于业务参数正确，应用仍需校验参数和权限。[调用方职责](https://docs.vllm.ai/en/latest/features/tool_calling/)

入门可以安装对应运行环境的软件包，使用 `vllm serve` 指定模型启动服务，随后调用聊天或文本生成 API。模型文件的许可与 vLLM 引擎的 Apache-2.0 许可分别适用，部署时需选择兼容的模型、计算资源和运行配置。[快速开始](https://docs.vllm.ai/en/latest/getting_started/quickstart/)

如果每次工具返回后都要重新排队，先查模型请求是否总落在同一个副本。引擎记录本地缓存与推理耗时，上游 [vLLM-Router](vllm-router.md) 还可能在转发前排队。把[同一批任务的两段等待](../../notes/inference-serving.md#命中率相同为什么排队时间不同)按请求编号接起来再比较。

如果输出还要交给语音合成或视频生成阶段，可继续看 [vLLM-Omni](vllm-omni.md)。比较部署方案时要逐段核对[模型、设备与测试覆盖](../../notes/inference-serving.md#换了设备哪条处理路径测过)，并把用户真正听到或看到结果的等待时间也计入任务。

### 存了 78 层权重，为什么要执行 106 层

[vLLM 对 GLM-5.4 的适配说明](https://vllm.ai/blog/2026-12-23-glm54-day0)给出了一种循环解码器。只看语言模型的解码器，开头 26 层、中间 28 层、结尾 24 层。中段用同一组权重算两遍。

| 计数对象 | 算式 | 对应的工作 |
| --- | --- | --- |
| 存储的层 | 26 + 28 + 24 = 78 | 中段权重加载一次 |
| 一次前向计算经过的层 | 26 + 28 × 2 + 24 = 106 | 中段第二轮仍要执行 |

第二轮沿用第一轮选中的历史位置，读取第一轮对应的 KV，同时保留自己最近 128 个词元的滑动窗口。权重共享、历史位置复用和本轮缓存是三件事。128 是第二轮自有窗口的长度，不能据此推断整个模型只能看 128 个词元。

测容量时，固定模型版本、精度、并行方式与设备。先记加载后的权重占用，再逐步增加实际输入长度和并发数，记录可用缓存块、排队时间和生成间隔。引擎若事先分配了缓存池，显存总量可能几乎不动，池内可用空间却在持续减少。

### 在同一份年报上验证前缀缓存

让两个问题使用同一份合成年报。先问“报告期是什么”，再问“收入币种是什么”。准备四组请求，固定模型版本、分词器、聊天模板、生成上限与并发度。记录实际送入模型的 Token 序列，不能只看屏幕中相似的两段文字。

| 组别 | 请求前部 | 用来回答什么 |
| --- | --- | --- |
| 冷启动对照 | 相同报告，缓存未预热 | 初次读取需要多久 |
| 复用 | 相同系统提示和报告，问题放在末尾 | 再次处理共同输入是否更快 |
| 提早分叉 | 每个问题先出现，后接相同报告 | 相同内容换了位置是否仍有收益 |
| 长输出 | 保留共同前缀，改为生成长摘要 | 节省的输入处理时间占总耗时多少 |

在[自动前缀缓存](https://docs.vllm.ai/en/latest/features/automatic_prefix_caching/)启用与关闭的情况下分开测量。第一组先让引擎完成模型加载，避免混入加载权重的开销。每组记录排队、首个 Token 时间、输出 Token 数和完成时间。如果只看到首个 Token 更快，最后一句的到达时间变化很小，检查输出长度和逐个生成的耗时。

### 实验：首个词元快了，报告呢

一份年报先排队，随后启动任务、发起推理，收到首个词元后继续生成，最后写完报告。A、B 是两次独立运行，分别从零计时，每次处理 r1、r2 两份报告。先猜一猜，首个词元早到 400 毫秒，两份报告能提前交付吗？

把下面的合成记录保存为 `latency.py`，用 `python3 latency.py` 运行。只需 Python 3 标准库。六个时间点依次是到达、入队、启动、发起推理、首个词元、结束，单位为毫秒。最后一列记录报告是否通过内容验收。

```python
from collections import namedtuple

Row = namedtuple("Row", "run doc arrived queued started sent first end valid")
rows = [
    Row("A", "r1",   0,  50,  100,  250, 1050, 2250, True),
    Row("A", "r2", 100, 150, 2300, 2500, 3300, 4500, False),
    Row("B", "r1",   0,  50,  100,  250,  650, 2250, True),
    Row("B", "r2", 100, 150, 2300, 2500, 2900, 4500, False),
]

for r in rows:
    wait = r.started - r.queued
    ttft = r.first - r.sent
    tail = r.end - r.first
    total = r.end - r.arrived
    print(r.run, r.doc, wait, ttft, tail, total)
```

输出依次为批次、报告、排队时长、首个词元耗时（TTFT）、收到首个词元到任务结束的时长、全程耗时。

```text
A r1 50 800 1200 2250
A r2 2150 800 1200 4400
B r1 50 400 1600 2250
B r2 2150 400 1600 4400
```

看 r1。发起推理前的 250 毫秒包含了 50 毫秒排队，不能再加一次。A 的全程是 250 + 800 + 1200，B 是 250 + 400 + 1600。两次都用了 2250 毫秒。把 B 的 r1 结束时刻从 2250 改为 1850 再运行，确认 TTFT 仍为 400，全程才缩短到 1850。

这组数据没有运行 vLLM。按[自动前缀缓存的适用条件](https://docs.vllm.ai/en/latest/features/automatic_prefix_caching/)，复用共同前缀减少的是输入计算。最后一段还可能包含生成、核验和写入，单凭这四行无法认定缓存命中或定位尾段变慢的原因。可用[任务时间线](../../notes/inference-serving.md#从一条任务时间线开始)继续拆分。

也可以直接在[分段耗时图](../../notes/agentic-infra-evolution.md#推理与模型服务)里只改 B 的末段，对照图中哪一段变短了，哪两个时间点保持不变。

再看 r2。它在队列里等了 2150 毫秒。拿原始记录去做[队列实验](keda.md#实验队列空了还有几份报告)，看看任务离开队列时，读者能拿到几份合格的报告。

### 起草七个词元，这一轮实际写出几个

[vLLM 对 ZAYA1.5-8B-Diffusion 的实现说明](https://vllm.ai/blog/2026-12-10-zaya1.5-8b-diffusion)给出了一个可以手算的例子。同一次前向计算验证上一轮的草稿，同时起草下一组 7 个候选。验证按顺序进行。遇到第一个被拒的候选时，写入一个修正词元。如果全部通过，则再生成一个词元。这里的计数针对该解码实现中尚未结束的步骤。

换模型时先看起草的成本记在哪里。比如 [Kimi K3.1 Pro 上的 DSpark 方案](https://vllm.ai/blog/2026-12-01-inferact-redhat-speculative-decoding)需要加载独立的草稿模型，还要为它准备缓存。即使同样起草 7 个词元，也要单独核对资源占用。

假设第一种实现在连续三轮中各验证 7 个候选，且都还没到停止条件。下表为模拟值。

| 轮次 | 从开头连续通过 | 额外写入 | 本轮实际写入 |
| --- | ---: | --- | ---: |
| A | 0 | 第一个位置的修正词元 | 1 |
| B | 2 | 第三个位置的修正词元 | 3 |
| C | 7 | 全部通过后再生成一个 | 8 |

三轮一共接受 9 个候选，最终写入 12 个词元。平均每轮写出 4 个，能否节省时间还要测每轮开销。假如普通逐词元生成每步要 10 毫秒，12 步共 120 毫秒。三轮验证若每轮用 45 毫秒，合计 135 毫秒。步数更少，生成反而更慢。这组数字只演示计算，忽略起步与收尾，不能当作模型测速。

回到[整项报告的耗时](#实验首个词元快了报告呢)，分开核对生成、工具执行和文件写入。最后按同一套规则验收报告。

### 对结构与事实分别打分

例如从同一份年报中抽取币种。下面是按 [vLLM 结构化输出文档](https://docs.vllm.ai/en/latest/features/structured_outputs/)编写的请求参数片段，需与模型、消息等字段一起使用。旧客户端若仍发送 `guided_choice`，应检查与当前接口的兼容性。

```json
{
  "structured_outputs": {
    "choice": ["CNY", "USD", "UNKNOWN"]
  }
}
```

给出一份写明人民币的报告、一份美元报告、再给一份缺失币种的报告。允许模型选择未知，分别统计格式合规、币种正确和缺失时正确留空的数量。这里提供的是测试设计，未在 GPU 上测量。

### 什么时候再拆 Prefill 与 Decode

如果长输入到达时其他用户的生成出现明显停顿，可复核 [实验性分离部署](https://docs.vllm.ai/en/latest/features/disagg_prefill/)。分别比较首个 Token 和后续 Token 的间隔，另计 KV 传输成本。文档明确提示不能据此期待吞吐提高。若目标是理解块分配对批量的影响，可接着读 [PagedAttention 论文实验](pagedattention.md)。

### 模型还没启动，谁在分词

在 [Cloudflare 的多模态服务](https://blog.cloudflare.com/tepd-disaggregation/)中，独立 CPU 服务使用 vLLM 的 `launch render` 入口套用对话模板并分词。这个步骤不加载模型权重，也不启动推理引擎。它返回词元编号和图片占位位置，供后续路由使用。视觉编码和实际生成在其他实例上完成。

先用相同模板与同一份图文输入，对照本地和独立服务返回的词元序列、图片占位位置及长度，再比较耗时。结果不一致时先查模板和图像处理配置，否则测到的可能是两种不同输入。[核对两组首词元时间](../../notes/inference-serving.md#拆出输入处理首词元更快吗)

### 引擎升级后，设备插件要重新测什么

[Ascend 插件团队的回顾](https://vllm.ai/blog/2026-12-28-vllm-ascend-hardware-plugin)描述了两种做法。已有模型可以沿用上游代码，为特定算子注册设备实现。刚出现的新架构也可以先在插件中登记独立的模型实现。因此，同一个服务入口后面可能执行不同的模型代码。

记录引擎、插件、TorchNPU 和 CANN 的配套版本。用同一份图文输入核对模型实际选用的实现、输出和预热后的用时。若插件还要临时替换代码，升级时检查上游是否已经提供了[更小的替换接口](../../notes/agentic-infra-evolution.md#换一种芯片要维护多少份模型代码)，并用覆盖那一步的样例做对照。
