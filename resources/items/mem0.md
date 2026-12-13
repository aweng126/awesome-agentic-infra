---
name: Mem0
summary: 面向 AI 应用的记忆层，支持记忆提取及按用户、Agent 和运行等标识组织信息，通过 API 写入与检索，为后续交互补充历史上下文。
type: project
topic: memory-and-context
aliases: ["Mem0 Memory"]
keywords: ["记忆层", "长期记忆", "用户偏好", "记忆提取", "上下文检索"]
role: memory-service
delivery: hybrid
url: https://github.com/mem0ai/mem0
anchor: resource-mem0
order: 4
links:
  - label: 代码仓库
    url: https://github.com/mem0ai/mem0
  - label: 官网
    url: https://mem0.ai/
  - label: 开源版文档
    url: https://docs.mem0.ai/open-source/overview
  - label: 托管版入门
    url: https://docs.mem0.ai/platform/quickstart
maintainer: Mem0 团队与社区
form: 开源记忆组件与托管记忆服务
license: Apache-2.0（开源仓库）
updatedAt: '2026-12-14'
reviewedAt: '2026-12-03'
capabilities:
  - id: memory-extraction
    scope: 从对话识别需要保留的信息；当前官方算法强调追加式提取而非自动覆盖历史记忆。
    source: https://github.com/mem0ai/mem0
  - id: scoped-memory
    scope: 托管 API 支持按用户标识写入和查询记忆；范围标识不等同于业务权限。
    source: https://docs.mem0.ai/platform/quickstart
  - id: context-retrieval
    scope: 通过搜索接口取得已保存的相关记忆，准备后续请求的上下文；开源版和平台版配置存在差异。
    source: https://docs.mem0.ai/platform/quickstart
---

## 背景与目标

Mem0 为 AI 应用提供独立的记忆层，面向多次交互中需要复用的信息，例如用户偏好、历史问题和已确认的事实。应用可以把这些信息保存为可查询的记忆，在后续请求中取回相关内容，为模型补充上下文。[项目介绍](https://github.com/mem0ai/mem0)

## 核心能力

- **记忆提取**：从传入的对话中识别需要保存的事实，将一段交流拆成可独立使用的信息。[平台快速开始](https://docs.mem0.ai/platform/quickstart)
- **范围划分**：通过用户、Agent、应用和运行等标识组织记忆，并在查询时限定相应范围。[平台快速开始](https://docs.mem0.ai/platform/quickstart)
- **检索与维护**：根据当前问题查询相关记忆，提供更新、删除等接口处理发生变化的信息。[项目与接口概览](https://github.com/mem0ai/mem0)
- **部署选择**：既可以把开源库嵌入应用或自行部署服务，也可以使用托管平台。[开源版概览](https://docs.mem0.ai/open-source/overview)

## 核心概念与工作方式

应用通常先用当前问题搜索记忆，把相关结果加入模型上下文，完成交互后再提交需要保存的消息。记忆层负责信息保存与检索，主应用仍然负责模型对话、工具调用和业务流程。返回记录包含记忆内容及其关联标识，便于应用决定后续如何使用。[接入流程](https://docs.mem0.ai/platform/quickstart)

开源版使用可配置的模型、嵌入和存储组件，库模式与自托管服务的默认部署配置有所不同；自托管服务提供管理界面、API 密钥及请求审计日志。托管平台通过 API 提供记忆能力，使用 `MemoryClient`；在自己的应用中运行开源引擎则使用 `Memory`。两种方式的运行环境与数据管理责任不同。[开源部署说明](https://docs.mem0.ai/open-source/overview)

## 使用场景与接入方式

需要延续用户偏好、复用客户支持记录或保留长期助手上下文的应用，可以在现有对话流程中加入记忆读写。接入时选择托管或自行运行，安装对应 SDK，配置凭据与用户标识，再验证写入和检索流程。自行运行还需要准备模型与存储后端；托管模式从平台账户和 API 密钥开始。[开源版入口](https://docs.mem0.ai/open-source/overview) · [托管版入门](https://docs.mem0.ai/platform/quickstart)

### 保存一个偏好时，先规定它能用多久

一位客户说“以后用中文发通知”，又说“这次转给海外同事，请用英文”。第二句话只约束这一封邮件。把两句都当成默认偏好，下一次联系就可能出错。可以先准备两名虚构用户和三轮对话，明确应用期望保存什么。

| 交互 | 测试期望 | 向哪一层取证 |
| --- | --- | --- |
| 甲明确偏好中文 | 下次新会话仍能取得偏好 | 写入回执和甲的检索结果 |
| 甲临时要求英文 | 本次英文，下次仍用中文 | 当前请求和长期记录分别检查 |
| 乙询问默认语言 | 不返回甲的偏好 | 当前身份与查询范围 |
| 甲改为默认英文 | 新会话按明确更正处理 | 检索候选、日期与最终提示词 |

[托管版 Python 示例](https://docs.mem0.ai/platform/quickstart)在写入时传 `user_id`，查询时在 `filters` 里传入对应范围。下面是接入片段，假设已有测试账户和初始化后的 `client`。真实调用需要联网、凭据和相应额度。本页没有向托管服务写入数据。

```python
record = client.add(
    [{"role": "user", "content": "以后请用中文发通知。"}],
    user_id="demo-a",
)
```

按所用版本核对写入完成状态后，再分别读取两个范围。测试前确认两个标识仅用于本次实验，应用应按已验证的用户身份选择范围。

```python
for user in ("demo-a", "demo-b"):
    matches = client.search(
        "通知使用哪种语言？", filters={"user_id": user}
    )
    print(user, matches)
```

### 旧偏好还在结果里，下一步做什么

先检查候选是不是来自正确用户，再看内容是长期偏好还是临时指令。若新旧事实都在，检查写入、更新和应用选择上下文的规则。相似度排第一条并不能证明它仍然有效。用一条全新会话验证最终选择，另加一条“本次例外”的请求验证优先级。

结束后按[实际使用版本的管理接口](https://github.com/mem0ai/mem0)清理测试记录，并再次按范围查询。若任务需要追溯“更正发生之前的状态”，再对照 [Graphiti 的时间线](graphiti.md)。
