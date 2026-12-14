---
name: Agent2Agent Protocol (A2A)
summary: 面向独立 Agent 系统的通信与协作协议，定义 Agent Card、任务生命周期和产物表示，支持能力发现、消息交换及流式和异步更新。
type: spec
topic: tools-and-protocols
aliases: ["A2A", "Agent2Agent"]
keywords: ["Agent 互联", "Agent Card", "任务生命周期", "能力发现", "流式通信"]
url: https://a2a-protocol.org/latest/specification/
anchor: resource-a2a
order: 4
updatedAt: '2026-12-14'
reviewedAt: '2026-12-14'
links:
  - label: 协议规范
    url: https://a2a-protocol.org/latest/specification/
  - label: 核心概念
    url: https://a2a-protocol.org/latest/topics/key-concepts/
  - label: 任务生命周期
    url: https://a2a-protocol.org/latest/topics/life-of-a-task/
  - label: SDK
    url: https://a2a-protocol.org/latest/sdk/
---

## 用途与范围

A2A 为独立的 Agent 系统提供发现、通信与协作接口。调用方可以了解远端 Agent 的能力、发出请求并接收进展与产物，远端如何组织模型、记忆和工具则由其自身实现。它适合跨服务或跨团队的 Agent 互联。[协议规范](https://a2a-protocol.org/latest/specification/)

## 关键概念

- **Agent Card**：描述 Agent 身份、服务地址、技能、能力与认证要求，帮助调用方发现和连接服务。
- **Message 与 Part**：Message 表示一次通信，Part 承载其中的文本、文件或结构化数据。
- **Task 与 Artifact**：Task 跟踪需要持续处理的工作及其状态，Artifact 表达文档等交付产物；`contextId` 可关联多轮消息和相关任务。[核心概念](https://a2a-protocol.org/latest/topics/key-concepts/)

## 基本交互与相关实现

客户端读取 Agent Card，按其公布的接口发送消息。远端可以直接回复 Message，也可以返回 Task，并在执行中报告状态、请求补充输入或交付产物。长任务可按服务能力通过查询、流式事件或推送获取更新；已结束任务的后续修改通过新的交互组织。[任务生命周期](https://a2a-protocol.org/latest/topics/life-of-a-task/) · [交互方式](https://a2a-protocol.org/latest/specification/)

[MCP](mcp.md) 连接应用与工具、上下文服务，A2A 连接独立 Agent；两者可以用于同一系统。[官方关系说明](https://a2a-protocol.org/latest/topics/a2a-and-mcp/) 本站的 [Amazon Bedrock AgentCore Runtime](amazon-bedrock-agentcore-runtime.md) 与 [AgentKit Runtime](volcengine-agentkit-runtime.md) 介绍了支持相应协议的运行接入方式。

### 一个会话里同时有两份调查

[订单调查案例](../../notes/tools-protocols.md)里，销售助手委托财务助手核对退款。假定两端采用 A2A 1.0 的 HTTP 接口，按[版本约定](https://a2a-protocol.org/latest/specification/)显式发送 `A2A-Version: 1.0`。发现远端地址后，还要按 Agent Card 核对实际协议绑定和可用能力。以下用短标识说明消息归属，省略传输层。

```mermaid
sequenceDiagram
  accTitle: 同一会话有两项调查，补充信息送回等待中的退款任务
  accDescr: 会话 C7 中，退款调查 T2 等待补充信息，手续费调查 T3 可以同时推进。补充日期口径时指定 T2，退款报告也归回 T2。
  participant S as 销售助手
  participant F as 财务助手
  S->>F: 核对上周退款
  F-->>S: 会话 C7，任务 T2，等待统计口径
  S->>F: 在 C7 另外核对渠道手续费
  F-->>S: 任务 T3 正在处理
  S->>F: 在 C7 向 T2 补充入账日期口径
  F-->>S: T2 完成，交付退款报告
```

若只记住最后到达的任务 T3，用户对退款的答复就可能被归到手续费调查。下面是与等待任务关联的一条合成 `Message`，可作为发送消息操作的 `message` 字段。`messageId` 标识这一次答复，`taskId` 指向要继续的工作。

```json
{
  "messageId": "M3",
  "role": "ROLE_USER",
  "contextId": "C7",
  "taskId": "T2",
  "parts": [{"text": "请按实际入账日期核对退款。"}]
}
```

### 一份报告完成后又要改口径

[任务生命周期](https://a2a-protocol.org/latest/topics/life-of-a-task/)区分了中断和终态。等待输入时还可以接着处理。完成、失败、取消、拒绝都已结束，后续要求可以另发消息，沿用相关上下文，用 `referenceTaskIds` 提供原任务线索。

| 远端返回什么 | 调用方保留什么 | 界面下一步 |
| --- | --- | --- |
| 一次直接答复 | 消息与上下文 | 展示答复，不轮询不存在的任务 |
| T2 需要输入 | 等待的问题、上下文和任务 | 把补充内容交给 T2 |
| T2 完成，T3 仍在工作 | 两份独立的任务状态和已有产物 | 只允许下载已交付的报告 |
| 要求按下单日期重算 | 原任务与报告版本、新请求 | 展示新的处理进度，保留原报告 |

客户端还需定义哪份产物被业务接受。报告更名、版本替换和归档责任应由接入双方约定。不能仅凭任务已经完成，就断言报表已经通过财务复核。

### 最小互操作测试

先只用发送和查询完成一轮，保留两项任务的结果。再在服务声明支持的情况下开启流式更新，收到 T2 的第一段产物后断开。重新查询 T2 时核对终态和完整产物，同时确认 T3 没有被提前标为完成。对照两次结果，确认应用不依赖每条临时进度事件都能送达。

### 实验：让两份报告各归其位

假设重新连接时，先收到了退款报告，接着才看到一条“退款调查中”的旧进度。此时手续费报告还在路上。界面该让用户下载哪一份？把下面的代码存成 `reports.py`，用 `python3 reports.py` 离线运行，观察三次快照。

本例只核对同一授权范围、同一个服务里的两项已知任务。每行依次给出上下文、任务、状态简写和报告版本。双方约定每项调查只交付一份定稿，每个版本的内容固定。

```python
def collect(events):
    reports = {"T2": set(), "T3": set()}
    for context, task, state, version in events:
        if context != "C7" or task not in reports:
            raise ValueError("请先核对任务归属")
        if state == "working":
            continue
        if state != "completed" or not version:
            raise ValueError("请查询完整任务和产物")
        reports[task].add(version)

    for task, versions in reports.items():
        if not versions:
            print(task, "等待")
        elif len(versions) == 1:
            print(task, next(iter(versions)))
        else:
            print(task, "版本冲突，暂停交付")

events = [
    ("C7", "T3", "working", None),
    ("C7", "T2", "completed", "R2-v1"),
    ("C7", "T2", "working", None),        # 迟到的进度
    ("C7", "T2", "completed", "R2-v1"),  # 同一份结果重放
    ("C7", "T3", "completed", "R3-v1"),
]
collect(events[:4])
collect(events)
collect(events + [("C7", "T2", "completed", "R2-v2")])
```

| 读取哪些记录 | 退款调查 T2 | 手续费调查 T3 |
| --- | --- | --- |
| 前四行 | R2-v1 | 等待 |
| 全部五行 | R2-v1 | R3-v1 |
| 再加入冲突的定稿 | 版本冲突，暂停交付 | R3-v1 |

集合把重复收到的同一版本合并，迟到的进度也不会清空定稿。如果两份不同的定稿都声称属于 T2，单靠到达顺序无法判断哪份有效。先向报告来源核对 T2，T3 仍可独立查看。

**换成真实消息时**，按 [A2A 规范](https://a2a-protocol.org/latest/specification/)从 Task 读取 `contextId`、`id`、`status.state` 和 `artifacts`，在补充消息中用 `taskId` 指向任务。`artifactId` 标识产物，`R2-v1` 是双方另行约定的业务版本。

这段代码只处理工作中和已完成的快照，假设报告已完整取回。真实接入还要分别处理等待输入、取消、失败和拒绝，按[任务生命周期](https://a2a-protocol.org/latest/topics/life-of-a-task/)确认终态。分段产物尚未收齐时，不能直接拿片段做版本判定。

本站用 Python 3.12.15 验证了这三次输出。脚本不联网，运行结束后可删除 `reports.py`。回到[两项调查的交接记录](../../notes/tools-protocols.md#把一次查询和两份报告对上)，检查哪一步仍缺少业务复核。

## 阅读与接入

先阅读核心概念和任务生命周期，再通过官方 SDK 与教程实现 Agent Card、请求处理和任务更新。接入时按 Agent Card 选择双方支持的协议绑定、能力及认证方式；应用内部的任务执行仍由所用框架或服务负责。[SDK](https://a2a-protocol.org/latest/sdk/) · [完整规范](https://a2a-protocol.org/latest/specification/)
