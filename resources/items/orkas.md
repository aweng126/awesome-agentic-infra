---
name: Orkas
summary: 面向个人和小团队的本地优先桌面 Agent 工作区。Commander 将目标拆解成任务，协调专业 Agent，在会话中汇总进度和产物。
type: project
topic: runtime-and-orchestration
role: agent-product
delivery: self-hosted
keywords: [通用 Agent, 多 Agent 协作, 任务交接, 桌面应用]
url: https://github.com/Orkas-AI/Orkas
anchor: resource-orkas
order: 103
links:
  - label: 产品官网与下载
    url: https://orkas.ai/
  - label: Commander 协作流程
    url: https://orkas.ai/agents/commander/
  - label: 用户指南
    url: https://orkas.ai/docs/
maintainer: Orkas AI
form: 本地桌面 Agent 应用，可连接所配置的模型服务
license: MIT（公开桌面版源码）
reviewedAt: '2026-12-14'
capabilities:
  - id: task-activity-view
    scope: Commander 在会话中跟进可见的执行步骤、任务交接与待确认事项，并汇总需要用户复核的交付结果。
    source: https://orkas.ai/agents/commander/
---

## 背景与目标

Orkas 面向需要在一次任务中衔接调研、创作或开发的个人和小团队。应用提供桌面会话，由 Commander 根据用户给出的目标规划工作并协调专业 Agent。[产品主页](https://orkas.ai/)和[公开源码](https://github.com/Orkas-AI/Orkas)提供使用入口。

## 核心能力

- **目标拆解与交接**。Commander 将工作拆成可跟踪的步骤，安排适合的 Agent 执行并汇总交付物。用户可在会话中检查结果和需要确认的问题。[Commander 工作方式](https://orkas.ai/agents/commander/)
- **代码任务**。ProductDeveloper 可以读取项目代码、编辑文件并运行检查。已安装并完成配置的外部 CLI Agent 也可接入桌面应用，例如 Claude Code 或 Codex。[ProductDeveloper](https://orkas.ai/agents/product-developer/)与[公开仓库](https://github.com/Orkas-AI/Orkas)

## 核心概念与工作方式

项目用于集中指令、参考资料和相关任务。一次会话承载用户目标，Commander 协调合适的 Agent 和工具。程序在设备上运行，远程模型调用会向选用的服务传送完成调用所需的内容。工具执行范围取决于配置和权限。[用户指南](https://orkas.ai/docs/)和[安全说明](https://orkas.ai/security/)

## 使用场景与接入方式

在 macOS 或 Windows 上通过[官网](https://orkas.ai/)获取安装入口，也可从 MIT 许可的[桌面源码仓库](https://github.com/Orkas-AI/Orkas)了解构建方法。测试协作链时，可先给一个无需外部发布的小任务，例如用两份本地资料写一页带出处的摘要。核对任务进度、摘要里的出处和产物，确认系统把需要用户判断的内容留在交付中。
