---
name: AWS Lambda MicroVMs
summary: AWS Lambda 提供的无服务器沙箱计算服务，基于 Firecracker 提供独立微虚拟机，支持从预初始化镜像启动、暂停恢复、独立任务端点及生命周期管理。
type: project
topic: sandbox-and-execution
role: sandbox-service
delivery: managed
aliases: ["Lambda MicroVMs", "AWS MicroVMs"]
keywords: ["沙箱", "Firecracker", "microVM", "Serverless", "镜像快照", "暂停恢复", "AWS Lambda"]
url: https://docs.aws.amazon.com/lambda/latest/dg/lambda-microvms-guide.html
anchor: resource-aws-lambda-microvms
order: 11
links:
  - label: 官方文档
    url: https://docs.aws.amazon.com/lambda/latest/dg/lambda-microvms-guide.html
  - label: 核心概念
    url: https://docs.aws.amazon.com/lambda/latest/dg/microvms-how-it-works.html
  - label: 快速开始
    url: https://docs.aws.amazon.com/lambda/latest/dg/microvms-getting-started.html
  - label: 产品发布说明
    url: https://aws.amazon.com/about-aws/whats-new/2026/06/aws-lambda-microvms/
maintainer: Amazon Web Services
form: 托管微虚拟机执行环境与计算服务
updatedAt: '2026-12-14'
reviewedAt: '2026-12-03'
capabilities:
  - id: execution-isolation
    scope: Lambda MicroVMs 提供虚拟机级工作负载隔离；部署方仍负责身份、访问控制和数据治理。
    source: https://docs.aws.amazon.com/lambda/latest/dg/lambda-microvms-guide.html
  - id: execution-state-preservation
    scope: 支持实例暂停及恢复并保存内存和磁盘状态；实例寿命和外部连接按服务定义及应用条件处理。
    source: https://docs.aws.amazon.com/lambda/latest/dg/microvms-launching.html
  - id: environment-lifecycle
    scope: 空闲策略或 API 可触发挂起，可按配置由流量唤醒或主动恢复，达到最长时长会终止。
    source: https://docs.aws.amazon.com/lambda/latest/dg/microvms-how-it-works.html
---

## 背景与目标

AWS 于 2026 年 6 月推出 Lambda MicroVMs，为交互式开发、Agent 任务和多租户代码执行提供独立的托管计算环境。它基于 [Firecracker](firecracker.md) 虚拟化，由 AWS 管理底层计算基础设施；应用可以在虚拟机内提供自己的业务逻辑与工具环境。[官方发布说明](https://aws.amazon.com/about-aws/whats-new/2026/06/aws-lambda-microvms/)

## 核心能力

- **独立运行环境**：每个实例拥有自己的 Linux 环境，供单个租户、任务或会话使用。[产品概览](https://docs.aws.amazon.com/lambda/latest/dg/lambda-microvms-guide.html)
- **预初始化镜像**：Lambda 根据应用文件及镜像构建定义创建 MicroVM image，保存应用已初始化时的状态，供多个实例启动。[核心概念](https://docs.aws.amazon.com/lambda/latest/dg/microvms-how-it-works.html)
- **生命周期与状态**：支持程序化或按空闲策略控制暂停、恢复及终止。暂停保留内存和磁盘，应用在恢复时需处理外部连接等不能保证延续的状态。[生命周期文档](https://docs.aws.amazon.com/lambda/latest/dg/microvms-launching.html)

## 核心概念与工作方式

MicroVM image 定义可重复使用的执行环境，MicroVM 是从镜像创建的运行实例。Network connector 用于管理实例的网络接入边界；生命周期事件允许应用衔接初始化、暂停、恢复与结束。实例受到服务的资源与运行时长限制，因此不应把暂停等同于无限期数据保存。[核心概念](https://docs.aws.amazon.com/lambda/latest/dg/microvms-how-it-works.html)

与 [Amazon Bedrock AgentCore Runtime](amazon-bedrock-agentcore-runtime.md) 相比，Lambda MicroVMs 的主要职责是隔离计算环境，Agent 自身的模型调用、会话和执行逻辑仍由上层应用组织。[产品概览](https://docs.aws.amazon.com/lambda/latest/dg/lambda-microvms-guide.html)

## 使用场景与接入方式

可用于数据处理、交互式开发、自动化测试及按用户分配的代码执行环境。官方快速开始介绍了应用镜像、执行实例与 HTTPS 接口的接入方式；接入前应核对服务可用区域、账户配额及权限要求。[快速开始](https://docs.aws.amazon.com/lambda/latest/dg/microvms-getting-started.html)

## 流量回来时发生了什么

[生命周期说明](https://docs.aws.amazon.com/lambda/latest/dg/microvms-how-it-works.html)把挂起中、已挂起、运行中和终止分开。客户端要记录状态转换结束的时刻。若启用流量触发恢复，可以测试第一条请求是否在预期时间内完成。关闭自动恢复后，单独验证显式恢复和请求重新发送的顺序。

再从同一镜像启动两个实例，检查预初始化阶段已经生成的值。实例专属标识应在启动后建立，不能把镜像里相同的值当作两个业务任务的唯一键。验收时同时观察空闲后的首次响应、接近最长运行时间时的任务交接，以及终止后还能从外部取回哪些结果。
