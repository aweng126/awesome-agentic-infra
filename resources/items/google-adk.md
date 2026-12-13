---
name: Google Agent Development Kit (ADK)
summary: 用于组织 Agent、工具和多 Agent 工作流的开发工具包，支持图工作流、顺序与并行组合，以及会话事件管理和执行恢复。
type: project
topic: runtime-and-orchestration
aliases: ["ADK", "Google ADK", "Agent Development Kit"]
keywords: ["多 Agent", "开发工具包", "图工作流", "会话", "Runner", "事件"]
role: agent-framework
delivery: library
url: https://adk.dev/
anchor: resource-google-adk
order: 4
links:
  - label: 官网与文档
    url: https://adk.dev/
  - label: Python 仓库
    url: https://github.com/google/adk-python
  - label: 快速开始
    url: https://adk.dev/get-started/
  - label: 图工作流
    url: https://adk.dev/graphs/
maintainer: Google 与社区
form: 开源 Agent 开发工具包
license: Apache-2.0（Python SDK）
updatedAt: '2026-12-14'
reviewedAt: '2026-12-03'
capabilities:
  - id: workflow-definition
    scope: 官方图工作流抽象用于定义业务步骤及分支；各语言与版本的支持范围需分别核对。
    source: https://adk.dev/graphs/
  - id: execution-events
    scope: 通过 Event 表达交互、动作与状态变化，应用可以读取相应执行结果。
    source: https://adk.dev/events/
  - id: session-state
    scope: Session 关联应用、用户与会话标识，保存状态和事件。可恢复范围取决于 SessionService 的实现。
    source: https://adk.dev/sessions/session/
  - id: human-review
    scope: 工具确认可暂停并请求确认或结构化输入。各语言支持不同，TypeScript、Go 与 Kotlin 文档标为实验性。
    source: https://adk.dev/tools-custom/confirmation/
---

## 背景与目标

Google ADK 为 Agent 的开发、调试、评估和部署提供统一工具，采用代码定义模型、工具及协作流程。它既支持由模型决定下一步的 Agent，也支持把普通函数和 Agent 放进明确的工作流，方便从单个助手扩展到多步骤应用。[官方介绍](https://adk.dev/)

ADK 属于应用开发框架，模型服务和最终运行环境可以分别选择。官方提供 Python、TypeScript、Go、Java 和 Kotlin SDK，各语言支持的具体能力和版本可在对应文档中查看。[开发入口](https://adk.dev/get-started/)

## 核心能力

- **Agent 与工具组合**：为 Agent 配置模型、指令和工具，组织子 Agent，让不同角色承担检索、处理或回复等任务。[技术概览](https://adk.dev/get-started/about/)
- **多种流程表达**：提供顺序、并行与循环模板，以及由节点和连线表达条件分支的图工作流；也可以使用代码组织动态流程。[工作流文档](https://adk.dev/graphs/)
- **会话与事件管理**：以事件表达消息、工具调用和状态变更，将执行过程交给 Runner 与会话服务协调，供应用获取回复及中间结果。[事件说明](https://adk.dev/events/)
- **开发与评估工具**：提供命令行和本地 Web 开发界面，以及评估和部署入口，帮助开发者检查 Agent 行为。[项目仓库](https://github.com/google/adk-python)

## 核心概念与工作方式

Agent 描述单个任务角色的行为，Tool 提供外部能力，Session 保存一次交互的状态与事件。应用向 Runner 传入用户消息，Runner 驱动 Agent 执行并产出事件，事件再用于更新会话和向客户端返回结果。[技术概览](https://adk.dev/get-started/about/)、[事件说明](https://adk.dev/events/)

ADK 2.0 引入图工作流，把 Agent、代码函数、工具及人工输入放到同一执行图中，由明确的连线决定后续步骤。官方区分显式图、代码定义的动态工作流与预置模板三种组织方式。图工作流支持 Python、TypeScript、Go 2.0 以及 Kotlin 1.5（Kotlin 中仍为实验功能），不应默认所有 SDK 具备相同能力。[图工作流](https://adk.dev/graphs/)

## 使用场景与接入方式

可用于带业务工具的助手、多角色协作及需要固定处理环节的业务流程。先选择语言 SDK，配置模型凭证并定义 Agent，在本地工具中测试；需要上线时，再选择相应的服务封装和部署环境。Python 项目可从 `google-adk` 包和官方快速开始进入。[快速开始](https://adk.dev/get-started/)

### 不调用模型，检查一个会话的作用范围

费用助手记住了待复核的单据版本。下一次请求能否取回它，取决于会话键和存储实现。下面直接使用 [Session 文档](https://adk.dev/sessions/session/)里的内存服务，把查找、切换用户和更换服务分开测试。保存为 `session.py`。

```python
import asyncio
from google.adk.sessions import InMemorySessionService

async def main():
    service = InMemorySessionService()
    key = dict(app_name="expense", user_id="mei", session_id="review-7")
    await service.create_session(**key, state={"version": 3})
    current = await service.get_session(**key)
    other = await service.get_session(**{**key, "user_id": "lin"})
    fresh = await InMemorySessionService().get_session(**key)
    print(current.state["version"], other is None, fresh is None)
    await service.delete_session(**key)
    assert await service.get_session(**key) is None

asyncio.run(main())
```

使用独立虚拟环境。安装需要联网，程序只操作进程内数据，结束前删除测试会话。本站在 Python 3.12.13 下运行了下面的版本。

```bash
python -m pip install google-adk==2.16.1
python session.py
```

实际输出为 `3 True True`。第一个值来自原始会话。第二个值说明切换到 Lin 后没有查到 Mei 的会话。第三个值说明即使键完全相同，新创建的内存服务也没有之前的记录。这个结果验证了查找范围，业务系统仍需验证请求者的身份及权限。

### 把查找实验延伸到人工确认

按[工具确认指南](https://adk.dev/tools-custom/confirmation/)，工具可以等待简单确认或收集结构化答复。接入时先核对语言与会话服务支持情况。假定等待期间报销单从第 3 版改成第 4 版，恢复时要重新读取业务版本，再判断原决定能否使用。

用两个服务副本轮流接受请求。第一个发起确认，第二个处理答复。记录请求关联、等待状态和实际执行次数。若第二个副本只看得到对话文字，检查跨实例存储和事件提交方式。可沿 [ADK 事件循环](https://adk.dev/runtime/event-loop/)核对时序，再看[云端发布演练](google-cloud-agent-runtime.md)。这部分需要实际应用配合，上面的本地脚本仅验证会话层。
