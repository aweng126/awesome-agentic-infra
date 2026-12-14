---
name: LlamaIndex OSS
summary: 提供数据连接器、索引与检索接口，将外部文档和数据组织为 Agent 可查询的上下文，支持检索器组合及索引存储与重载。
type: project
topic: memory-and-context
aliases: ["LlamaIndex", "LlamaIndex OSS"]
keywords: ["RAG", "数据接入", "检索", "索引", "上下文", "Workflow"]
role: context-framework
delivery: library
url: https://github.com/run-llama/llama_index
anchor: resource-llamaindex-oss
order: 3
links:
  - label: 代码仓库
    url: https://github.com/run-llama/llama_index
  - label: 官网
    url: https://www.llamaindex.ai/
  - label: OSS 文档
    url: https://developers.llamaindex.ai/python/framework/
  - label: 核心概念
    url: https://developers.llamaindex.ai/python/framework/getting_started/concepts/
maintainer: LlamaIndex 团队与社区
form: 开源数据接入与 Agent 开发框架
license: MIT
status:
  label: OSS 框架仍可用；团队重心转向文档处理产品
  source: https://github.com/run-llama/llama_index
  checked: '2026-12-03'
updatedAt: '2026-12-14'
reviewedAt: '2026-12-03'
capabilities:
  - id: knowledge-indexing
    scope: 将外部数据组织成可检索的索引，数据接入和模型集成由应用配置。
    source: https://developers.llamaindex.ai/python/framework/getting_started/concepts/
  - id: context-retrieval
    scope: 查询时从索引获取与问题相关的数据片段，作为模型输入的一部分。
    source: https://developers.llamaindex.ai/python/framework/getting_started/concepts/
  - id: index-persistence
    scope: 保存和重载索引，可使用本地文件或受支持的外部存储；不等同于任务状态恢复。
    source: https://developers.llamaindex.ai/python/framework/module_guides/storing/save_load/
---

## 背景与目标

LlamaIndex OSS 起步于让模型使用外部数据的问题：企业文档、数据库和私有资料需要先被读取、组织和检索，才能进入模型上下文。它提供从数据接入到查询接口的一组开发组件，帮助构建基于自有数据的问答与 Agent 应用。[项目背景](https://github.com/run-llama/llama_index#-overview)

## 核心能力

- **数据接入与组织**：通过连接器加载文档和数据源，使用索引组织后续检索需要的信息。[OSS 文档](https://developers.llamaindex.ai/python/framework/)
- **查询与上下文构建**：提供检索器、查询引擎和结果处理组件，可组合成面向应用的数据查询接口。[OSS 文档](https://developers.llamaindex.ai/python/framework/)
- **应用编排**：通过 Agent 的工具调用循环，以及 Workflow 中的步骤组织模型与业务逻辑。[核心概念](https://developers.llamaindex.ai/python/framework/getting_started/concepts/)
- **持久化接入**：保存并重新加载索引相关数据，也可以选择外部存储后端。[存储与加载](https://developers.llamaindex.ai/python/framework/module_guides/storing/save_load/)

## 核心概念与工作方式

典型的数据路径是先加载资料，构建索引，再以问题检索相关内容，最后将结果交给模型生成回答。检索接口还可以作为 Agent 的工具，与其他业务操作组合。框架采用核心包与集成包分离的方式，模型、嵌入与向量存储等组件可以按项目需要选择。[框架结构](https://github.com/run-llama/llama_index)

OSS 框架与 LlamaParse 产品有不同边界。官方已说明团队主要精力转向文档解析、提取及相关评测，OSS 工具包仍然提供使用；LlamaParse 可以与框架组合，也可以独立接入。[项目现状与产品关系](https://github.com/run-llama/llama_index)

## 使用场景与接入方式

已有私有知识库、文档检索或数据问答需求的应用，可以从 OSS 框架的数据链路开始。Python 用户可安装包含常用集成的 `llama-index`，也可安装 `llama-index-core` 后逐项添加模型和存储集成。数据保存位置、模型调用及外部系统凭据由应用配置；索引可以持久化后重新加载。[安装入口](https://developers.llamaindex.ai/python/framework/) · [持久化说明](https://developers.llamaindex.ai/python/framework/module_guides/storing/save_load/)

### 动手做一次索引重载

有两张业务说明卡，一张写退货期限，一张写配送时间。先查到退货卡，把索引存到磁盘，再从文件建立新的检索器。若只看最后生成的一句“七天”，很难判断模型有没有读到正确资料。这里直接核对来源标识和原文。

以下例子在 Python 3.12.13 和 `llama-index-core` 0.14.26 下验证。将代码保存为 `reload.py`，在独立虚拟环境里执行。安装依赖需要联网，检索使用两个关键词组成的本地向量，无需模型账户。示例只处理下面两条能命中关键词的材料。

```python
from tempfile import TemporaryDirectory
from llama_index.core import (
    Document, StorageContext, VectorStoreIndex, load_index_from_storage,
)
from llama_index.core.embeddings import BaseEmbedding

class Tags(BaseEmbedding):
    def _get_text_embedding(self, text):
        return [float(k in text) for k in ("退货", "配送")]

    def _get_query_embedding(self, query):
        return self._get_text_embedding(query)

    async def _aget_query_embedding(self, query):
        return self._get_query_embedding(query)

def first(index):
    hit = index.as_retriever(similarity_top_k=1).retrieve("退货期限")[0]
    return hit.node.ref_doc_id, hit.node.get_content()

docs = [Document(id_="R1", text="退货期为七天"),
        Document(id_="D1", text="配送需要两天")]
with TemporaryDirectory() as folder:
    index = VectorStoreIndex.from_documents(docs, embed_model=Tags())
    before = first(index)
    index.storage_context.persist(persist_dir=folder)
    del index
    storage = StorageContext.from_defaults(persist_dir=folder)
    loaded = load_index_from_storage(storage, embed_model=Tags())
    assert before == first(loaded) == ("R1", "退货期为七天")
    print(first(loaded))
```

```bash
python -m pip install llama-index-core==0.14.26
python reload.py
```

应得到 `('R1', '退货期为七天')`，脚本结束自动清理临时目录。这里的向量只标记文本中是否有“退货”和“配送”。它能隔离存取环节，不能用来评估语义检索质量。换成“多久能寄到”时，这个简单表示会丢掉有效信息。

### 换成真实文档后，分别检查三件事

| 现象 | 先检查 | 保留的证据 |
| --- | --- | --- |
| 重载后全都找不到 | 存储目录、索引 ID、后端配置 | 构建批次和文档清单 |
| 能召回，但排在前面的是旧条款 | 数据版本、生效日期、更新流程 | 命中的片段和来源版本 |
| 检索结果正确，回答仍然出错 | 片段是否进入最终上下文，提示词如何表述 | 检索结果与答案逐条对照 |

如果取回了正确版本，读者点开的却是旧条款，沿[七月订单的引用路径](../../notes/retrieval-evaluation.md#从错误引用往回查)核对模型输入与页面链接。上面的重载实验只验证了索引能找回文档。

按 [VectorStoreIndex 指南](https://developers.llamaindex.ai/python/framework/module_guides/indexing/vector_store_index/)和[保存与加载文档](https://developers.llamaindex.ai/python/framework/module_guides/storing/save_load/)核对实际存储后端。若问题转为“上个月客户归属哪个团队”，还要表示关系随时间变化的过程，可对照 [Graphiti](graphiti.md)。
