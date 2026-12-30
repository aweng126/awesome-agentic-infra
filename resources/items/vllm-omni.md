---
name: vLLM-Omni
summary: 基于 vLLM 扩展的多模态推理框架，支持语音、图像、视频等输入输出。配合兼容模型，可在持续接收语音的同时向应用发出工具调用。
type: project
topic: inference-and-model-serving
role: inference-engine
delivery: self-hosted
aliases: ["vLLM Omni"]
keywords: ["全双工", "实时语音", "MiniCPM-o", "工具调用", "多模态推理"]
url: https://github.com/vllm-project/vllm-omni
anchor: resource-vllm-omni
order: 8
links:
  - label: 代码仓库
    url: https://github.com/vllm-project/vllm-omni
  - label: 双工接口
    url: https://github.com/vllm-project/vllm-omni/blob/bd1c72c6e32aa6c847f14bc0e49ea618d194a61a/docs/serving/realtime_duplex_api.md
  - label: 工具调用
    url: https://vllm.ai/blog/2026-12-29-minicpm-o-5-5
  - label: TPU 后端
    url: https://vllm.ai/blog/2026-12-30-vllm-omni-torchtpu
maintainer: vLLM 项目社区
form: 开源多模态推理框架
license: Apache-2.0
updatedAt: '2026-12-30'
reviewedAt: '2026-12-30'
capabilities:
  - id: execution-events
    scope: MiniCPM-o 5.5 双工会话可独立发出工具调用和结束通知。客户端按调用编号回送结果，音频是否已播放需另行确认。
    source: https://vllm.ai/blog/2026-12-29-minicpm-o-5-5
  - id: tool-call-validation
    scope: 在 MiniCPM-o 5.5 的工具调用流程中，服务端核对参数结构。应用仍须校验当前业务状态、数据访问范围与操作权限。
    source: https://vllm.ai/blog/2026-12-29-minicpm-o-5-5
  - id: prefix-cache
    scope: 0.34.0 文档说明，只有一组 KV 缓存的自回归阶段可以复用与词元位置对齐的阶段输出。缓存还占用主机内存，扩散阶段另有条件。
    source: https://docs.vllm.ai/projects/vllm-omni/en/v0.34.0/design/feature/prefix_caching/
---

## 背景与目标

用户在电话里说“帮我查甲订单……还有乙订单”。助手可能已经在查第一笔，同时继续听第二笔。如果客户端只在听见助手开口以后才处理工具请求，就可能错过一条没有伴随语音的查询。

