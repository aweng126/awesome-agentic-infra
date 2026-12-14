---
name: CodeBuddy Code
summary: 腾讯的本地 Coding Agent CLI，支持无头执行、会话恢复、MCP 与权限控制，并提供 TypeScript、Python Agent SDK 接入研发自动化。
type: project
topic: runtime-and-orchestration
role: agent-harness
delivery: self-hosted
aliases: ["腾讯 CodeBuddy Code", "CodeBuddy CLI", "CodeBuddy Agent SDK"]
keywords: ["Coding Agent", "Agent Harness", "headless", "SDK", "MCP", "会话恢复"]
url: https://www.codebuddy.cn/docs/cli/quickstart
anchor: resource-codebuddy-code
order: 28
links:
  - label: CLI 快速开始
    url: https://www.codebuddy.cn/docs/cli/quickstart
  - label: 无头模式
    url: https://www.codebuddy.cn/docs/cli/headless
  - label: Agent SDK
    url: https://www.codebuddy.cn/docs/cli/sdk
  - label: SDK 0.3.313 发布记录
    url: https://registry.npmjs.org/@tencent-ai/agent-sdk/0.3.313
  - label: 服务条款
    url: https://www.codebuddy.cn/document/term
maintainer: 腾讯
form: 本地 Coding Agent CLI，配套 TypeScript 与 Python SDK
license: TypeScript SDK 0.3.313 标注 MIT，CLI 和云服务需分别核对
updatedAt: '2026-12-14'
reviewedAt: '2026-12-14'
capabilities:
  - id: execution-events
    scope: 官方 Agent SDK 文档提供会话初始化、助手消息与结果消息，供宿主呈现进展及执行结果；审计留存需另行规划。
    source: https://www.codebuddy.cn/docs/cli/sdk
  - id: human-review
    scope: Agent SDK 提供权限模式，默认确认规则允许用户审阅操作；接入应用仍须落实最小授权及实际确认流程。
    source: https://www.codebuddy.cn/docs/cli/sdk
---

## 背景与目标

CodeBuddy Code 是腾讯面向终端工作流的 Coding Agent。本条目关注本地 CLI 与其程序化执行接口，开发者可把仓库分析、代码修改和测试任务接入脚本或自己的工具。它与 CodeBuddy IDE、编辑器插件共享产品生态，但接入入口各自独立。[快速开始](https://www.codebuddy.cn/docs/cli/quickstart)

## 核心能力

- **无头执行**：通过 `codebuddy -p` 发起任务，可选择文本、JSON 或流式 JSON 输出，并使用会话 ID 继续任务及配置工具权限。[无头模式](https://www.codebuddy.cn/docs/cli/headless)
- **SDK 控制**：官方提供 TypeScript 与 Python SDK，支持流式消息、多轮会话、Hooks、子 Agent 和 MCP；Agent SDK 当前处于 Preview 阶段。[Agent SDK](https://www.codebuddy.cn/docs/cli/sdk)

## 核心概念与工作方式

SDK 驱动 CLI 执行任务，把消息和工具结果交回应用。应用通过工作目录、模型、权限与会话参数约束运行；SDK 默认不读取文件系统中的用户及项目配置。假设某个测试工具只在项目配置中声明，交互终端能看到它，SDK 却找不到。先对比两次初始化消息里的工具列表，再按需用 `settingSources` 指定项目来源，复查列表有没有变化。[SDK 配置说明](https://www.codebuddy.cn/docs/cli/sdk)

## 使用场景与接入方式

适合自动代码检查、测试修复和企业研发工具集成。可安装 CLI 后登录，再通过命令行或 SDK 使用；接入时需选择对应的国内、国际或企业服务认证方式。[安装与认证](https://www.codebuddy.cn/docs/cli/quickstart)

[TypeScript SDK 0.3.313 的发布记录](https://registry.npmjs.org/@tencent-ai/agent-sdk/0.3.313)中，`license` 字段为 `MIT`。核对 CLI 和云服务时分别阅读相应说明和[腾讯服务条款](https://www.codebuddy.cn/document/term)。

### 实验：核对 SDK 包里的 CLI 版本

排查一项自动化任务时，开发者报的是依赖版本，作业日志写的却是另一个版本号。先检查发布包里各有哪份清单，再确认宿主实际启动了哪个程序。

把下面的代码保存为 `inspect_sdk.py`，运行 `python3 inspect_sdk.py`。需要 Python 3.8 或更高版本和网络连接。脚本从 npm 官方仓库下载约 76 MB 的固定版本包到临时文件，按发布记录比对 SHA-512，仅读取两份清单，不安装依赖、不启动 CLI，也不调用模型。退出时关闭并移除临时文件。

```python
import base64
import hashlib
import json
import tarfile
from tempfile import TemporaryFile
from urllib.request import urlopen

base = "https://registry.npmjs.org/@tencent-ai/agent-sdk"
with urlopen(base + "/0.3.313", timeout=30) as response:
    release = json.load(response)

with TemporaryFile() as archive:
    digest = hashlib.sha512()
    with urlopen(base + "/-/agent-sdk-0.3.313.tgz", timeout=90) as response:
        while chunk := response.read(1024 * 1024):
            digest.update(chunk)
            archive.write(chunk)
    actual = "sha512-" + base64.b64encode(digest.digest()).decode("ascii")
    if actual != release["dist"]["integrity"]:
        raise ValueError("发布包校验失败")
    archive.seek(0)
    with tarfile.open(fileobj=archive, mode="r:gz") as package:
        for path in ("package/package.json", "package/cli/package.json"):
            manifest = json.load(package.extractfile(path))
            print(manifest["name"], manifest["version"])
```

已在 Python 3.12 上运行。第一行来自 SDK 顶层清单，第二行来自它携带的 CLI 目录。

```text
@tencent-ai/agent-sdk 0.3.313
@tencent-ai/codebuddy-code 2.191.1
```

这两个数字可以同时成立。同一包的 `lib/types.d.ts` 还声明了 `pathToCodebuddyCode` 参数，允许宿主指定 CLI 路径。定位具体作业时仍需记录入口路径、启动参数中的版本选择和进程实际报告的版本。不要把一台电脑上全局安装的 CLI 版本直接填进作业记录。其他项目的打包形式也会不同，可对照 [Qwen Code 的版本表](qwen-code.md#typescript-sdk-与内置-cli-对照)。

### 流式用量为什么会算出两份成本？

一个看板同时消费进度事件和最终结果。假设一次会话分两轮，各产生 300 和 200 个 Token，结束时返回累计 500 个 Token。如果把三条记录当作三笔新增量，看板会错误显示 1000。

按[无头执行文档](https://www.codebuddy.cn/docs/cli/headless)核对实际使用版本的 `stream-json` 消息。`usage_update` 可用于显示阶段用量，`result.usage` 表达会话累计 Token。下面是本站用于测试看板的简化数据，并非原始报文。

| 时刻 | 测试输入 | 界面应显示 |
| --- | --- | --- |
| 第一轮结束 | 本轮 300 | 300，尚在执行 |
| 第二轮结束 | 本轮 200 | 500，等待最终结果 |
| 收到本次完整会话的结果 | 累计 500 | 500，已经核对 |

若连接中断导致阶段事件丢失，先标记“尚未核完”，用终态记录对账。若任务从已有会话接续，先明确统计的是整段会话还是本次新增。积分与 Token 也要分列保存，避免把一个单位直接折算成另一个。
