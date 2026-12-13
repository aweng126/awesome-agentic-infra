---
name: 阿里云 AgentRun
summary: 基于函数计算的 Serverless Agent 基础设施平台，提供可分别使用的 Agent Runtime、Sandbox 与模型治理组件，支持会话亲和、实例生命周期管理和按需伸缩。
type: project
topic: deployment-and-scheduling
aliases: ["Alibaba Cloud AgentRun", "AgentRun"]
keywords: ["沙盒", "阿里云", "Serverless", "函数计算", "沙箱", "会话亲和", "弹性伸缩"]
role: hosted-runtime
delivery: managed
url: https://help.aliyun.com/zh/agentrun/what-is-agentrun
anchor: resource-alibaba-cloud-agentrun
order: 3
links:
  - label: 产品文档
    url: https://help.aliyun.com/zh/agentrun/what-is-agentrun
  - label: 代码部署指南
    url: https://help.aliyun.com/zh/functioncompute/create-agent-by-code-high-code
  - label: SDK 快速开始
    url: https://docs.agent.run/docs/tutorial/quick-start
  - label: 控制台
    url: https://functionai.console.aliyun.com
maintainer: 阿里云
form: 基于函数计算的 Serverless Agent 云服务
updatedAt: '2026-12-14'
reviewedAt: '2026-12-03'
capabilities:
  - id: managed-app-deployment
    scope: 基于函数计算托管自带业务逻辑的 Agent 应用，支持代码包和自定义镜像等交付方式。
    source: https://help.aliyun.com/zh/agentrun/what-is-agentrun
  - id: session-affinity
    scope: 运行服务可让同一会话尽量关联同一实例；实例亲和不等同于业务状态持久化。
    source: https://help.aliyun.com/zh/agentrun/what-is-agentrun
  - id: release-management
    scope: 运行时提供版本、服务端点与灰度发布能力；具体发布配置按应用类型核对。
    source: https://help.aliyun.com/zh/agentrun/what-is-agentrun
---

## 背景与目标

Agent 从本地代码变成在线服务后，还需要运行环境、模型访问、工具执行、凭证管理与运行观测。AgentRun 基于阿里云函数计算提供这些基础设施，目标是让开发者使用熟悉的框架编写 Agent，再按需接入托管能力。平台同时提供无代码、低代码和高代码入口；本条目主要介绍与自建 Agent 相关的运行服务。参见 [产品介绍](https://help.aliyun.com/zh/agentrun/what-is-agentrun)。

## 核心能力

- **托管执行**：部署 Agent 服务，管理计算实例、版本和访问入口，根据负载伸缩；支持缩容至零及空闲浅休眠。
- **会话亲和**：让同一会话的请求尽量复用运行实例，配合并发会话数与空闲时间配置管理资源。
- **工具执行**：通过独立 Sandbox 组件提供代码解释器和浏览器操作环境。
- **配套服务**：独立模型代理层提供负载均衡、Fallback、并发与超时控制；可结合凭证管理及基于 OpenTelemetry 的调用链观测。

组件可按需使用。需要自定义业务逻辑时，高代码模式支持代码包、OSS 代码包、在线编辑或容器镜像，运行环境覆盖 Python、Node.js、Java，并可配置网络、执行角色和启动方式；支持版本管理和灰度发布。参见 [代码部署指南](https://help.aliyun.com/zh/functioncompute/create-agent-by-code-high-code)。

## 核心概念与工作方式

Agent Runtime 承载 Agent 应用，Sandbox 承载由 Agent 调用的代码或浏览器任务，模型与工具配置则提供外部能力的连接信息。运行时负责接收请求和管理实例，任务步骤仍由部署的应用决定。

会话亲和描述请求与实例之间的关联，业务需要长期保存的状态则应通过应用及存储组件管理。开发者可以沿用已有框架，通过 AgentRun SDK 调用平台能力，再将服务发布到运行时。SDK 的基本调用路径见 [快速开始](https://docs.agent.run/docs/tutorial/quick-start)。

## 使用场景与接入方式

适合已有 Agent 代码、希望接入阿里云 Serverless 环境的团队，也适合只需要托管沙箱或模型访问组件的应用。可先按 SDK 示例在本地运行，再通过代码或镜像创建 Agent，设置资源规格、网络与凭证，完成调试后发布版本。

在本仓库中，AgentRun 属于部署与调度主题；[运行时与编排](../runtime-and-orchestration.md) 中的框架决定任务逻辑，而这里的云服务提供应用上线后的执行与管理环境。

### 会话命中旧实例时，怎样发现漏存的状态？

准备一个只处理合成报表的测试版本。在进程启动时生成随机标记，每次请求返回这个标记、当前内存计数和已落库的最后一行。标记仅供实验排查，业务进度按稳定任务号查询。

1. 连续请求同一个会话两次，记录标记是否一致。若计数从 1 变 2，说明本轮观察到了进程复用。
2. 让任务在第 80 行停止，先保存进度。按测试环境配置等待空闲实例释放，核实实例确已更换后再请求。若标记没变，这次没有覆盖换实例的情况。
3. 新进程应能读出第 80 行，从 81 继续。若对话还在但报表从头生成，核对应用实际写入的检查点和取回进度用的任务号。

[运行时说明](https://help.aliyun.com/zh/agentrun/what-is-agentrun)介绍了会话亲和与空闲释放。复测时记录[实例并发和空闲参数](https://help.aliyun.com/zh/functioncompute/create-agent-by-code-high-code)，将短时间复用率与更换进程后的恢复成功率分开报告。使用测试资源会产生相应费用，完成后清理。
