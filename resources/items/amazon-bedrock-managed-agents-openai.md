---
name: Amazon Bedrock Managed Agents for OpenAI
summary: AWS 在 Bedrock 上托管 Codex 执行循环与会话。命令可在客户账户内的 AgentCore Runtime 或自有机器上运行，只用远端工具时也能省去命令环境。
type: project
topic: deployment-and-scheduling
role: hosted-runtime
delivery: managed
aliases: ["BMA", "Bedrock Managed Agents for OpenAI"]
keywords: ["Codex Harness", "托管执行循环", "会话角色", "AgentCore Gateway", "自有执行环境"]
url: https://docs.aws.amazon.com/bedrock/latest/userguide/bedrock-managed-agents-openai.html
anchor: resource-amazon-bedrock-managed-agents-openai
order: 15
links:
  - label: 服务与环境
    url: https://docs.aws.amazon.com/bedrock/latest/userguide/bedrock-managed-agents-openai.html
  - label: API 差异
    url: https://docs.aws.amazon.com/bedrock/latest/userguide/bedrock-managed-agents-openai-differences.html
  - label: 首次运行
    url: https://docs.aws.amazon.com/bedrock/latest/userguide/bedrock-managed-agents-openai-first-agents.html
  - label: 身份与权限
    url: https://docs.aws.amazon.com/bedrock/latest/userguide/bedrock-managed-agents-openai-security.html
  - label: 预览介绍
    url: https://aws.amazon.com/blogs/machine-learning/introducing-amazon-bedrock-managed-agents-for-openai-preview/
maintainer: Amazon Web Services
form: 托管 Agent 执行服务
status:
  label: 预览
  source: https://docs.aws.amazon.com/bedrock/latest/userguide/bedrock-managed-agents-openai.html
  checked: '2026-12-30'
updatedAt: '2026-12-30'
reviewedAt: '2026-12-30'
capabilities:
  - id: managed-harness
    scope: AWS 在 Bedrock 上运行 OpenAI 的 Codex Harness，应用定义任务、工具和可用环境。
    source: https://aws.amazon.com/blogs/machine-learning/introducing-amazon-bedrock-managed-agents-for-openai-preview/
  - id: session-state
    scope: Bedrock 按会话保存消息和执行记录。文件留存取决于工作区或外部存储的生命周期。
    source: https://docs.aws.amazon.com/bedrock/latest/userguide/bedrock-managed-agents-openai.html
  - id: execution-events
    scope: 可通过 SSE 接收进度事件，也可分页读取持久记录，交付仍需核对业务系统中的产物。
    source: https://docs.aws.amazon.com/bedrock/latest/userguide/bedrock-managed-agents-openai-differences.html
  - id: execution-environment-choice
    scope: 可使用客户账户中的 AgentCore Runtime、自有执行主机或无命令环境模式。远端 MCP 工具通过 AgentCore Gateway 接入。
    source: https://docs.aws.amazon.com/bedrock/latest/userguide/bedrock-managed-agents-openai.html
---

## 背景与目标

同一份发票要查两遍。第一天发现它超出采购单金额，第二天供应商发来修订版。保留对话能解释昨天为什么退回，但今天仍要读取新附件。[AWS 的预览案例](https://aws.amazon.com/blogs/machine-learning/introducing-amazon-bedrock-managed-agents-for-openai-preview/)用这个场景说明怎样让同一件事跨多轮推进。

Amazon Bedrock Managed Agents for OpenAI（BMA）把 [Codex](codex.md) 的模型与工具调用循环托管在 Bedrock 上。团队可以让命令在自己管理的环境里执行，或只提供通过网关访问的工具。以下按 [Bedrock 端点的预览文档](https://docs.aws.amazon.com/bedrock/latest/userguide/bedrock-managed-agents-openai.html)说明。

## 核心能力

- **会话与进度**　用同一个会话接收修订版。流式事件说明执行到哪一步，按页读取的会话条目可以回看消息、命令和工具调用。[会话与事件](https://docs.aws.amazon.com/bedrock/latest/userguide/bedrock-managed-agents-openai.html#bedrock-managed-agents-openai-core-concepts)
- **执行位置**　需要操作本地文件时，在 [AgentCore Runtime](amazon-bedrock-agentcore-runtime.md) 或自己的主机运行 `codex exec-server`。它主动连接托管服务。[运行环境接入](https://docs.aws.amazon.com/bedrock-agentcore/latest/devguide/runtime-get-started-bma.html)
- **远程工具**　通过 AgentCore Gateway 接入 [MCP](mcp.md) 工具。只查询采购单时可以选 `none`，此时没有本地命令环境，网关工具依然可用。[环境选择](https://docs.aws.amazon.com/bedrock/latest/userguide/bedrock-managed-agents-openai.html)

## 核心概念与工作方式

把一次核对拆成三次可独立验证的调用。应用用 IAM 角色凭证签名创建会话。BMA 使用会话角色调用模型和网关。运行本地命令时，访问能力取决于容器的执行角色或主机上的身份。能创建会话，仍可能读不到附件。[AWS 身份与权限说明](https://docs.aws.amazon.com/bedrock/latest/userguide/bedrock-managed-agents-openai-security.html)

| 发票任务需要什么 | 环境选择 | 哪一部分由接入团队维护 |
| --- | --- | --- |
| 查询采购单，生成一段差异说明 | `none` | 网关授权、工具后端和查询范围 |
| 在账户内用程序读取表格 | `aws_bedrock_agentcore` | Runtime、镜像、执行角色和产物去向 |
| 使用已有机器上的专用转换程序 | `self_hosted` | 主机、网络、每个会话的执行服务及其退出 |

从 [OpenAI Agents API](openai-agents-api.md) 迁移时，先对照[接口差异表](https://docs.aws.amazon.com/bedrock/latest/userguide/bedrock-managed-agents-openai-differences.html)。会话、事件和条目的操作相近，签名方式、模型标识、远程工具的接入地址和执行环境要逐项核对。直接替换请求地址不足以完成迁移。

## 使用场景与接入方式

适合一张单据跨几轮处理、会话交给 AWS 管理、文件仍由业务系统保管的应用。先按[前置条件](https://docs.aws.amazon.com/bedrock/latest/userguide/bedrock-managed-agents-openai-prerequisites.html)确认区域、模型访问和调用角色。用一次只读查询验证网关，再为确实需要处理附件的任务配置执行环境。

### 断线后能找回哪一份附件

按[入门指南](https://docs.aws.amazon.com/bedrock/latest/userguide/bedrock-managed-agents-openai-first-agents.html)准备隔离的测试会话。用两份同名样表模拟修订。采购单金额为 800，第一份写 920，修订后写 800。把附件版本、金额和差异写进核对单。

1. 第一轮应得到差额 120。保留会话号、文件版本和结果文件的摘要。断开查看进度的客户端。
2. 回到原会话，分页读回第一次核对记录。提交修订版，检查第二次工具实际读取的版本，差额应为零。
3. 让新环境只拿到旧文件，观察能否识别版本不符。下一班能说出“差额为零”时，仍要从交付位置取回新核对单并验证摘要。

把会话留存和文件留存分别列入交接单。删除会话后，写入自有存储桶的对象仍可能存在。自管执行服务也要单独停止。[清理说明](https://docs.aws.amazon.com/bedrock/latest/userguide/bedrock-managed-agents-openai-cleanup.html) · [托管平台对照](../../notes/managed-agent-runtime-landscape.md#同样使用-codex谁负责保管文件)
