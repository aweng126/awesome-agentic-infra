---
name: "Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks"
summary: 将外部文档检索和文本生成联合训练，比较整段回答与逐个 Token 使用检索证据的两种方法。可用来理解答案正确与出处可靠之间的差距。
type: paper
topic: memory-and-context
aliases: ["RAG", "RAG 论文", "检索增强生成"]
keywords: ["知识密集型任务", "开放域问答", "文档检索", "引用核验", "DPR", "BART", "RAG-Sequence", "RAG-Token"]
url: https://arxiv.org/abs/2005.11401
anchor: resource-rag-paper
order: 6
publication: 2020，NeurIPS；2021 年修订
updatedAt: '2026-12-14'
reviewedAt: '2026-12-14'
links:
  - label: 会议论文
    url: https://proceedings.neurips.cc/paper/2020/hash/6b493230205f780e1bc26945df7481e5-Abstract.html
  - label: arXiv
    url: https://arxiv.org/abs/2005.11401
  - label: Transformers 实现
    url: https://huggingface.co/docs/transformers/model_doc/rag
---

## 研究问题

一个系统把问题答对了，能据此断定它找到了正确的文档吗？Lewis 等人研究如何把模型参数里的知识与外部文档结合起来。论文里有个值得单独看的结果，检索片段中找不到标准答案时，生成器仍有可能答对。这给需要逐条核对来源的应用留下了一个独立的验收问题。

## 主要工作

[论文第 2 节](https://arxiv.org/pdf/2005.11401v4#page=3)用 DPR 的双编码器检索文档片段，分别将问题与候选片段拼在一起，交给 BART 生成。训练时作者固定文档编码器和索引，调整问题编码器与生成器。这里的“联合”指两者从目标文本一起学习，文档本身无需在每一步重新编码。

### 同一批文档，两种组合方法

假设有两个片段，一个写人名，一个写年份。两种方法都对输入问题检索一批候选，再结合检索分数计算生成概率。

| 方法 | 在哪里组合不同片段的预测 | 怎样理解人名和年份 |
| --- | --- | --- |
| RAG-Sequence | 在每个片段条件下分别计算整段答案的概率，再加权求和 | 每一项都用同一个片段解释整段答案 |
| RAG-Token | 每生成一个 Token，就在该位置对各片段的预测加权求和 | 两处预测可以受不同片段影响 |

逐个 Token 组合预测无需逐字重新查询索引。两种方法给出的是生成概率。读者看到的“这句话出自某页某段”还需要应用另外提供证据。

### 读懂表 1 里的分数

在开放域问答中，论文按答案与参考答案的精确匹配度（Exact Match）计分。下表摘取[第 3.1 节](https://arxiv.org/pdf/2005.11401v4#page=4)和[表 1](https://arxiv.org/pdf/2005.11401v4#page=6)中的两个测试集，数字为作者报告的百分数。

| 系统 | Natural Questions | WebQuestions |
| --- | ---: | ---: |
| DPR 问答系统 | 41.5% | 41.1% |
| RAG-Token | 44.1% | 45.5% |
| RAG-Sequence | 44.5% | 45.2% |

RAG-Sequence 在第一列比 DPR 高 3.0 个百分点。换到第二列，两种生成方法的顺序发生变化。论文使用特定的文档库、训练设置与问题集，两套系统的阅读和生成方式也不同。仅凭这两个分差无法预测更换生产检索器会带来多少收益。

再看[第 4.1 节结尾](https://arxiv.org/pdf/2005.11401v4#page=6)。只取 Natural Questions 中**检索文档均未包含正确答案**的那些问题，作者报告 RAG 仍答对了 11.8%。这个分母只包含上述子集。它解释了为什么只验最终答案可能漏掉检索问题，也无法单独确定每次作答用了哪段资料。

## 适用场景

需要从外部文档回答问题时，可以先对照[索引重载实验](llamaindex-oss.md#动手做一次索引重载)检查资料能否读回，再用下面的样本验证答案和引用。涉及用户跨会话的更正时，还要确认旧记录是否继续有效，见 [MemGPT 的地址变更案例](memgpt-towards-llms-as-operating-systems.md#用时间线检验一次更正)。

### 实验：答案正确时再查一遍引用

沿用[文档问答案例](../../notes/retrieval-evaluation.md)的虚构条款。东区普通品按下单日适用六月的 E1（7 天）或七月的 E2（14 天），两个片段都没有说明特价品。每题最多一个有效出处。把以下代码存为 `audit_rag.py`，运行 `python3 audit_rag.py`。只用 Python 3 标准库，无需网络与模型。它检查六次预设回答，未训练或复现论文模型。

```python
# 问题所需的依据由人工预先标注，None 表示现有可见材料不足
gold = {"六月东区": (7, "E1"), "七月东区": (14, "E2"), "特价品": None}
# 问题、送入模型的片段编号、回答天数、引用编号
runs = [
    ("六月东区", ["E1"], 7, "E1"),
    ("七月东区", ["E1", "E2"], 14, "E1"),
    ("七月东区", ["E2"], 7, "E2"),
    ("七月东区", ["E1"], 14, "E2"),
    ("特价品", ["E2"], 14, "E2"),
    ("特价品", ["E2"], None, None),
]

for question, context, days, cite in runs:
    expected = gold[question]
    if expected is None:
        verdict = "正确暂缓" if (days, cite) == (None, None) else "依据不足仍作答"
    else:
        value, source = expected
        if source not in context:
            verdict = "上下文缺证据"
        elif days != value:
            verdict = "答案不符"
        elif cite != source:
            verdict = "引用不符"
        else:
            verdict = "通过"
    print(question, verdict)
```

按顺序会看到下面六行。

```text
六月东区 通过
七月东区 引用不符
七月东区 答案不符
七月东区 上下文缺证据
特价品 依据不足仍作答
特价品 正确暂缓
```

把第四条输入中的 `["E1"]` 换成 `["E2"]`，保留答案和引用。结果会从“上下文缺证据”变成“通过”。原回答虽然写出了正确编号，生成时却没看到 E2，审核者无法据此确认依据。

这个检查器按顺序返回首个问题，靠预先标注的编号判定。真实问答可能需要多份依据，也可能有不同的等价出处。应把复合答案拆成可以分别核对的主张，再检查引文内容、版本、可读范围和支持关系。

## 论文与实现

- [NeurIPS 2020 论文页](https://proceedings.neurips.cc/paper/2020/hash/6b493230205f780e1bc26945df7481e5-Abstract.html) · [arXiv v4 正文](https://arxiv.org/pdf/2005.11401v4)，上文表号与页码按此版本。
- [Transformers 的 RAG 文档](https://huggingface.co/docs/transformers/model_doc/rag)提供可查阅的模型接口。复现实验时需另行核对权重、索引、语料版本和解码参数。
