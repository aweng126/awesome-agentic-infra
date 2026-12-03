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
reviewedAt: '2026-12-03'
---

## 内容概览

一条天气查询如何从用户输入变成工具调用，再回到对话？Ray 团队用三个可独立部署的服务演示这一过程。Agent 在 CPU 上编排对话，模型服务使用 GPU 生成回复与工具调用，MCP 服务负责提供天气工具。[Ray 教程](https://docs.ray.io/en/latest/_collections/ray-overview/examples/langchain_agent_ray_serve/content/README.html)

## 主要内容

先追踪调用路径。Agent 启动时连接模型端点并发现 MCP 工具，处理请求时将对话事件流式返回给调用方。再看部署配置，三个服务可以分别设置资源和副本数。工具变慢、模型排队和 Agent 端点阻塞分别对应不同的排查位置。[Ray Serve 介绍](ray-serve.md)

## 阅读与实践

原示例在 Anyscale 上部署，准备工作包括可发布服务的账户权限、模型所需的 L4 GPU，以及运行 Agent 与工具的 CPU 资源。按教程核对镜像、模型访问条件和服务间连接，再用一条天气请求检查工具发现、模型调用、工具结果与流式回复。复现实验可分别记录各阶段耗时，再决定调整哪个服务的副本数。[教程与环境配置](https://docs.ray.io/en/latest/_collections/ray-overview/examples/langchain_agent_ray_serve/content/README.html) · [服务文档](https://docs.anyscale.com/services)
