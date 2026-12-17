---
name: LangGraph
summary: 面向有状态、长时间运行 Agent 的图编排框架，可组合确定性步骤与模型决策，支持状态持久化、执行恢复、流式输出与人工介入。
type: project
topic: runtime-and-orchestration
aliases: ["LangGraph OSS"]
keywords: ["图编排", "持久执行", "检查点", "Checkpointer", "人工介入", "状态管理"]
role: agent-framework
delivery: library
url: https://docs.langchain.com/oss/python/langgraph/overview
anchor: resource-langgraph
order: 5
links:
  - label: 官网
    url: https://www.langchain.com/langgraph
  - label: 代码仓库
    url: https://github.com/langchain-ai/langgraph
  - label: 文档
    url: https://docs.langchain.com/oss/python/langgraph/overview
  - label: 快速开始
    url: https://docs.langchain.com/oss/python/langgraph/quickstart
  - label: 发布记录
    url: https://github.com/langchain-ai/langgraph/releases
maintainer: LangChain 团队与社区
form: 开源开发框架
license: MIT
status:
  label: 已发布稳定版
  source: https://docs.langchain.com/oss/python/releases/langgraph-v1
  checked: 2026-12-03
updatedAt: '2026-12-17'
reviewedAt: '2026-12-03'
capabilities:
  - id: workflow-definition
    scope: 以共享状态、节点与边组织业务流程，支持确定性步骤与模型步骤组合。
    source: https://docs.langchain.com/oss/python/langgraph/overview
  - id: workflow-recovery
    scope: Checkpointer 保存线程级图状态，支持恢复；实际持久化依赖配置的后端。
    source: https://docs.langchain.com/oss/python/langgraph/persistence
  - id: human-review
    scope: 支持通过中断等待人工输入或状态检查，是否设置业务审批由应用决定。
    source: https://docs.langchain.com/oss/python/langgraph/overview
  - id: execution-events
    scope: 提供流式执行输出与事件，供应用展示任务进展。
    source: https://docs.langchain.com/oss/python/langgraph/overview
  - id: session-state
    scope: 线程标识关联图执行状态与检查点，跨进程续接还需要相同的持久化后端。
    source: https://docs.langchain.com/oss/python/langgraph/persistence
---

## 背景与目标

