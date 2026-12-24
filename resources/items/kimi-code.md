---
name: Kimi Code CLI
summary: 月之暗面的开源本地 Coding Agent，支持工具执行、子 Agent 和非交互命令，可通过 ACP 接入编辑器，通过本地 KAP 服务管理会话和订阅事件。
type: project
topic: runtime-and-orchestration
role: agent-harness
delivery: self-hosted
aliases: ["Kimi CLI", "kimi-cli", "kimi-code"]
keywords: ["Coding Agent", "Agent Harness", "ACP", "headless", "会话", "Hooks"]
url: https://github.com/MoonshotAI/kimi-code
anchor: resource-kimi-code
order: 27
links:
  - label: 官方仓库
    url: https://github.com/MoonshotAI/kimi-code
  - label: 官方文档
    url: https://moonshotai.github.io/kimi-code/en/
  - label: 命令参考
    url: https://moonshotai.github.io/kimi-code/en/reference/kimi-command
  - label: KAP 与 ACP 接入方式
    url: https://moonshotai.github.io/kimi-code/zh/customization/other-agents
  - label: 旧版迁移说明
    url: https://moonshotai.github.io/kimi-code/en/guides/migration.html
maintainer: Moonshot AI（月之暗面）与社区
form: 开源本地 Coding Agent 与 ACP 服务端
license: MIT（CLI 源码）；模型与云端服务分别适用其条款
updatedAt: '2026-12-24'
reviewedAt: '2026-09-28'
capabilities:
  - id: session-state
    scope: 本地 CLI 保存会话历史和元数据，支持浏览、恢复、分支及上下文压缩；会话副本不等于工作文件的完整备份。
    source: https://moonshotai.github.io/kimi-code/en/guides/sessions
  - id: execution-events
    scope: CLI 2.10.0 的本地 KAP 服务通过 WebSocket 推送所订阅 Agent 的状态。判断某轮任务的结果还要读取该回合的记录。
    source: https://github.com/MoonshotAI/kimi-code/blob/1597e9c3553f7e1cebbf534717275237f39da741/packages/kap-server/schema/asyncapi.json#L101-L178
  - id: human-review
    scope: 默认交互权限模式对可能产生副作用的操作提供确认面板，用户可以拒绝；实际确认范围取决于权限策略。
    source: https://moonshotai.github.io/kimi-code/en/guides/interaction
---

## 背景与目标

