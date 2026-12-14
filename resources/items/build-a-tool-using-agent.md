---
name: Build a tool-using agent
summary: Ray 官方教程，展示如何在 Anyscale 上将 Agent、模型和 MCP 工具分别部署为 Ray Serve 服务，涵盖 CPU 与 GPU 组件拆分、独立伸缩、服务间调用与 LangGraph 事件流；教程以天气查询 MCP 服务为例。
type: article
topic: deployment-and-scheduling
aliases: ["Ray Serve Agent 教程"]
keywords: ["Ray Serve", "Anyscale", "MCP", "工具服务", "CPU GPU 拆分", "独立伸缩"]
url: https://docs.ray.io/en/latest/_collections/ray-overview/examples/langchain_agent_ray_serve/content/README.html
anchor: resource-build-a-tool-using-agent
order: 12
links:
  - label: 官方来源
    url: https://docs.ray.io/en/latest/_collections/ray-overview/examples/langchain_agent_ray_serve/content/README.html
  - label: Anyscale 服务文档
    url: https://docs.anyscale.com/services
updatedAt: '2026-12-14'
reviewedAt: '2026-12-03'
---

## 内容概览

一条天气查询如何从用户输入变成工具调用，再回到对话？Ray 团队用三个可独立部署的服务演示这一过程。Agent 在 CPU 上编排对话，模型服务使用 GPU 生成回复与工具调用，MCP 服务负责提供天气工具。[Ray 教程](https://docs.ray.io/en/latest/_collections/ray-overview/examples/langchain_agent_ray_serve/content/README.html)

## 主要内容

先追踪调用路径。Agent 启动时连接模型端点并发现 MCP 工具，处理请求时将对话事件流式返回给调用方。再看部署配置，三个服务可以分别设置资源和副本数。工具变慢、模型排队和 Agent 端点阻塞分别对应不同的排查位置。[Ray Serve 介绍](ray-serve.md)

### 读代码时先分清启动和请求

[教程的第 3、4 步](https://docs.ray.io/en/latest/_collections/ray-overview/examples/langchain_agent_ray_serve/content/README.html)给出了工厂函数和服务入口。`build_agent` 用 `get_mcp_tools` 获取工具，创建 Agent。FastAPI 的生命周期函数将它保存在应用状态中。把启动时的工具发现和每次查询时的工具执行分开看，能解释“服务已运行，为什么新工具还没出现”。

| 检查点 | 一次天气查询里应该看到什么 | 少了它先查什么 |
| --- | --- | --- |
| 服务启动 | Agent 实例得到预期的工具定义 | 工具服务可达性、发现结果、实例启动时间 |
| 首次模型返回 | 可以判断要查的城市及调用的工具 | 模型是否取得工具定义，用户是否给出城市 |
| 工具完成 | 城市、时间与天气结果能关联到本次调用 | 参数、超时和返回格式 |
| 再次生成 | 对话中出现与工具结果一致的回复 | 工具结果是否回到模型，请求流是否提前结束 |

固定天气结果做一次验证，例如“海城，周三，18°C”。再用同一城市、同一天、不同温度的第二份合成结果重放。最后一句流式回答是否真的随工具数据变化？对这种任务，只验证第一段文字很容易漏掉工具结果没有被使用的问题。

### 何时值得拆成三个服务

假定模型两次生成合计 800 毫秒，工具耗时 2 秒，其他处理 200 毫秒。这条顺序路径需要 3 秒。把模型部分缩短一半只节省 400 毫秒。若等待主要来自外部天气源限流，增加 GPU 或一味增加工具副本都不能消除这个限制。

拆分部署适合有明确资源差异、需要独立发布或伸缩的团队。低流量原型可以先将工具替换成固定返回值，测一遍单进程的基线。拆分后多了网络、服务发现和实例更新，应该比较整次查询的成功率、尾延迟和空闲成本。以上数字用于推演，可在[耗时演练](../../notes/inference-serving.md)里替换为自己的测量。

## 阅读与实践

原示例在 Anyscale 上部署，准备工作包括可发布服务的账户权限、模型所需的 L4 GPU，以及运行 Agent 与工具的 CPU 资源。按教程核对镜像、模型访问条件和服务间连接，再用一条天气请求检查工具发现、模型调用、工具结果与流式回复。复现实验可分别记录各阶段耗时，再决定调整哪个服务的副本数。[教程与环境配置](https://docs.ray.io/en/latest/_collections/ray-overview/examples/langchain_agent_ray_serve/content/README.html) · [服务文档](https://docs.anyscale.com/services)

若工具响应最慢，可以先对照[在线请求的三个时刻](../../notes/deployment-capacity.md#在线调用先定位哪一段在等待)，再决定要增加工具服务副本还是协调外部接口配额。

### 如何判断已经具备多副本条件

教程使用 `MemorySaver` 保存对话状态。尝试先问一个城市的天气，再只问“明天呢”。对照同一实例连续命中、不同实例处理后续请求、实例重启后三种结果。确认请求携带相同的会话标识，再查看第二轮是否读到了第一轮的城市。若系统承诺跨实例接续，还需验证状态存储和读写一致性。可参考 [LangGraph 持久化示例](langgraph.md)。

这些是本站设计的验收步骤，未在 Anyscale 上运行。实际部署前先核算 GPU 和常驻实例费用，结束后确认三个服务与测试资源均已按平台流程释放。