[vLLM-Omni](https://github.com/vllm-project/vllm-omni) 扩展了 [vLLM](vllm.md) 的模型服务能力，可以组合文本、音频、图像与视频的处理阶段。下面只讨论 [MiniCPM-o 5.5 的实时双工案例](https://vllm.ai/blog/2026-12-29-minicpm-o-5-5)。双工意味着两边可以同时收发，工具调用有自己的事件和时序。

## 核心能力

- **听和说分别推进**　启用工具后，模型可以在一段输入后继续听，也可以生成回复。即便这一段不说话，仍可能请求调用工具。
- **异步接收工具结果**　客户端收到完整的函数调用后处理参数，执行查询并按 `call_id` 回送。结果赶不上下一次模型输入时，需要等后续输入才能参与回答。
- **记录播放进度**　客户端用 `playback.ack` 报告实际播放位置。断线时服务端已经生成的内容、设备已经播放的内容和用户是否理解，需要分别核对。

[双工协议与事件说明](https://github.com/vllm-project/vllm-omni/blob/bd1c72c6e32aa6c847f14bc0e49ea618d194a61a/docs/serving/realtime_duplex_api.md) · [调用和结果的时序](https://vllm.ai/blog/2026-12-29-minicpm-o-5-5)

## 核心概念与工作方式

在创建会话时声明允许使用的工具。应用持续接收事件，遇到 `response.output_item.done` 后检查条目类型，只有 `function_call` 才按工具请求处理。服务端核对参数结构后，应用仍要验证用户能否查询该订单。执行查询时继续传送语音，避免等待工具时听不到用户的下一句话。

| 客户端看到的现象 | 下一步检查 |
| --- | --- |
| 没收到语音，收到函数调用 | 按工具名和完整参数处理，别等第一段声音 |
| 两次查订单，第二次先完成 | 从原请求复制各自的 `call_id`，按编号回送结果 |
| 调用超时或取消，查询稍后完成 | 处理 `duplex.function_call.settled`，停止对应处理程序并丢弃该编号的迟到结果 |

调用结束只说明这次会话还接不接受结果。若工具会写入外部系统，仍需向该系统核对操作是否发生。[调用结束与迟到结果](https://github.com/vllm-project/vllm-omni/blob/bd1c72c6e32aa6c847f14bc0e49ea618d194a61a/docs/serving/realtime_duplex_api.md#L1168-L1231)

## 使用场景与接入方式

需要实时语音查单、允许用户打断的助手，可以先用两个只读工具做接入实验。若业务只在整句话讲完后查询一次，先测普通的分轮流程。比较两种方案时，同时看用户等待、漏接的调用和回答对应的订单版本。

### 实验：第二笔订单先返回

下面模拟一个客户端如何处理已完成或已取消的查询。输入是简化后的事件，省掉了网络、媒体和参数解析。`result` 假设应用已经确认结果可用，`settled` 表示收到终止通知。三次查询都已发出，应用保存了各自的编号。

在本地把代码保存为 `replay.py`，用 Python 3 运行 `python3 replay.py`。只用标准库，无需下载模型或提供账户。本站使用 Python 3.12.15 验证。

```python
def replay(events):
    pending = {"c1": "订单甲", "c2": "订单乙", "c3": "旧地址"}
    accepted = {}
    ignored = []
    for call_id, event, value in events:
        if call_id not in pending:
            ignored.append(call_id)
            continue
        if event == "settled":
            del pending[call_id]
        elif event == "result":
            accepted[pending.pop(call_id)] = value
    return accepted, ignored

events = [
    ("c2", "result", "已发货"),
    ("c3", "settled", "cancelled"),
    ("c1", "result", "待复核"),
    ("c3", "result", "旧地址可配送"),
    ("c2", "result", "重复回报"),
]
answers, ignored = replay(events)
assert answers == {"订单甲": "待复核", "订单乙": "已发货"}
assert ignored == ["c3", "c2"]
print(answers["订单甲"], answers["订单乙"], ignored)
```

运行后应看到这一行输出。

```text
待复核 已发货 ['c3', 'c2']
```

甲仍待复核，乙已发货。迟到的旧地址和第二次上报的乙订单结果都没有进入答案。交换两笔订单首次成功返回的顺序再跑，订单与状态的对应关系应保持不变。练习结束可删除 `replay.py`。本例没有连接真实语音服务，也没有模拟工具写入或网络重试。

### 命中前缀，为什么主机内存也会增加

假设先读一份产品说明再生成语音。前一阶段已经处理过说明书，下一个阶段还需要它输出的中间数据。按 [vLLM-Omni 0.34.0 的前缀缓存设计](https://docs.vllm.ai/projects/vllm-omni/en/v0.34.0/design/feature/prefix_caching/)，对于只有一组 KV 缓存的自回归阶段，开启 `enable_prefix_caching` 后，可以在主机上缓存与词元位置对齐的输出张量，复用共同前缀对应的数据。

例如一个缓存项有 1,024 个块，每块 16 个词元，每个词元保存 4,096 个数，每个数占 2 字节。单这一项就需要 `1024 × 16 × 4096 × 2` 字节，即 128 MiB。多保存一个同样大小的输出，预算就要再加 128 MiB，传输时的暂存区另外计算。

比较两次请求时保持说明书不变，只改末尾问题。除了记录[输入复用和首个词元时间](../../notes/inference-serving.md#三类复用要分别测量)，还要看主机内存、阶段间传输和第一段可播放语音到达的时刻。这个估算只适用于上述阶段输出，不能直接套到图像编码或扩散阶段。

### 语音案例能直接搬上 TPU 吗

[Cloud TPU 后端 0.34.0](https://vllm.ai/blog/2026-12-30-vllm-omni-torchtpu) 的首批验证对象是 TPU v7x 上的图像与视频生成模型。即使同属 vLLM-Omni，也应按具体模型、设备和处理阶段查支持情况。用一张图验证部署成功，仍不足以说明实时音频、工具调用和中断恢复都能运行。

另一个例子是 [MAGI-2 的视频与音频联合生成](https://vllm.ai/blog/2026-12-29-magi2-day0)。用预先给定的提示生成配有声音的视频，与在通话中持续接收用户插话，需要分别测试。阅读[两组专家计算格式的实测数字](../../notes/inference-serving.md#省下显存后视频快了多少)时，还要分清显存余量和稳定的生成速度。
