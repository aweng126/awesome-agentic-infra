---
name: Qwen Code
summary: 阿里 Qwen 团队的开源 Coding Agent，提供本地执行循环、工具与会话管理，可通过非交互 CLI、SDK 和 ACP 接入自动化流程。
type: project
topic: runtime-and-orchestration
role: agent-harness
delivery: self-hosted
aliases: ["Qwen Code CLI", "qwen-code"]
keywords: ["Coding Agent", "Agent Harness", "headless", "SDK", "ACP", "子 Agent"]
url: https://github.com/QwenLM/qwen-code
anchor: resource-qwen-code
order: 26
links:
  - label: 官方仓库
    url: https://github.com/QwenLM/qwen-code
  - label: 官方文档
    url: https://qwenlm.github.io/qwen-code-docs/en/users/overview/
  - label: TypeScript SDK
    url: https://qwenlm.github.io/qwen-code-docs/en/developers/sdk-typescript/
  - label: Python SDK
    url: https://github.com/QwenLM/qwen-code/blob/main/docs/developers/sdk-python.md
maintainer: 阿里 Qwen 团队与社区
form: 开源本地 Coding Agent，附程序化 SDK
license: Apache-2.0（CLI 与 TypeScript SDK）；模型与外部服务分别适用其条款
updatedAt: '2026-12-30'
reviewedAt: '2026-09-28'
capabilities:
  - id: session-state
    scope: TypeScript SDK 通过会话标识关联多轮交互；具体会话恢复及业务状态留存应按实际接口版本核验。
    source: https://qwenlm.github.io/qwen-code-docs/en/developers/sdk-typescript/
  - id: execution-events
    scope: SDK 提供分类的消息与结果流，供宿主显示交互进展；不等同于持久审计。
    source: https://qwenlm.github.io/qwen-code-docs/en/developers/sdk-typescript/
  - id: human-review
    scope: TypeScript SDK 可用 canUseTool 处理需要确认的操作，自动获准的调用不经过这一回调。
    source: https://qwenlm.github.io/qwen-code-docs/en/developers/sdk-typescript/
---

## 背景与目标

