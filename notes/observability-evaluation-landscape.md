# Observability & Evaluation 全景：执行追踪、任务评估与持续改进

Agent 任务往往不是一次模型请求，而是包括多轮推理、记忆读取、工具调用、状态更新和最终交付的执行过程。可观测性帮助了解运行中发生了什么，评估帮助判断结果是否符合要求。本篇整理遥测、观测平台、业务评估和研究基准的关系，提供可用于方案选型的阅读路径。

## 三类问题需要分别回答

| 层次 | 要回答的问题 | 主要数据 |
| --- | --- | --- |
| 可观测性（Observability） | 任务在哪里耗时、失败，经历了哪些步骤？ | Trace、Span、异常、耗时、模型用量 |
| 质量评估（Evaluation） | 输出、业务操作与最终状态是否符合预期？ | 测试样例、参考答案、业务状态、评分、人工反馈 |
| 公开基准（Benchmark） | 在特定任务分布及实验条件下，Agent 表现如何？ | 环境、任务定义、评分规则、实验结果 |

一个任务可能所有调用均正常返回，但并未完成用户要求；反过来，某些可恢复的步骤失败也不一定意味着任务最终失败。因此不能用 HTTP 成功率、模型调用成功率或 Trace 数量替代任务成功率。

试着判断同一笔退货在四次试验里成功三次能否上线。文末的交互演练可以切换每次的结果，也可以用 [τ-bench 导读里的 Python 代码](../resources/items/tau-bench.md#用四次试验算一遍)核对所有组合。

## 从执行记录到改进闭环

```mermaid
flowchart TB
    accTitle: Agent 观测与评估的反馈闭环
    accDescr: 应用执行产生遥测，经过采集与传输进入观测系统；经过授权筛选的样例进入数据集，与实验配置和评价规则一起形成评估结果，反馈给应用版本迭代。
    App[Agent 执行与业务结果]
    Telemetry[插桩与遥测]
    Backend[观测平台]
    Dataset[经过筛选的测试集]
    Config[实验版本与评价规则]
    Eval[评估结果与人工复核]
    App --> Telemetry --> Backend
    Backend --> Dataset
    Dataset --> Eval
    Config --> Eval
    App --> Eval
    Eval --> Config
    Eval --> App
```

### 追踪数据如何组织

- **Span / Observation**：表示一步操作，例如模型请求、检索或工具调用，记录起止时间、状态及相关属性。
- **Trace**：将相关操作组织为一次分布式执行过程。应用可在业务任务层关联多个 Trace，尤其是涉及异步等待或跨服务继续执行的任务。
- **Session / Task ID**：应用定义的会话或任务标识，用于关联多轮请求、实际任务状态、执行版本和产物；通常不能只依靠一次 Trace 推断完整业务生命周期。

对于模型与工具调用的通用表达，可阅读 [OpenTelemetry GenAI 语义约定](../resources/items/opentelemetry-genai-semantic-conventions.md)。约定中的字段及稳定性随规范发展，应核对 SDK、Collector 和后端采用的版本；它并不规定一套完整的 Agent 业务状态或记忆系统。

排查异步任务时，先用任务标识查执行结果，再看追踪是否完整。[Qwen Code 0.29.9](https://github.com/QwenLM/qwen-code/releases/tag/v0.29.9) 的 Managed Agent 在唤醒时即使查不到原追踪记录，也会继续恢复会话。比较升级前后的错误率时，还要核对哪些回合被计为错误。例如 [Claude Code 2.1.346](https://github.com/anthropics/claude-code/releases/tag/v2.1.346) 开始把失败回合的 Span 状态标为错误，按该字段统计的告警数量可能随版本变化。

一个步骤可能发出几次模型请求？[Kimi Code CLI 2.10.0](https://github.com/MoonshotAI/kimi-code/releases/tag/%40moonshot-ai%2Fkimi-code%402.10.0) 的[日志回归用例](https://github.com/MoonshotAI/kimi-code/blob/1597e9c3553f7e1cebbf534717275237f39da741/packages/agent-core-v2/test/agent/loop/journal.test.ts#L182-L246)模拟第一次请求遇到 HTTP 429，重试后成功。`wire.jsonl` 只记一对 `step.begin` 和 `step.end`，旧日志里则可能多出一个[没有输出的失败步骤](https://github.com/MoonshotAI/kimi-code/blob/1597e9c3553f7e1cebbf534717275237f39da741/packages/agent-core-v2/test/agent/loop/journal.test.ts#L332-L349)。这次执行的两次模型请求中有一次被限流，唯一的逻辑步骤却成功了。升级前后要比较限流率，分母应取实际请求数。判断任务是否通过，还要[核对回合结果和测试报告](../resources/items/kimi-code.md#重连后显示空闲测试通过了吗)。

可以先做 [OpenLLMetry 内存实验](../resources/items/openllmetry.md#实验在内存里查清两条-span-的关系)。它不需要后端，能先确认两个业务步骤在本地生成的 Span 是否同属一条 Trace。

### 同一个 PR 为什么会有两份结论

开发者推送提交 A，助手接到事件 E1 并开始测试。尚未结束，开发者又推送了 B，产生事件 E2。若页面只把“最后结束的测试”挂在 PR 号下，一次很慢的旧测试可能为新代码显示绿色。

[Qwen Code 0.34.0](https://github.com/QwenLM/qwen-code/releases/tag/v0.34.0) 提供按事件编号追查决定、关联会话和执行结果的入口。用[两次推送](../resources/items/qwen-code.md#同一条-pr-上的决定依据哪次提交)倒置完成顺序。先让 B 失败，再让 A 成功，最后重启客户端。PR 页面应能解释两条历史结果，当前提交的判断仍应依据 B。

按事件保留当时的输入版本，按执行尝试记录每次结果。若要汇报“有多少次修改最终通过”，先按提交归组。否则一个反复重试的旧提交，可能把当日的通过率变成对重试次数的统计。

## 观测与评估方案对比

| 方案 | 主要职责 | 交付方式与注意事项 |
| --- | --- | --- |
| [OpenTelemetry GenAI Semantic Conventions](../resources/items/opentelemetry-genai-semantic-conventions.md) | 规范模型、Agent 和工具相关的遥测表达 | 语义规范，不是 SDK 或 Trace 存储服务；[官方规范](https://github.com/open-telemetry/semantic-conventions-genai) |
| [OpenLLMetry](../resources/items/openllmetry.md) | 应用插桩、工作流标记与 OpenTelemetry 数据导出 | Apache-2.0 SDK / 插桩组件；需配合接收端，覆盖范围取决于框架集成；[官方仓库](https://github.com/traceloop/openllmetry) |
| [Langfuse](../resources/items/langfuse.md) | 执行追踪、数据集、评估与提示词管理 | 自托管与云服务；核心 MIT，EE 功能采用独立许可；[观测文档](https://langfuse.com/docs/observability/overview) |
| [Phoenix](../resources/items/phoenix.md) | OpenTelemetry 追踪、数据集、实验及评估 | 主仓库 Elastic License 2.0，源码可用自托管平台；与托管产品 Arize AX 分开评估；[数据集和实验](https://arize.com/docs/phoenix/datasets-and-experiments/overview-datasets) |

这些不是四个相互排斥的后端。语义约定负责字段，插桩组件产生记录，OTLP 等协议及可选 Collector 负责传输或处理，观测平台负责查询、展示和评估。系统也可在已有观测体系上只增加所需的 Agent 遥测；不同平台接收同一标准协议，并不保证字段、展示和实验功能完全一致。

在 Langfuse 中，可按 Observation、Trace 与 Session 理解运行记录；其 v4 数据模型主要以 Observation 为记录单位。[Langfuse 数据模型](https://langfuse.com/docs/observability/data-model) 在 Phoenix 中，可将带有输入及可选参考输出的样例组织成 Dataset，用 Experiment 记录应用配置对样例的运行表现。[Phoenix 数据集](https://arize.com/docs/phoenix/datasets-and-experiments/overview-datasets)

## 任务评估：不仅看最终文本

以内部文档整理助手为例，测试样例可要求读取一份虚构的项目会议记录，输出带来源的摘要和行动项，并在测试工作区创建一份结果文档。评估应独立核对引用来源、内容完整性、实际产物和授权范围，而不是仅依据 Agent 宣称“已完成”。

| 指标 | 建议定义 | 注意事项 |
| --- | --- | --- |
| 任务成功率 | 满足明确验收条件的任务数 / 参与评估的任务数 | 对中断、超时、未完成设定统一的记录规则 |
| 结果准确性 | 事实、引用、结构或实际业务状态与参考条件一致 | 对开放式任务定义评分标准并抽样人工复核 |
| 错误成功声明 | 宣称完成但未满足验收条件的任务数量及比例 | 明确分母是全部任务还是声称成功的任务 |
| 重复执行一致性 | 同一任务重复运行时符合验收条件的表现 | 固定任务定义、测试环境与版本，记录试验次数 |
| 耗时与资源 | 端到端耗时、步骤数量、Token 用量与费用 | 同时报告成功、失败与超时，避免只统计成功样例 |

对于有明确业务状态的任务，优先使用可验证的状态或产物作为评价依据。语言模型评估器适合辅助判断摘要质量等开放式结果，但仍需对评分偏差、漏判和误判进行人工校验。测试集应既包含正常流程，也包含空结果、缺少信息、工具暂不可用等合法业务边界。

比较模型时，可以在同类任务中再区分用户给出了多少线索。比如「修复指定函数的边界条件」和「解决间歇性超时」都属于修复缺陷，后者还需要定位问题。[LangChain 的 Robin 案例](https://www.langchain.com/blog/second-frontier-of-intelligence)按请求的开放程度分组，结合工具调用记录评估完成情况，并检查用户要花多少精力纠正助手。若任务涉及代码改动，除了统计合并率，还应单独检查补丁质量。

领域知识不一定掌握在 Agent 的工程团队手里。LangChain 的 [Citizen Evaluator 实践](https://www.langchain.com/blog/citizen-evaluator-developer) 介绍金融助手团队如何由合规和法律专家定义业务边界并标注测试样例，由工程师把这些定义转化为数据集与评价流程。评价结果仍需要定期校准，业务专家的反馈、自动评分和独立的结果核验各有职责。

企业还需要观察 Agent 的实际采用情况。AWS 分享的 Quick 与 Kiro 使用量分析将活动日志、时长、反馈及组织信息汇总，用于统计使用规模和内部分摊成本。计算月活跃用户时，应按统计周期去重，而非把按日、客户端生成的记录数量直接当作人数。采用率和使用时长需要结合任务验收指标解读；涉及个人活动的报表应限定用途和查看范围。[AWS 使用量观测案例](https://aws.amazon.com/blogs/machine-learning/monitor-aws-quick-and-kiro-usage-and-adoption-across-your-organization/)

## 如何阅读研究基准

| 基准 | 研究重点 | 对应用评估的启发 |
| --- | --- | --- |
| [AgentBench](../resources/items/agentbench.md) | ICLR 2024 工作，在八类交互环境中研究模型作为 Agent 执行任务的能力 | 评价任务中的交互与执行能力，而非只评价单轮答案；[原论文](https://arxiv.org/abs/2308.03688) |
| [τ-bench](../resources/items/tau-bench.md) | ICLR 2025 工作，研究工具、Agent 与用户在领域规则约束下的交互 | 使用最终数据库状态与目标状态对照，并以 pass^k 衡量重复试验均成功的可靠性；[原论文](https://arxiv.org/abs/2406.12045) |

基准分数依赖任务、工具、环境、模型和评估设置。它们提供研究方法，不是对任意业务或部署平台性能的保证，也不能替代本团队的验收数据集与业务测试。

## 把一次线上错误变成可重复实验

一份订单周报少算两张退款单。第一步是核对原始业务记录和统计区间。若错误在脱敏后仍可复现，构造一个最小测试集。下面是一份样例设计，金额单位为分，样例编号与数据均为虚构。

| 样例 | 输入特点 | 独立预期 |
| --- | --- | --- |
| W1 | 第一页两笔 300，第二页一笔 200 | 三个不同编号，合计 800 |
| W2 | 两页有一个重复编号，金额均为 300 | 同一编号只计一次 |
| W3 | 零时恰好落在下一周的第一笔 | 按左闭右开的区间排除 |
| W4 | 第二页返回错误 | 整份结果标记不完整，不能以 0 补齐 |

沿 Trace 查找首次出现偏差的环节。若 W1 的第二页根本没被请求，定位翻页逻辑。若两页都读到了但结果里只有一笔 300，检查去重是否误用了金额。若正式环境才出错，可对照工具版本、身份范围和数据规模。[OpenTelemetry 追踪概念](https://opentelemetry.io/docs/concepts/signals/traces/)说明了如何表达操作与上下文。

### 两个版本都通过了 90%，要不要发布

假设 100 条固定样例中，新旧两版都通过 90 条。把结果按样例标识配对后发现，有 84 条都通过，6 条由错变对，6 条由对变错，还有 4 条一直失败。总通过率没有变化，可是回归和修复各有 6 条。

按业务影响分组比较。如果修复的是摘要风格，回归的是重复提交，即使总分上升也要单独处理。遇到模型判分的样例，保留判分规则、模型版本和少量人工复核结论。对于金额、文件内容、订单状态等可直接核对的字段，优先使用独立计算或查询结果。

再看一个可以运行的反例。从 [8,000 分的订单追踪](../resources/items/langfuse.md#从一句错误金额找到要改的步骤)找到单位丢失的位置，再执行[金额评估函数](../resources/items/phoenix.md#先做一个可以独立检验的评估器)，观察修复单位后把空值错写成零会如何影响得分。

金额已经修正，周报仍可能缺一份调查。沿[查询和两项调查的交接记录](tools-protocols.md#把一次查询和两份报告对上)，把“净额正确”和“材料齐全且已复核”分别记分。重试次数可以从客户端记录核对，最终采用了哪一版报告则要查业务记录。

### 两次都是满分，究竟改对了什么

[Expedia 团队的实践](https://www.langchain.com/blog/evaluation-of-agentic-products-powered-by-langsmith-at-expedia-group)让同一个评估函数在开发机、提交检查和线上抽样中运行。各产品可以有不同的判定标准，评分函数遵守相同的输入输出约定。把这个方法用在上面的 W1 至 W4，试着把程序变化和评分变化分开。

假设 W1 至 W3 两版都答对了。W4 的第二页请求失败，旧程序 A 报告“退款为 0”，新程序 B 明确标记“数据不完整”。旧评分规则 G1 恰好也把缺失页当作零。修订后的 G2 要求标明不完整。下面用同一批模拟输出交叉评分，每格给出通过数和样例总数。

| 冻结的程序输出 | G1 把缺失记为零 | G2 必须指出缺页 |
| --- | --- | --- |
| A 报告 0 | 4 / 4 | 3 / 4，错在 W4 |
| B 报告不完整 | 3 / 4，错在 W4 | 4 / 4 |

如果只看 A 搭配 G1 和 B 搭配 G2，两次都是满分。**沿同一行读**，A 的输出没有变，改判来自规则。**沿 G2 这一列读**，B 才修复了缺页时误报零的问题。G2 的依据是 W4 事先约定的业务预期。

复核时保留样例编号、输入版本、程序版本、原始输出、评分规则版本和改判原因。先对已保存的输出重新评分，不必重新调用模型。若必须重跑程序，请记录模型、工具和数据变化，避免把新输出混进原对照。

### 没有答案，为什么简洁性更高

[LangChain 对文档助手的复盘](https://www.langchain.com/blog/machine-learning-eval-scores)中，团队用已评分的执行记录训练模型，预测各项评分器会怎样打分，再回看最能解释分数的特征。他们发现，几乎所有因错误而没有答案的记录，都通过了简洁性检查。模型学到的是评分器的偏好，仍需人工核对用户拿到了什么。

用十份应交付的周报做个手算。假设简洁性只检查“摘要不超过 100 字”，系统错误也被保存为空字符串。下表是本站构造的两组结果。

| 版本 | 已交付且简短 | 已交付但超长 | 报错无正文 | 仅看长度的通过率 | 拿到简短报告的比例 |
| --- | --- | --- | --- | --- | --- |
| A | 6 | 2 | 2 | 8/10 | 6/10 |
| B | 5 | 1 | 4 | 9/10 | 5/10 |

B 多通过了一项长度检查，读者却少拿到一份简短报告。把空结果单列为交付失败，再看已交付报告中有多大比例足够简短，A 是 6/8，B 是 5/6。保留两种分母，才能同时看见文风和可用性的变化。金额是否正确还要用原表单独核对。

要复核真实系统，先冻结一组输出，加入空正文、只有错误提示、简短但漏页三种样本。按完整对话划分训练和验证数据，防止同一段对话同时出现在两边。若评分和链接数量相关，再让评审者盲看内容相同、链接呈现不同的两个版本，区分对用户有用的证据和仅能推高分数的格式。

### 把成本放回同一批任务

[LangChain 对内部助手 Robin 的评估](https://www.langchain.com/blog/second-frontier-of-intelligence)展示了利用线上工作负载比较模型成本与质量的做法。迁移到周报案例时，分开看短问题、长报告和多页查询。汇报每组的样本量、成功交付数、总调用费用、P95 用时和新增的严重错误。保留此前没有通过的样例，下一次版本升级继续回放。

用 [Langfuse](../resources/items/langfuse.md) 或 [Phoenix](../resources/items/phoenix.md) 管理测试数据时，给每次实验附上稳定的数据集版本、执行配置和结果链接。若采用抽样追踪，先检查失败任务是否更容易被保留。只从故障样本估计全量失败率会产生偏差。

### 没有合并代码的排查，成本算给谁

[LangChain 的编码助手成本分析](https://www.langchain.com/blog/engineering-leaders-roi)把完成一项任务和合并一次代码变更分开看。下面是为说明统计口径构造的一组数据。所有任务都已结束，费用计入失败和重试，一个修复任务最多对应一次合并。

| 任务目标 | 发起 | 通过验收 | 含重试的总费用 | 每次合格交付 |
| --- | ---: | ---: | ---: | ---: |
| 修复缺陷，以合并为准 | 4 次 | 2 次合并 | 72 个单位 | 36 个单位 |
| 调查告警，以复现记录为准 | 6 次 | 5 份可复现记录 | 28 个单位 | 5.6 个单位 |

将总费用 100 除以 2，得到的是团队全部支出相对于合并数的比值。要估计同类修复的交付成本，用 72 除以 2。那 5 份被验收的调查有独立产物，不能仅因没有提交代码就判作失败。

实际记录先按任务编号汇总模型与工具费用，再关联调查记录、提交和合并结果。两项调查共同指向同一次合并时，先核对费用归属，避免重复计入。若统计日还有待评审的改动，把它们单列，过了约定的验收窗口再结算。

## 持续改进的落地顺序

1. **明确业务验收**：先定义什么算完成，并保留独立的结果核验方法和人工复核入口。
2. **建立追踪**：记录任务标识、版本、模型和工具步骤、最终状态。确认异步及跨服务任务能被完整关联。
3. **建立测试集**：在获授权或使用合成数据的条件下，把有代表性的真实问题类型整理成固定、可版本化的样例。
4. **开展对照实验**：记录 Agent 代码、模型、提示词、工具和环境版本，以同一数据集与评分规则比较配置。
5. **发布及回顾**：核对质量、运行稳定性和成本变化；对异常进行分类，补充测试样例，并保留结果与应用版本的关联。

AWS AgentCore 的 Continuous Insights 用稳定的问题标识关联不同时段的已评估会话，可追踪某类失败在发布前后的变化。使用受影响会话数判断修复效果时，应同时记录各版本的评估样本量与筛选条件，再抽查代表性会话，确认归类前后含义一致。[AWS 持续故障分析案例](https://aws.amazon.com/blogs/machine-learning/track-agent-failures-with-continuous-insights-in-amazon-bedrock-agentcore/)

LangChain 评估文档助手时，留出 128 道源自生产记录的问题用于测试，其中 78 道特意选自基础模型答得吃力的任务。这种取样有助于检验难题上的进步。若要估计用户在日常流量中会等多久，还需在线上测量。团队将流量均分给三个模型，比较答案是否有文档依据，并单独统计耗时超过 30 秒的请求占比。[LangChain 文档助手评估记录](https://www.langchain.com/blog/fine-tuning-an-open-model-on-our-docs-agents-traces)

生产数据不是默认可收集的测试素材。输入输出、工具参数和检索内容可能包含个人信息、内部资料或凭据；应按授权、用途和必要性决定是否记录，优先使用有限字段和脱敏样例，设定访问权限、保留期限和删除方式。自托管同样需要独立的数据治理。

## 继续阅读

- [可观测性与评估资源](../resources/observability-and-evaluation.md)：追踪与评估平台、语义约定和论文目录。
- [Agent Runtime 全景](agent-runtime-landscape.md)：理解需要观测的执行系统和工作流。
- [Managed Agent Runtime 全景](managed-agent-runtime-landscape.md)：运行平台、任务会话、版本与部署边界。
- [Memory & Context 全景](memory-context-landscape.md)：长期记忆和检索的生命周期及质量评价。
- [Sandbox & Execution 全景](sandbox-execution-landscape.md)：区分应用追踪、执行环境状态和任务产物。
- [安全与治理资源](../resources/security-and-governance.md)：授权、身份和数据治理相关组件。

[返回资源导览](README.md) · [返回首页](../README.md)