LangGraph 面向需要多步执行、保留状态和接受人工介入的 Agent。开发者可以把固定业务步骤与模型决策放进同一个流程，明确控制何时调用模型、执行工具或等待外部输入。项目由 LangChain 团队开发，可以独立使用，也可以结合 LangChain 的模型和工具组件。[官方概览](https://docs.langchain.com/oss/python/langgraph/overview)

在 LangChain 生态内，LangGraph 更偏底层运行与编排；LangChain 提供更高层的 Agent 接口，Deep Agents 则提供构建在 LangGraph 上的预装配 Harness。三者是不同抽象层，而不是同类互斥的产品选择。[生态定位](https://docs.langchain.com/oss/python/langgraph/overview)

## 核心能力

- **流程编排**：通过节点与连线表达顺序、分支、循环和并行步骤，也提供使用普通函数组织流程的 Functional API。[快速开始](https://docs.langchain.com/oss/python/langgraph/quickstart)
- **状态与记忆**：通过 Checkpointer 保存当前执行线程的状态，通过 Store 保存跨线程使用的信息。[持久化说明](https://docs.langchain.com/oss/python/langgraph/persistence)
- **人工介入与持续执行**：支持在流程中暂停，检查或修改状态后继续推进，并向调用方流式输出执行过程。[能力概览](https://docs.langchain.com/oss/python/langgraph/overview)

## 核心概念与工作方式

Graph API 由三个基本概念组成：State 保存任务当前的数据；Node 接收状态，执行模型调用、工具操作或普通代码，并返回更新；Edge 决定下一步运行哪个节点。开发者先定义状态结构和节点关系，再编译为可调用的图。[Graph API](https://docs.langchain.com/oss/python/langgraph/graph-api)

需要跨次调用继续任务时，可以为图配置 Checkpointer，并使用线程标识关联检查点。跨会话的偏好、事实和共享知识则可以放在 Store 中。这两类存储分别服务于当前任务的连续性和跨任务的信息复用。[持久化说明](https://docs.langchain.com/oss/python/langgraph/persistence)

断开的浏览器和崩溃的进程，影响的是两件事。[LangGraph 团队的设计复盘](https://www.langchain.com/blog/building-langgraph)解释了为什么要把任务从请求里分离出来。队列让任务有机会在请求结束后继续执行，检查点决定进程重启后要重算多少。恢复到“已批准”时，还要查对端有没有执行。用[跨天审批的例子](../../notes/agentic-infra-evolution.md#等待超过请求时限)分别验证这三件事。

## 使用场景与接入方式

LangGraph 可用于带审批环节的业务流程、多轮工具调用，以及需要自定义执行路径的 Agent。官方快速开始以计算器 Agent 演示“模型选择工具 → 工具返回结果 → 模型继续处理”的循环，适合建立对编排方式的初步认识。[快速开始](https://docs.langchain.com/oss/python/langgraph/quickstart)

接入时，在应用中安装开发库，配置模型与工具，然后调用或流式执行图。旧版预置接口 `create_react_agent` 在 v1 中已被弃用，官方推荐迁移到 LangChain 的 `create_agent`；需要细粒度控制时可继续使用 Graph API。[v1 变更](https://docs.langchain.com/oss/python/releases/langgraph-v1) 正式使用前还需要为持久化选择相应存储后端；追踪、评估和托管部署可以结合 LangSmith 等配套服务。[生态与部署入口](https://docs.langchain.com/oss/python/langgraph/overview)

## 实验：在另一个进程里继续审批

一份 v3 报告等人确认。第一次执行必须停在审批处，进程随后正常退出。第二次启动只能依靠本地数据库和相同的线程标识恢复。这样可以同时验证两件事，检查点究竟存在哪里，以及恢复时节点里的哪一段代码会重新运行。

以下示例使用 [SqliteSaver](https://reference.langchain.com/python/langgraph.checkpoint.sqlite/SqliteSaver)，已在 Python 3.12.13、LangGraph 1.3.3 和 SQLite 检查点扩展 3.2.0 上用独立进程验证。安装依赖需要联网，运行示例无需模型或 API Key。用新的空目录和独立虚拟环境，从该目录运行全部命令。不要复用包含真实审批记录的数据库。

```sh
python3 -m venv .venv
.venv/bin/python -m pip install langgraph==1.3.3 langgraph-checkpoint-sqlite==3.2.0
```

保存为 `review.py`。示例用固定的布尔值模拟同意，真实审批需要额外验证审批人、权限、版本和操作状态。

```python
import sys
from typing import TypedDict
from langgraph.graph import StateGraph, START, END
from langgraph.checkpoint.sqlite import SqliteSaver
from langgraph.types import Command, interrupt

class Report(TypedDict):
    version: str
    approved: bool

def review(state):
    print("进入审核节点", state["version"])
    decision = interrupt({"version": state["version"]})
    return {"approved": decision is True}

builder = StateGraph(Report)
builder.add_node("review", review)
builder.add_edge(START, "review")
builder.add_edge("review", END)
config = {"configurable": {"thread_id": "R-17"}}

with SqliteSaver.from_conn_string("review.sqlite") as db:
    graph = builder.compile(checkpointer=db)
    if sys.argv[1] == "start":
        graph.invoke({"version": "v3", "approved": False}, config)
        print("等待", graph.get_state(config).next)
    elif sys.argv[1] == "resume":
        if graph.get_state(config).next != ("review",):
            raise SystemExit("没有待处理的审核")
        result = graph.invoke(Command(resume=True), config)
        print(result["version"], result["approved"])
```

分三次运行。每条命令都会创建新的 Python 进程。Windows 下将 `.venv/bin/python` 换成 `.venv\Scripts\python.exe`。

```sh
.venv/bin/python review.py start
.venv/bin/python review.py resume
.venv/bin/python review.py resume
```

| 调用 | 本站观察到的结果 | 说明 |
| --- | --- | --- |
| start | 进入审核节点 v3，等待 `('review',)` | 当前线程有未完成步骤 |
| 第一次 resume | 再次进入审核节点 v3，输出 `v3 True` | 进程间状态保留，节点从头运行 |
| 第二次 resume | 提示“没有待处理的审核”并退出 | 本例在恢复前检查了下一节点 |

**为什么会打印两次“进入审核节点”？** [中断规则](https://docs.langchain.com/oss/python/langgraph/interrupts)说明恢复时包含中断的节点会从头开始。打印日志影响不大，如果同一个位置换成创建工单，这条语句就有再次写入的机会。可以把业务写入拆到审批之后的独立节点，按[长任务恢复](../../notes/durable-execution.md)中的操作键核对目标结果。

### 两个有用的对照

- 执行 start 后，仅在恢复进程中把线程改为 `R-18`。查询指向另一个线程，示例的检查会阻止恢复。再切回 `R-17` 确认原任务仍能继续。
- 将持久化后端换成进程内保存器。即使线程名相同，第二个进程也读不到第一个进程的内存。这个对照能识别只在同一进程中反复调用的测试盲点。[检查点与存储](https://docs.langchain.com/oss/python/langgraph/persistence)

本例只演示单个节点、单次确认和一个本地写入者。多个审核并发、旧版本迁移和分布式存储需要另行验证。实验结束后关闭进程，删除这个专用目录中的 `review.sqlite` 和虚拟环境即可。