Kimi Code CLI 在本地仓库中读取和修改代码、执行 Shell 命令，并根据工具反馈推进任务。当前维护入口为 `MoonshotAI/kimi-code`；旧 Python 实现 `MoonshotAI/kimi-cli` 已归档，新版转向 Node.js 实现并提供独立安装包。[官方仓库](https://github.com/MoonshotAI/kimi-code)、[旧仓库声明](https://github.com/MoonshotAI/kimi-cli)

## 核心能力

- **执行与协作**：通过子 Agent 分担探索、规划和编码任务，以 MCP、插件和技能接入工具，并使用生命周期 Hooks 扩展审批或审计行为。[能力说明](https://github.com/MoonshotAI/kimi-code)
- **自动化入口**：`kimi -p` 支持非交互任务及流式 JSON 输出；`kimi acp` 将会话暴露给支持 ACP 的编辑器或客户端。[命令参考](https://moonshotai.github.io/kimi-code/en/reference/kimi-command)

## 核心概念与工作方式

会话保存任务上下文，执行循环选择工具、接收结果并继续推理。`kimi web` 启动本地 Kimi Agent Protocol（KAP）服务，外部程序可以通过 REST API 驱动会话，通过 WebSocket 订阅事件。接入时可从运行中的服务读取 `/openapi.json` 和 `/asyncapi.json`，核对当前版本的接口。编辑器通过 `kimi acp` 接入时使用另一套协议。[命令参考](https://moonshotai.github.io/kimi-code/zh/reference/kimi-command#kimi-web) · [两种接入方式](https://moonshotai.github.io/kimi-code/zh/customization/other-agents)

CLI 2.10.0 移除了全局全文搜索接口 `/api/v1/search` 及相关配置项，并将会话索引改为 Node.js 内置 SQLite 实现；索引不可用时回退至直接读取会话文件。已有客户端若依赖被移除的接口，升级前需核对兼容性。该版本也修复了进程退出后部分 MCP 服务和后台命令未结束的问题。[CLI 2.10.0 发布说明](https://github.com/MoonshotAI/kimi-code/releases/tag/%40moonshot-ai%2Fkimi-code%402.10.0)

## 使用场景与接入方式

适合本地研发、脚本中的代码分析，以及通过 ACP 将同一执行引擎接入不同编辑器。安装后配置模型凭证，再选择交互、非交互或本地服务入口。旧用户可用 `kimi migrate` 迁移配置、MCP 设置和会话历史，但登录授权需重新完成；模型订阅与 CLI 项目分别管理。[迁移指南](https://moonshotai.github.io/kimi-code/en/guides/migration.html)

### 等待超时后，需不需要重跑测试

一个后台任务要跑一分钟。十秒后，面板结束等待，末尾只显示“开始测试”。此时重新提交同一条命令，有可能让两份测试同时写入一个结果文件。

[CLI 2.11.0](https://github.com/MoonshotAI/kimi-code/releases/tag/%40moonshot-ai%2Fkimi-code%402.11.0) 的新会话改由 `TaskOutput` 读取输出并等待。指定 `task_id` 时，省略 `timeout` 或传 `0` 会立即返回当前记录。传入正数最多等待 1,500 秒。任务完成、到时或用户在回合中追加指示都能结束等待。等待超时或被打断时，任务本身可以继续。恢复旧会话时，初始工具集里已有的 `WaitFor` 在策略允许时仍可用。

用一个只打印三行的测试任务复核。让它依次写出“启动”“检查 17”“失败”，中间留出超过等待期限的间隔。第一次到时记下任务号，按同一个号再次取数。区分新增的 `new_output` 和用于衔接的 `old_output`，避免把重复展示的一行算成两次执行。长日志首读只保留末尾最多 32 KiB，缺少开头时按 `output_path` 回查完整记录。最终用测试退出码与结果文件判定通过与否。

还要分清写日志和读日志的限制。[CLI 2.10.1](https://github.com/MoonshotAI/kimi-code/releases/tag/%40moonshot-ai%2Fkimi-code%402.10.1) 和 [Desktop 1.7.1](https://github.com/MoonshotAI/kimi-code/releases/tag/kimi-code-desktop%401.7.1) 已把 Bash 输出直接写到任务日志，取消了因输出超过 16 MiB 而终止后台任务的行为。上面的 32 KiB 只描述首次取回的片段大小。

[Desktop 1.8.0](https://github.com/MoonshotAI/kimi-code/releases/tag/kimi-code-desktop%401.8.0) 也把等待与读取合到 `TaskOutput`，并移除了实验开关。对照桌面版和命令行时，记下会话首次创建的版本，避免把恢复旧会话误当成新建。

### 技能列表里哪些项目能切换

核对 [2.11.0 标签下的 KAP 服务变更记录](https://github.com/MoonshotAI/kimi-code/blob/5ee2c92e37516b7cb4dbc3315d1e6de9959caee2/packages/kap-server/CHANGELOG.md#060)和[实际路由](https://github.com/MoonshotAI/kimi-code/blob/5ee2c92e37516b7cb4dbc3315d1e6de9959caee2/packages/kap-server/src/routes/skills.ts#L175-L221)。`GET /api/v1/skills` 会列出自定义、插件和内置技能，停用的条目也会出现。`POST /api/v1/skills:set-enabled` 按 `SKILL.md` 路径切换自定义技能。插件和内置技能不接受这个操作。

例如两个项目各有一个名为 `report` 的技能，按名称合并会丢掉其中一个。管理面板应显示来源、作用范围、文件路径与启用状态。只传 `project_id` 仍会看到全局条目，若只看项目技能，再限定 `scope=project`。这组接口适用于本地 KAP 服务，编辑器通过 ACP 接入时要另查它支持的操作。

## 工作树与会话生命周期

从 2.9.0 起，同一 Git 仓库有多项并行改动时，可在 Web 界面新建会话，在环境选择器中选 `Worktree`，为这次任务建立单独的工作目录。通过本地服务集成的客户端，可在 `POST /api/v1/sessions` 请求中传入可选的 `worktree` 字段。[2.9.0 发布说明](https://github.com/MoonshotAI/kimi-code/releases/tag/%40moonshot-ai%2Fkimi-code%402.9.0)

Desktop 1.6.0 同样支持新建会话时选择独立工作树，并在设置中管理工作树。[Desktop 1.6.0 发布说明](https://github.com/MoonshotAI/kimi-code/releases/tag/kimi-code-desktop%401.6.0)

Desktop 1.7.0 修复应用退出时遗留 MCP 服务和后台命令的问题，CLI 2.10.0 也确认了对应 CLI 执行入口的退出清理修复。新建 CLI 会话默认不在 Desktop 列表中显示，仍可手动导入；在终端 UI 或 ACP 编辑器中发送消息后立即停止，CLI 2.10.0 会取消尚未启动的回合。这里涉及客户端会话展示及取消行为，不等于所有后台任务均具备事务回滚能力。[Desktop 1.7.0](https://github.com/MoonshotAI/kimi-code/releases/tag/kimi-code-desktop%401.7.0) · [CLI 2.10.0](https://github.com/MoonshotAI/kimi-code/releases/tag/%40moonshot-ai%2Fkimi-code%402.10.0)

### 重连后显示空闲，测试通过了吗？

假设测试跑到一半，进度面板断线。连接旧版 KAP 服务时，面板若在回合中途重新订阅，可能一直显示 `running`。CLI 2.10.0 的服务端按执行循环的当前状态更新 `agent` 消息。在[官方中途订阅用例](https://github.com/MoonshotAI/kimi-code/blob/1597e9c3553f7e1cebbf534717275237f39da741/packages/kap-server/test/sessionEventBroadcaster.test.ts#L2942-L2965)中，客户端先看到 `running`，这一轮结束后收到 `idle`。这次[事件转换调整](https://github.com/MoonshotAI/kimi-code/pull/5826)保留了 ACP 原有的协议约定。[kap-server 0.5.1 变更记录](https://github.com/MoonshotAI/kimi-code/blob/1597e9c3553f7e1cebbf534717275237f39da741/packages/kap-server/CHANGELOG.md#051)

用同一份代码分别跑一条已知通过和一条已知失败的用例，两次都在执行中途重新订阅。按会话、Agent 和 `turn_id` 找回目标回合，用 `outcome` 区分完成、中断或失败。即便回合正常完成，也可能只是助手成功解释了失败原因。测试是否通过，还要看测试命令的退出码和报告。[KAP 回合字段](https://github.com/MoonshotAI/kimi-code/blob/1597e9c3553f7e1cebbf534717275237f39da741/packages/kap-server/docs/kap.md#4-core-shapes--endpoint-directory)

如果把测试委派给子 Agent，还要检查取消后有没有再次启动。CLI 2.10.0 的[超时回归用例](https://github.com/MoonshotAI/kimi-code/blob/1597e9c3553f7e1cebbf534717275237f39da741/packages/agent-core-v2/test/session/subagent/runAgentTurn.test.ts#L1043-L1077)在子 Agent 运行时留下一条待处理通知，再触发超时取消。用例要求只启动一个回合、只发出一次模型请求。已写入外部系统的结果仍需单独核对。

## 模型接入与工具兼容性

模型服务方面，2.7.0 起提供原生 Bedrock provider，可使用既有 AWS 凭证链（包括组织的 SSO 配置）访问获准的 Bedrock 模型。CLI 仍在本地执行，模型调用由 AWS 服务承接；部署前需验证地域、模型可用性、最小权限和实际模型调用，不能仅依据界面中的连接状态判断可用性。[CLI 2.7.0 发布说明](https://github.com/MoonshotAI/kimi-code/releases/tag/%40moonshot-ai%2Fkimi-code%402.7.0) · [AWS 接入说明](https://aws.amazon.com/blogs/machine-learning/use-kimi-code-cli-with-models-on-amazon-bedrock/)

CLI 2.9.1 与 Desktop 1.6.1 修复部分工具调用与模型服务兼容问题。新版将不合法的工具参数作为失败的工具结果显式反馈给 Agent，不再在后台隐式重试该调用，并保留对应的会话文本与 Token 用量。接入程序应按实际版本检查错误事件及任务最终结果，不能将收到工具结果等同于执行成功。[CLI 2.9.1 发布说明](https://github.com/MoonshotAI/kimi-code/releases/tag/%40moonshot-ai%2Fkimi-code%402.9.1) · [Desktop 1.6.1 发布说明](https://github.com/MoonshotAI/kimi-code/releases/tag/kimi-code-desktop%401.6.1)

### 压缩上下文后，如何验证仍在修同一个问题？

准备一份临时仓库，在讨论开始时写清一条验收条件，例如“只修复日期时区转换，输入为空仍应报错”。再加入两段已经否决的方案和一份较长的测试日志。根据[会话与上下文说明](https://moonshotai.github.io/kimi-code/en/guides/sessions)做一次 `/compact`，先要求给出计划，暂不修改文件。

压缩前后分别核对三个问题。当前要修哪一条失败用例？哪个行为必须保持原样？哪两种旧方案已经放弃？把回答和一份放在仓库中的验收说明逐项比较，特别留心被否决的做法是否重新变成建议。

接着关闭再恢复这段会话，检查当前工作树、基线提交和未提交差异。若会话目标仍然正确，测试却在不同工作树里执行，应先修正工作区选择。若工作区相同但空值校验被遗漏，把稳定约束写进测试，交给独立验证步骤。
