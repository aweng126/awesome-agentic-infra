---
name: Graphiti
summary: 构建和查询随时间变化的上下文图，支持事实有效时间、来源追溯、增量更新和混合检索，为 Agent 组织持续积累的事实、关系与历史交互。
type: project
topic: memory-and-context
aliases: ["Graphiti Core"]
keywords: ["时序知识图谱", "上下文", "实体关系", "混合检索", "Episode", "长期记忆"]
role: context-framework
delivery: library
url: https://github.com/getzep/graphiti
anchor: resource-graphiti
order: 1
links:
  - label: 代码仓库
    url: https://github.com/getzep/graphiti
  - label: 文档
    url: https://help.getzep.com/graphiti/getting-started/welcome
  - label: 快速开始
    url: https://help.getzep.com/graphiti/getting-started/quick-start
maintainer: Zep 团队与社区
form: 开源时序知识图谱框架
license: Apache-2.0
updatedAt: '2026-12-14'
reviewedAt: '2026-12-03'
capabilities:
  - id: temporal-graph
    scope: 通过增量写入 Episode 建立实体和关系，记录事实有效时间与历史变化。
    source: https://github.com/getzep/graphiti
  - id: context-retrieval
    scope: 结合语义、关键词与图关系检索上下文，结果范围和访问约束由应用管理。
    source: https://github.com/getzep/graphiti
---

## 背景与目标

Graphiti 面向事实会随交互不断变化的 Agent 应用：用户偏好、组织关系和业务信息不仅需要被保存，还需要区分它们在什么时间成立。项目将对话与业务数据组织成可查询的上下文图，支持随着新信息到达逐步更新，而无需每次重新构建全部图谱。[项目介绍](https://github.com/getzep/graphiti)

## 核心能力

- **增量建图**：接收文本或 JSON 形式的信息片段，提取实体与关系，并与已有图谱整合。[快速开始](https://help.getzep.com/graphiti/getting-started/quick-start)
- **时间与来源**：为事实保留有效时间及来源片段，区分当前事实与已被后续信息替代的历史关系。[概念概览](https://help.getzep.com/graphiti/getting-started/overview)
- **混合检索**：组合向量相似度、关键词与图结构，提供节点、关系的检索策略以及结果重排。[检索说明](https://help.getzep.com/graphiti/working-with-data/searching)

## 核心概念与工作方式

Episode 是原始信息的入口，可以是一段对话、一条事件或结构化记录。Entity 表示人物、产品等对象，关系边记录对象之间的事实；图中的事实可以关联回产生它的 Episode。开发者也可以定义领域实体和关系类型，约束图中使用的概念。[概念概览](https://help.getzep.com/graphiti/getting-started/overview)

写入阶段借助模型处理新信息，检索阶段返回与问题相关的关系或节点，再由应用将它们组织到 Agent 上下文中。Graphiti 是可自行集成的框架；Zep 提供托管的数据接入、上下文检索与治理能力，使用 Graphiti 构建时序图谱，两者的部署和运维边界不同。[框架与 Zep 的区别](https://help.getzep.com/graphiti/getting-started/overview#graphiti-and-zep)

## 使用场景与接入方式

需要持续积累客户交互、查询实体关系或回看事实变化的应用，可以用 Graphiti 组织记忆。接入时安装 `graphiti-core`，准备受支持的图数据库与模型服务，初始化索引后写入 Episode，再通过搜索接口读取相关事实。官方入门展示了写入、检索与按图距离重排的完整过程。[快速开始](https://help.getzep.com/graphiti/getting-started/quick-start)

### 同一位客户，两份都正确的记录

服务团队 4 月 1 日起由北区负责客户 A，5 月 10 日转为东区。变更邮件到 5 月 12 日才进入系统。读者问“5 月 11 日谁负责”，还需分清是在回溯当日实际归属，还是在解释当天的助手为何回答北区。

| 原始材料 | 事实的生效日 | 系统收到的日期 |
| --- | --- | --- |
| E1，北区承担服务 | 4 月 1 日 | 4 月 1 日 |
| E2，转交东区 | 5 月 10 日 | 5 月 12 日 |
| E3，补录 4 月的北区月报 | 4 月 30 日 | 5 月 14 日 |

在这个例子里，同一时刻约定只有一个主责区域。若按照材料最后到达的顺序覆盖字段，补录的月报会让归属倒退。若业务允许两个区域共同负责，还需区分“新增协作方”和“主责方变更”。

### 顺着来源验证关系

[Graphiti 项目文档](https://github.com/getzep/graphiti)介绍了事实有效窗口和来源 Episode。[快速开始](https://help.getzep.com/graphiti/getting-started/quick-start)给出 `add_episode`、`reference_time` 和检索的例子。试验时要区分材料描述的时刻、事件发生时间与实际写入时间，不能为三份材料都填入导入当天的日期。

1. 只写入 E1，在没有第二份材料时保留一次查询结果，作为历史回答的证据。
2. 补入 E2，核对是否识别为同一个客户。检查关联的两条主责关系、有效时间和来源。如果问 4 月 30 日，应能用 E1 解释北区。回溯 5 月 11 日的实际归属应能用 E2 解释东区。
3. 最后补入 E3，分别询问当前主责团队和 4 月主责团队。若两个答案都变成北区，先查实体合并、日期抽取和旧关系的有效范围。

这些是验收期望。图谱抽取和时间理解取决于模型、数据与配置。若要解释 5 月 11 日实际发出的一条错误通知，还需要当时可见的输入和运行记录。后来补齐的图谱无法单独证明当时的模型看到了什么。

只需要查一版书面条款时，先用 [LlamaIndex 的索引重载](llamaindex-oss.md)验证原文和版本。需要复用用户通知偏好时，可沿 [Mem0 的两用户实验](mem0.md)验证范围。