Qwen Code 将模型调用、仓库上下文和工具执行组织成完整的编码任务循环，可在终端、编辑器或自动化程序中运行。它最初基于 Gemini CLI，后续独立演进；Qwen Code 是执行框架，Qwen Coder 则是可供其调用的模型系列。[官方仓库](https://github.com/QwenLM/qwen-code)

## 核心能力

- **任务执行与扩展**：支持子 Agent、技能、MCP、Hooks 和会话管理，在读取代码、修改文件及执行命令之间持续处理任务反馈。[能力概览](https://github.com/QwenLM/qwen-code)
- **程序化接入**：提供非交互 CLI 及 TypeScript、Python、Java SDK。TypeScript SDK 可接收流式消息、控制会话并自定义工具审批，官方将该 SDK 标为实验性。[SDK 文档](https://qwenlm.github.io/qwen-code-docs/en/developers/sdk-typescript/)

## 核心概念与工作方式

CLI 承担工作区中的 Agent 执行，SDK 将提示、模型选择、权限与 MCP 配置传给执行进程，再消费助手消息和最终结果。TypeScript SDK 默认使用随包提供的 CLI；Python SDK 当前依赖外部 `qwen` 可执行文件。[TypeScript SDK](https://qwenlm.github.io/qwen-code-docs/en/developers/sdk-typescript/)、[Python SDK](https://github.com/QwenLM/qwen-code/blob/main/docs/developers/sdk-python.md)

## 使用场景与接入方式

适合仓库维护、测试修复及 CI 中的批量编码任务。可在项目目录运行 `qwen`，通过 `qwen -p` 发起非交互任务，或把 SDK 嵌入自己的开发工具；官方也提供 ACP 与实验性服务模式入口。[使用入口](https://github.com/QwenLM/qwen-code)

## 接入前要确认什么

- **运行位置**。区分本地 CLI、封装 CLI 的 SDK 和部署在工作进程池中的 Hosted Harness。先记录实际执行程序版本，再检查控制面和客户端支持的接口。
- **中断恢复**。测试切换会话、工作进程失去租约、追踪断开三种情况。对有外部写入的任务，恢复前先核对目标系统中的结果。
- **执行边界**。受限 Shell、分布式追踪等设置有各自的适用范围。上线前分别核对工具权限、运行环境和记录内容。

## 把非交互运行接入作业系统

假设已有定时作业负责拉取仓库和运行测试，只想增加一步解释失败日志。先确定下游究竟消费一份最终结果，还是要在任务进行时展示进度。两种消费者需要不同的输出处理方式。[非交互模式](https://qwenlm.github.io/qwen-code-docs/en/users/features/headless/)

下面是按官方参数编写的命令示例。需要已配置的 Qwen Code 和模型访问权限，运行可能产生费用。请在空的临时目录中使用合成数据。本站核对了参数说明，未调用模型。

```sh
qwen -p "解释日期测试错误：2 月没有 31 日。只返回文字说明。" --output-format json
```

一次性消费者等进程结束，分开读取标准输出、错误输出和退出码。需要过程信息时，按所用版本的 `stream-json` 契约解析事件，区分片段、完成事件和错误。模型给出的解释可以附在报告里，测试是否真的通过仍取决于测试执行器。

| 注入条件 | 应保存的证据 | 可接受的恢复动作 |
| --- | --- | --- |
| 最后一个事件前进程退出 | 已收到的事件、退出码、未完结标记 | 核对任务记录，避免把部分文本当结论 |
| 操作需要确认 | 请求标识、触发时间、用户决定 | 有交互入口时转交用户，无法确认时停止该步 |
| 运行环境升级 | SDK、实际 CLI 版本、输出样本 | 重放解析测试，检查字段含义和取消行为 |

TypeScript SDK 的 `canUseTool` 可以处理需要确认的工具操作。已自动获准的动作可能跳过回调，不能依靠回调次数统计所有工具调用。[SDK 权限选项](https://qwenlm.github.io/qwen-code-docs/en/developers/sdk-typescript/)

如果使用下方的版本对照表，先确认应用加载的是内置 CLI，还是自行指定的执行文件。记录一次实际执行用到的版本，比只保存依赖声明更适合复现解析问题。

### 同一份日志，终端能读，为什么作业读不到

假设测试日志写在工作区旁边的另一个目录。开发者在终端确认后能读，夜间作业却没给出任何失败原因。先查工具的授权记录。日志可能根本没有进入模型的输入。

[0.31.0 的 AUTO 模式](https://github.com/QwenLM/qwen-code/releases/tag/v0.31.0)会检查读取工具的目标路径。路径在活动工作区之外，也不属于内置允许目录，且没有显式放行规则时，交互运行要求当次确认，不提供“始终允许”。非交互运行会拒绝。文件读取、列目录和内容搜索都要考虑这层检查。[适用范围与例外](https://github.com/QwenLM/qwen-code/pull/21673)

用合成日志做对照。把同样的一行 `case-17 failed` 分别放在工作区内和上述需要确认的目录中，固定版本与工具，记录两种运行方式下的读取结果。缺少日志的作业应报告“未能读取”，不要计为零失败。若任务只需要这一行，可由作业先把脱敏片段交到工作区。临时目录可能属于内置允许范围，拿它做反例前先检查配置。

## 子会话读到的是哪一版代码

假设主会话刚修好日期计算，另开一个会话独立跑测试。两个会话都说自己在同一个仓库里，测试却仍然失败。可以先看子会话拿到的提交和文件内容，再排查测试环境。

[Qwen Code 0.30.0](https://github.com/QwenLM/qwen-code/releases/tag/v0.30.0) 的新建本地子会话可选 `isolation: "worktree"`。按[实现说明](https://github.com/QwenLM/qwen-code/pull/20130)，检出起点是父会话已经提交的 `HEAD`。父目录里未提交的修改不会随之带过去。成功完成一轮后可以按返回的路径检查工作树。若在提示被受理前启动失败，准备好的工作树会被清理。

### 实验：对照提交、暂存区和两个工作目录

同一份文件先后写三个版本。`v1` 已提交，`v2` 只进了暂存区，`v3` 只在父目录里。猜一猜，从 `HEAD` 开出的新目录会读到哪个版本？

在 macOS 或 Linux 的一个普通终端运行整段命令，只需要 Git 和 Shell。示例使用一次性仓库，退出时自动清理。本站用 Git 2.50.1 验证了 [Git 工作树](https://git-scm.com/docs/git-worktree)的起点，未启动 Qwen 服务或调用模型。

```sh
(
  set -eu
  tmp=$(mktemp -d /tmp/agent-worktree.XXXXXXXX)
  trap 'rm -rf -- "$tmp"' EXIT
  git init -q "$tmp/parent"
  cd "$tmp/parent"
  printf 'v1\n' > rule.txt
  git add rule.txt
  git -c user.name=Demo -c user.email=demo@example.invalid \
      -c commit.gpgSign=false commit -qm baseline
  printf 'v2\n' > rule.txt
  git add rule.txt
  printf 'v3\n' > rule.txt
  git worktree add -q --detach ../child HEAD
  printf 'HEAD    '; git --no-pager show HEAD:rule.txt
  printf 'index   '; git --no-pager show :rule.txt
  printf 'parent  '; cat rule.txt
  printf 'child   '; cat ../child/rule.txt
)
```

| 读取位置 | 实测 | 如何解释 |
| --- | --- | --- |
| HEAD | v1 | 提交里只有第一个版本 |
| index | v2 | 暂存区准备了下一次提交 |
| parent | v3 | 父目录继续编辑了同一文件 |
| child | v1 | 新目录从指定提交检出 |

再做一次对照。在 `git worktree add` 前插入下面这一行。它提交已经暂存的 `v2`，不会顺带保存父目录中刚写的 `v3`。

```sh
git -c user.name=Demo -c user.email=demo@example.invalid -c commit.gpgSign=false commit -qm staged
```

这次四处依次读到 `v2、v2、v3、v2`。交接时，可以给出一个经确认的提交，或用基线加补丁重建再核对文件摘要。需要限制进程使用的端口、缓存或计算资源时，还要另行选择[执行环境](../../notes/sandbox-execution-landscape.md)。

### 会话上限和单个进程的负载

同一版的 `qwen serve` 将活跃会话分配到多个 ACP 子进程，默认每个子进程容纳 8 个会话，可用 `--max-sessions-per-child` 调整。守护进程对每个工作区的并发活跃会话默认上限则从 32 提到 128，已有显式配置优先。[进程分配](https://github.com/QwenLM/qwen-code/pull/19983) · [工作区上限](https://github.com/QwenLM/qwen-code/pull/20100)

两个数字回答不同的问题。要验证第九个会话如何分配，先在同一工作区保持前八个会话活跃，记录实际配置、进程标识与会话归属。要估算能同时完成多少任务，还需测工具耗时和模型端点的可用容量。工作区上限无法给出吞吐量。

### 多个会话能否共享进度

[0.35.0 的 Swarm](https://github.com/QwenLM/qwen-code/pull/22615) 由守护进程组织协调者和子会话，`experimental.swarm` 默认关闭。启用后仍需在会话中主动启动。共享消息板和计划可以告诉同伴“补丁已准备好”，同伴实际拿到哪个工作树、哪个提交，要用上面的文件对照再查一次。

## 工作区技能从哪里来

用同一个测试仓库做三次检查。先看调用从哪里加载文件，再看同事的改派习惯会生成什么，最后检查工作区真正写入了什么。

| 变化 | 可以观察到的结果 | 升级时检查 |
| --- | --- | --- |
| [0.32.0](https://github.com/QwenLM/qwen-code/releases/tag/v0.32.0) 调整 Serve 的技能加载 | 直接使用安装路径，取消逐轮复制。技能能按原目录结构引用共享文件 | 让技能读取一个相对路径下的测试文件。记录实际读取的版本，查找还有没有依赖旧副本路径的脚本 |
| [0.33.1](https://github.com/QwenLM/qwen-code/releases/tag/v0.33.1) 提供 Inbox 技能草稿 | 多个 PR 被反复转交给已有开发会话后，工作区经验可以预览、下载 | 只下载草稿，确认项目未多出已安装的技能，权限也没有随偏好改变 |
| [0.35.0](https://github.com/QwenLM/qwen-code/releases/tag/v0.35.0) 支持受控安装与回滚 | 在受信任且获准的本地工作区，由守护进程根据有效经验生成内容，经确认后写入 | 用副本试验正常回滚，再手工改动已安装的文件。默认回滚应停下来，保留外部修改 |

技能用来复用操作步骤。谁能改代码、哪次调用可以提交，仍由工作区和工具的权限决定。核对[安装路径变化](https://github.com/QwenLM/qwen-code/pull/22323)、[学习与预览](https://github.com/QwenLM/qwen-code/pull/22554)和[受控安装条件](https://github.com/QwenLM/qwen-code/pull/23102)。

## TypeScript SDK 与内置 CLI 对照

部分 SDK 发布说明保留了多个历史版本段落。下表保留本站此前核对的对应关系，0.1.45 至 0.1.65 的内置版本取自相应发布包的 `dist/BUNDLED_CLI_VERSION`。其中 0.1.53 至 0.1.65 另用 npm 元数据中的完整性摘要核对了下载文件，未安装或运行 SDK。

| SDK | 内置 CLI | 核对依据 |
| --- | --- | --- |
| 0.1.44 | 0.29.3 | [发布说明](https://github.com/QwenLM/qwen-code/releases/tag/sdk-typescript-v0.1.44) |
| 0.1.45 | 0.29.4 | [发布说明](https://github.com/QwenLM/qwen-code/releases/tag/sdk-typescript-v0.1.45) · [npm 发布包](https://registry.npmjs.org/@qwen-code/sdk/-/sdk-0.1.45.tgz) |
| 0.1.46 | 0.29.5 | [发布说明](https://github.com/QwenLM/qwen-code/releases/tag/sdk-typescript-v0.1.46) · [npm 发布包](https://registry.npmjs.org/@qwen-code/sdk/-/sdk-0.1.46.tgz) |
| 0.1.47 | 0.29.6 | [npm 发布包](https://registry.npmjs.org/@qwen-code/sdk/-/sdk-0.1.47.tgz) |
| 0.1.48 | 0.29.7 | [npm 发布包](https://registry.npmjs.org/@qwen-code/sdk/-/sdk-0.1.48.tgz) |
| 0.1.49 | 0.29.8 | [npm 发布包](https://registry.npmjs.org/@qwen-code/sdk/-/sdk-0.1.49.tgz) |
| 0.1.50 | 0.29.9 | [npm 发布包](https://registry.npmjs.org/@qwen-code/sdk/-/sdk-0.1.50.tgz) |
| 0.1.51 | 0.29.10 | [npm 发布包](https://registry.npmjs.org/@qwen-code/sdk/-/sdk-0.1.51.tgz) |
| 0.1.52 | 0.30.0 | [发布说明](https://github.com/QwenLM/qwen-code/releases/tag/sdk-typescript-v0.1.52) · [npm 发布包](https://registry.npmjs.org/@qwen-code/sdk/-/sdk-0.1.52.tgz) |
| 0.1.53 | 0.30.1 | [发布说明](https://github.com/QwenLM/qwen-code/releases/tag/sdk-typescript-v0.1.53) · [npm 发布包](https://registry.npmjs.org/@qwen-code/sdk/-/sdk-0.1.53.tgz) |
| 0.1.54 | 0.30.2 | [发布说明](https://github.com/QwenLM/qwen-code/releases/tag/sdk-typescript-v0.1.54) · [npm 发布包](https://registry.npmjs.org/@qwen-code/sdk/-/sdk-0.1.54.tgz) |
| 0.1.55 | 0.30.3 | [发布说明](https://github.com/QwenLM/qwen-code/releases/tag/sdk-typescript-v0.1.55) · [npm 发布包](https://registry.npmjs.org/@qwen-code/sdk/-/sdk-0.1.55.tgz) |
| 0.1.56 | 0.30.5 | [发布说明](https://github.com/QwenLM/qwen-code/releases/tag/sdk-typescript-v0.1.56) · [npm 发布包](https://registry.npmjs.org/@qwen-code/sdk/-/sdk-0.1.56.tgz) |
| 0.1.57 | 0.30.6 | [发布说明](https://github.com/QwenLM/qwen-code/releases/tag/sdk-typescript-v0.1.57) · [npm 发布包](https://registry.npmjs.org/@qwen-code/sdk/-/sdk-0.1.57.tgz) |
| 0.1.58 | 0.30.8 | [发布说明](https://github.com/QwenLM/qwen-code/releases/tag/sdk-typescript-v0.1.58) · [npm 发布包](https://registry.npmjs.org/@qwen-code/sdk/-/sdk-0.1.58.tgz) |
| 0.1.59 | 0.30.9 | [发布说明](https://github.com/QwenLM/qwen-code/releases/tag/sdk-typescript-v0.1.59) · [npm 发布包](https://registry.npmjs.org/@qwen-code/sdk/-/sdk-0.1.59.tgz) |
| 0.1.60 | 0.31.0 | [发布说明](https://github.com/QwenLM/qwen-code/releases/tag/sdk-typescript-v0.1.60) · [npm 发布包](https://registry.npmjs.org/@qwen-code/sdk/-/sdk-0.1.60.tgz) |
| 0.1.61 | 0.31.1 | [发布说明](https://github.com/QwenLM/qwen-code/releases/tag/sdk-typescript-v0.1.61) · [npm 发布包](https://registry.npmjs.org/@qwen-code/sdk/-/sdk-0.1.61.tgz) |
| 0.1.62 | 0.32.0 | [发布说明](https://github.com/QwenLM/qwen-code/releases/tag/sdk-typescript-v0.1.62) · [npm 发布包](https://registry.npmjs.org/@qwen-code/sdk/-/sdk-0.1.62.tgz) |
| 0.1.63 | 0.33.1 | [发布说明](https://github.com/QwenLM/qwen-code/releases/tag/sdk-typescript-v0.1.63) · [npm 发布包](https://registry.npmjs.org/@qwen-code/sdk/-/sdk-0.1.63.tgz) |
| 0.1.64 | 0.34.0 | [发布说明](https://github.com/QwenLM/qwen-code/releases/tag/sdk-typescript-v0.1.64) · [npm 发布包](https://registry.npmjs.org/@qwen-code/sdk/-/sdk-0.1.64.tgz) |
| 0.1.65 | 0.35.0 | [发布说明](https://github.com/QwenLM/qwen-code/releases/tag/sdk-typescript-v0.1.65) · [npm 发布包](https://registry.npmjs.org/@qwen-code/sdk/-/sdk-0.1.65.tgz) |

## Managed Agent 兼容性记录

### 点了立即发送，还来得及改吗

[0.35.0](https://github.com/QwenLM/qwen-code/releases/tag/v0.35.0) 的 Managed Web Shell 可以对正在运行的回合使用 `Send now`。队列里有多条消息时还能一起发送。保持队列可用，准备同一条更正“只读第 3 版”，让它在两个时刻到达。

- **模型正在回复，尚未发出工具调用。** 若还可以继续下一轮推理，且确实取得了排队消息，执行器会中断当前模型流，保留已展示的文字，按队列顺序送入更正。
- **工具调用已经发出。** 让这批工具正常结束，等下一个可处理消息的时点再读更正。检查工具实际读取的版本，必要时重新生成草稿。

[上游实现与测试](https://github.com/QwenLM/qwen-code/pull/22951)限定了这个时机。对外写入还要查目标系统的回执。界面接受了更正，不能证明旧操作已撤回。 [桌面版 0.35.0](https://github.com/QwenLM/qwen-code/releases/tag/desktop-v0.35.0)也列出了同一项改动。排查时先记录前端与实际运行的服务端版本，不能只看本机的 SDK 版本。

### 同一条 PR 上的决定依据哪次提交

[0.34.0 的事件追踪](https://github.com/QwenLM/qwen-code/releases/tag/v0.34.0)支持从 Event Inbox 的事件编号回看决定、执行结果和关联会话。让助手根据提交 A 的事件 E1 给出判断，再推入提交 B 产生 E2。重启后分别查看两条记录，A 的决定应归在 E1。只有 E2 的结果才能回答 B 是否通过。

工作区能看到某个事件，并不意味着当前身份还能查看相关 Agent 的执行轨迹。遇到缺失记录先核对事件编号和访问范围。[上游核验场景](https://github.com/QwenLM/qwen-code/pull/22892)

### 内置 CLI 对得上，为什么本地服务仍然起不来

[0.30.8 的已知问题](https://github.com/QwenLM/qwen-code/releases/tag/v0.30.8)记录了两处独立的启动故障。该版发布时缺少 Managed 服务端运行包。即使能提供运行包，从 0.30.6 或更早版本沿用的本地 H2 数据库也可能因初始脚本变化而无法通过 Flyway 校验。SDK 携带的 CLI 版本只回答了启动哪个客户端。

在隔离的测试目录先核对对应版本的服务端文件，再用旧数据副本验证启动、会话列表与工作区关联。官方给 0.30.8 的重置指引要求一起归档数据库与工作区，再初始化空库。能打开空库不能证明旧会话已经迁移。保留原始数据，按目标版本核对升级路径。

[0.31.0](https://github.com/QwenLM/qwen-code/releases/tag/v0.31.0) 的发布附件中可以核对服务端 JAR 和校验文件。这一版的 `qwen serve --managed` 默认沿用内嵌 H2，可通过 `--managed-db-url` 等配置改用 MySQL 8 及以上版本。切换前用一份测试会话分别检查列表、历史内容与恢复入口。能连上新库只验证了连接，旧会话是否可读还要单独核对。

### 会话唤醒与遥测

0.29.9 将 Managed Agent 的追踪上下文传到后台工具调用和自动化任务。会话唤醒时，即使查找原追踪记录失败，恢复流程也会继续，只是新记录缺少与原调用的关联。0.29.10 还会保留已安排下次唤醒的守护进程会话，避免用户切换会话或关闭 Web Shell 标签页后循环任务停止。[0.29.9 发布说明](https://github.com/QwenLM/qwen-code/releases/tag/v0.29.9) · [0.29.10 发布说明](https://github.com/QwenLM/qwen-code/releases/tag/v0.29.10)

0.29.7 的 Managed Agent ACP 端点增加标准会话加载、列举和恢复等能力，并统一 JSON-RPC 错误响应。0.29.8 则为 Managed Agent 执行链路加入默认关闭的可选 OpenTelemetry 分布式追踪。对接时需要确认客户端与运行版本支持的能力，以及遥测采集范围。[0.29.7 发布说明](https://github.com/QwenLM/qwen-code/releases/tag/v0.29.7) · [0.29.8 发布说明](https://github.com/QwenLM/qwen-code/releases/tag/v0.29.8)

### 容量与任务恢复

0.29.6 将恢复后尚未得到执行者的回合纳入 Hosted Harness 容量计算，只在有空闲回合容量时交付新任务，并在原执行者失去所有权时关闭等待请求、拒绝迟到回复。扩展子 Agent 可配置 `maxTurns`，限制单次回合中的模型调用轮数。这些是执行控制与恢复机制，不保证外部副作用仅执行一次。[0.29.6 发布说明](https://github.com/QwenLM/qwen-code/releases/tag/v0.29.6)

0.29.5 修复 Hosted Harness 工作领取停滞后的租约续期和响应丢失后的任务状态恢复，并将回复期限的起点改为请求实际送达时刻。该版本也提供 Hosted Agent Sessions 可选的受限 Shell 配置。它不是默认配置，也不代表所有本地 CLI、工具或整个部署环境都受到相同隔离；仍需核实执行环境和权限边界。[0.29.5 发布说明](https://github.com/QwenLM/qwen-code/releases/tag/v0.29.5)

### 工作进程调度

CLI 0.29.3 为只拉取任务的工作进程池补齐了通过对象存储准备、检查和预览扩展包的流程。0.29.4 将拉取设为唯一调度方式，移除了旧的推送和 HTTP 直连模式。[0.29.3 发布说明](https://github.com/QwenLM/qwen-code/releases/tag/v0.29.3) · [0.29.4 调度变更](https://github.com/QwenLM/qwen-code/releases/tag/v0.29.4)
