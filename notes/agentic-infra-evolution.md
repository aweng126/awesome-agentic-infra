# 技术演进脉络：从模型调用到可核验的任务交付

退货工单 R42 需要核对旧条款、复算金额、等主管批准，再退回 80 元。第二天，助手说“已处理”，账本里却有两笔 80 元。沿着这张虚构工单，看看 Agent 基础设施为什么逐渐要管到对话之外。

## 按年回看

- **2017** 分布式计算里已经有了两种分工。可以把一批复算分给许多任务，也可以让一个有状态的执行者接续处理请求。后来的 Agent 平台同样要做这道选择题。
- **2018** 轻量虚拟机把隔离做到了单个工作负载。今天一个会话能拥有自己的执行环境，背后有一段比大模型应用更长的虚拟化历史。
- **2019** 在 Kubernetes 的资源准入环节，统一的策略检查可以独立于提交请求的程序。换成 Agent 调用工具时，依旧值得问谁有权拦下这次操作。
- **2020** RAG 让生成过程能查外部材料，KEDA 让运行中的服务按外部事件调整容量。它们分别回答一轮请求该读什么，以及来了许多请求该怎样处理。
- **2021** WebGPT 让模型浏览网页时带回引用，评审者可以追溯答案。等助手开始改写订单，验收还需要从原文走到账本。
- **2022** 在 ReAct 的循环里，环境的回应会影响下一步行动。一次模型调用的输入输出，已经不足以解释整项任务如何完成。
- **2023** 函数调用和代码解释器让行动有了落点。每行动一次都可能再请求模型，推理服务要处理重复前缀，评估者也要看完整的交互过程。
- **2024** LangGraph 保存运行进度，MCP 规范外部接入，τ-bench 检查数据库结果。三个方向放在一起看，恢复到哪一步、调用过什么和最终做成什么开始有了不同的证据。
- **2025** 委派给另一个 Agent、在托管环境执行、换会话继续工作，都离不开交接。任务编号、环境状态、产物版本各有持有者，交接时需要把它们对上。
- **2026** 看同一批上线记录，默认配置、请求携带的信息和工作进程领取任务的方式都在变。一次升级验收要能追到实际部署版本和外部结果，才知道哪项变化影响了用户。

把时间拨回去看，三件事各有自己的时间表。模型学会根据外界反馈改变下一步，系统开始保存跨进程、跨会话的工作，验收也从读一段回答延伸到查外部记录。隔离和调度的许多办法更早就有了，长时间等待和多次重试改变了它们要处理的负载。

> 论文采用 arXiv 首次提交日，规范采用版本日，案例和发布采用原文日期，GitHub 按 UTC 计。这里列出的是选读材料，日期只说明先后，不能据此判定首创或传承关系。

## 运行时与编排

**Agent 在退款后中断，重新接手时会再退一次吗？**

如果一轮回答就是全部工作，保存对话就能满足很多需求。允许助手边查边做之后，下一步取决于工具返回了什么。再加上人工审批，一次任务可以比负责它的进程活得更久。

- **2022-10-06** 论文 · [ReAct](https://arxiv.org/abs/2210.03629)　把推理和行动交替起来。外部观察能改变后续计划，例如查到订单已部分退款后，重新核算余额。
- **2024-08-07** 发布 · [LangGraph 0.2](https://www.langchain.com/blog/langgraph-v0-2)　将检查点存储做成可选组件，提供 PostgreSQL 实现。接班的进程可以沿同一线程找回图状态。
- **2025-11-26** 案例 · [Anthropic 的长任务实践](https://www.anthropic.com/research/effective-harnesses-for-long-running-agents)　在编码任务中用进度文件和 Git 提交交班，让下一轮先核对已完成的工作。这里交接的是可检查的产物。
- **2026-12-09** 修复 · [Claude Code 2.1.341](https://github.com/anthropics/claude-code/releases/tag/v2.1.341)　同一定时任务可能被多个会话执行，也可能在后台会话重启后漏跑。恢复执行还要解决由谁接手的问题。
- **2026-12-13** 发布 · [Qwen Code 0.30.0](https://github.com/QwenLM/qwen-code/releases/tag/v0.30.0)　本地子会话可从父会话已提交的 HEAD 建立独立工作树。能并行开工之后，仍得明确哪份改动已经交给下一位。

从[一次行动的输入输出](../resources/items/react-paper.md#读图时先看动作接口)往后追，R42 的检查点写着“已批准”，账本却可能已经记账。先按这次退款的业务编号查已落账的交易，如果还不能确定结果，就暂停自动重提。同一笔操作换了工作进程，也要沿用原编号。试着在[请求发出与保存回执之间中断](durable-execution.md#用故障位置决定恢复路径)，观察只恢复进度会漏掉哪条证据。

## 沙箱与执行环境

**能把复算程序退回昨天，已经发出去的退款也会撤回吗？**

让不同用户的程序分开运行，有助于限制彼此干扰。助手想从上次的中间结果继续试算时，还得问环境能保留多久、快照能恢复什么。例如，两次试算可以各有自己的文件系统，却把结果写到同一个外部服务。

- **2018-11-26** 发布 · [Firecracker 开源](https://aws.amazon.com/about-aws/whats-new/2018/11/firecracker-lightweight-virtualization-for-serverless-computing/)　用轻量虚拟机承载不同工作负载，在一台宿主机上划分执行边界。这类隔离底座早于今天的编码助手。
- **2023-03-23** 预览 · [ChatGPT 代码解释器插件](https://openai.com/index/chatgpt-plugins/)　当时的实验让多次 Python 调用在同一段有时限的会话中接续，上传一次表格就能分步试算。会话之外还要另存结果。
- **2025-11-07** 发布 · [Kubernetes Agent Sandbox 0.1.0](https://github.com/kubernetes-sigs/agent-sandbox/releases/tag/v0.1.0)　用控制器管理有状态的独立环境，并提供预热池来缩短领取环境的等待时间。程序能访问什么仍取决于底层运行时和配置。
- **2026-05-21** 论文 · [DeltaBox](https://arxiv.org/abs/2605.22781)　研究怎样利用相邻检查点之间的差异，降低反复保存和回退文件、进程状态的开销，面向需要频繁探索分支的任务。
- **2026-06-22** 发布 · [Lambda MicroVMs](https://aws.amazon.com/about-aws/whats-new/2026/06/aws-lambda-microvms/)　将隔离环境的创建、暂停和恢复交给调用方控制。应用可以把一次试算放进独立环境，稍后接续。
- **2026-12-08** 案例 · [Strands Box 与 AgentCore](https://aws.amazon.com/blogs/machine-learning/deploy-ai-agents-with-layered-policy-governed-isolation-using-strands-box-on-amazon-bedrock-agentcore-runtime/)　演示如何在会话虚拟机中再限制程序行为，把工具凭据交给外部网关。要逐层确认具体部署启用了哪些限制。

用[环境恢复实验](sandbox-execution-landscape.md#一个可复用的恢复实验)做个变体。给本地试算表和沙箱外的模拟账本各写一个编号，再回到写入前的快照。若本地文件还原、外部编号仍在，就找到了恢复边界。再看[只存文件会漏掉什么](../resources/items/deltabox.md#为什么单独保存文件还不够)。复算可以重做，记账需要单独核对。

## 记忆与上下文

**助手找到了最新条款，为什么算出来的金额还是错的？**

假设 R42 按购买日适用旧版运费规则。今天的条款写着退 90 元，购买当天只退 80 元。仅按更新时间排序会让新版排在最前。要算对，先看[事实的有效时间和记录时间](../resources/items/graphiti.md#同一位客户两份都正确的记录)，再判断哪些事实需要现在查询。

- **2020-05-22** 论文 · [RAG](https://arxiv.org/abs/2005.11401)　将外部文档检索与生成结合。更新可检索的知识有了独立入口，回答质量也多了一处可以检查的依赖。
- **2023-10-12** 论文 · [MemGPT](https://arxiv.org/abs/2310.08560)　在有限的上下文和外部存储之间调入、移出信息。材料已经存下，仍要决定本轮让模型读哪一段。
- **2025-01-20** 论文 · [Zep 与 Graphiti](https://arxiv.org/abs/2501.13956)　用时间知识图谱组织持续变化的事实，保留关系的历史，支持回答“当时成立的是什么”。
- **2026-11-21** 案例 · [LangChain 的知识维护实践](https://www.langchain.com/blog/knowledge-factory)　分开维护工作步骤、相对稳定的业务知识和实时数据的查询办法。执行中发现的缺口可带着证据交回复核。
- **2026-11-25** 发布 · [Cloudflare Search for Agents](https://blog.cloudflare.com/search-for-agents/)　由站点提供可发现的检索入口和相关原文片段，调用方继续判断材料是否支持当前结论。
- **2026-12-07** 案例 · [跨 Agent 共享记忆](https://aws.amazon.com/blogs/machine-learning/cross-agent-semantic-memory-with-amazon-bedrock-agentcore/)　AWS 示例让不同助手按用户与命名空间共享异步提取的事实。接班时还要考虑提取延迟与读取权限。

给[引用核验练习](retrieval-evaluation.md)加一道题。同时提供两版条款，要求指出生效区间和对应条文。先[检查原文能否支持答案](../resources/items/rag-paper.md#实验答案正确时再查一遍引用)。再抽走旧版，合格的回答此时应说明缺哪一份证据。已经退了多少则始终查账本，避免把昨天的会话摘要当作今天的余额。

## 工具与协议

**查一次订单和把争议交给另一位助手，调用方各要保存什么？**

订单接口可以在一次往返内给出结果。争议仲裁可能要补交凭证，几小时后才有结论。能表达参数、能发现远端能力、能跟踪一项委派，解决的是三件相邻的事。

- **2023-06-13** 发布 · [OpenAI 函数调用](https://openai.com/index/function-calling-and-other-api-updates/)　开发者描述函数，模型给出结构化调用参数，应用决定是否执行。生成一份合法参数时，钱还没有退回。
- **2024-11-25** 发布 · [MCP 公开](https://www.anthropic.com/news/model-context-protocol)　将模型应用与数据源、工具之间的接入方式标准化。订单工具有机会被不同宿主发现和使用。
- **2025-04-09** 发布 · [Google 发布 A2A](https://developers.googleblog.com/en/a2a-a-new-era-of-agent-interoperability/)　把独立 Agent 之间的协作放到协议层，调用方可以追踪任务和接收产物。仲裁服务如何在内部查询订单依然由它决定。
- **2025-11-25** 规范 · [MCP 初始化协商](https://modelcontextprotocol.io/specification/2025-11-25/basic/lifecycle)　这一版先通过 `initialize` 交换协议版本和能力，再进入正常操作。看旧客户端日志时要按当时的约定解释。
- **2026-07-28** 规范 · [MCP 逐请求元数据](https://modelcontextprotocol.io/specification/2026-07-28/basic)　每个请求通过 `_meta` 提供所需元数据，服务端不能靠同一连接上之前的请求推断这些信息。业务任务的进度仍需另外保存。
- **2026-11-19** 预览 · [LangSmith Tool Gateway](https://www.langchain.com/blog/langsmith-tool-gateway)　把工具接入、账号和权限配置集中到网关。联调时要分别测试能列出哪些工具、调用时允许做什么。

对照[两个版本的第一条消息](../resources/items/mcp.md#先认版本再抓第一条消息)。连接可以换，争议仍然是同一件。假设两次请求 `18`、`19` 都去查仲裁任务 `T6`，第二次才拿到裁决。即使 `T6` 已办结，裁决也可能是拒绝退款。R42 是否入账还得查交易编号。

沿[两份报告的进度与版本](tools-protocols.md#把一次查询和两份报告对上)再走一遍。一次工具调用可以发生在委派任务内部，两套协议也就可能出现在同一条执行记录中。

## 推理与模型服务

**条款和工具说明每轮都相同，为什么助手还要反复等？**

生成时，模型会保留已经处理过的词元所对应的键和值，称为 KV 缓存。一次长对话中，如何放得下、哪些计算能复用、在哪台机器上复用，逐渐成为三个可以单独测量的问题。

- **2023-09-12** 论文 · [PagedAttention](https://arxiv.org/abs/2309.06180)　将 KV 缓存分块管理，减少为长度不确定的请求预留连续空间造成的浪费，给并发请求留出更多位置。
- **2023-12-12** 论文 · [SGLang 与 RadixAttention](https://arxiv.org/abs/2312.07104)　用树组织可复用的前缀。多次调用共享一段开头时，调度顺序和缓存保留方式会影响重算量。
- **2024-01-18** 论文 · [DistServe](https://arxiv.org/abs/2401.09670)　让处理输入的预填充和逐个生成词元的解码在不同设备上执行。两阶段能分别配置资源，也引入了传输成本。
- **2026-11-20** 案例 · [AWS 的分布式缓存实践](https://aws.amazon.com/blogs/machine-learning/cut-self-hosted-llm-cost-and-latency-with-the-distributed-kv-caching-agent-skill/)　把共享 KV 缓存接入自托管推理服务。短前缀可能读缓存比重算更慢，值得先看真实请求中的重复长度。
- **2026-12-11** 发布 · [Cloudflare 开源 Infire](https://blog.cloudflare.com/open-sourcing-infire/)　研究用参考实现把多 GPU、缓存管理和预填充与解码分离放到同一套代码里，便于追踪数据怎样移动。

先[手算一次块分配](../resources/items/pagedattention.md#手算一次块分配)，再让同一批模拟工单分别使用固定开头、每轮开头都变化的提示词。固定模型、输入输出长度和并发，分开记录冷启动与预热后的首个词元耗时。参照[前缀复用实验](../resources/items/sglang-paper.md#做一个能区分原因的实验)，确认缓存命中确实发生。

假设四轮串行，第一轮填充缓存，后三轮各少等 0.5 秒。[整项任务](inference-serving.md#从一条任务时间线开始)只从这里省出 1.5 秒。若大部分时间花在审批上，优化模型服务很难缩短用户等待的半天。

## 部署与调度

**一百张工单里有九十张等审批，需要开一百个执行槽吗？**

如果等待时能保存进度、释放执行槽，那么此刻只有 10 张需要计算。若等待仍占用工作进程，容量估算就完全不同。还要量一次审批集中返回时的高峰。

- **2017-12-16** 论文 · [Ray](https://arxiv.org/abs/1712.05889)　同一执行系统既调度并行任务，也支持保有状态的 Actor。把表格复算派发出去和让一个进程持续持有状态，有了不同的表达方式。
- **2020-11-04** 发布 · [KEDA 2.0](https://keda.sh/blog/2020-11-04-keda-2.0-release/)　把常驻工作负载和按事件启动的作业分成两类伸缩对象。两者都能看队列，启动成本和结束条件各不相同。
- **2025-07-16** 预览 · [Amazon Bedrock AgentCore](https://aws.amazon.com/about-aws/whats-new/2025/07/amazon-bedrock-agentcore-preview/)　应用团队有了将 Agent 运行环境交给平台的选择。上线前仍要列明哪些业务状态独立于运行实例。
- **2026-09-18** 发布 · [新版 AgentCore Runtime 正式可用](https://aws.amazon.com/about-aws/whats-new/2026/09/new-agentcore-runtime-generally-available/)　东京等五个区域可以显式选择 V2。平台会回收会话中释放的内存，估算开销还要观察实际用量随时间的变化。
- **2026-11-12** 发布 · [AgentCore 新建环境切换默认值](https://aws.amazon.com/about-aws/whats-new/2026/11/new-agentcore-runtime-default/)　公告列出的区域将新建 Runtime 默认值切换为 V2，已有环境保留原版。宣布可用、改变默认值和迁移存量环境是三件事。
- **2026-12-04** 发布 · [Qwen Code 0.29.4](https://github.com/QwenLM/qwen-code/releases/tag/v0.29.4)　托管 Harness 改由工作进程主动领取任务。旧部署若依赖控制面推送，就需要核对工作进程的接入方式。
- **2026-12-09** 发布 · [LangSmith Managed Agents](https://www.langchain.com/blog/langsmith-managed-agents)　将执行循环和 Agent Server 组合交付，提供持久会话、事件触发与定时任务。选型时可进一步核对由谁维护运行逻辑。

同一地区的新旧环境可以跑着不同版本。先[核对端点正在用哪一版](../resources/items/amazon-bedrock-agentcore-runtime.md#什么时候开始默认使用新版平台)，再按[发布演练](managed-agent-runtime-landscape.md#一次带在途任务的发布演练)观察审批返回后，旧工单会交给谁。

假设每张就绪工单独占一个执行槽 12 秒，10 个槽每分钟能处理 50 张。若 100 张全部就绪，此后每分钟新来 30 张，理想情况下 5 分钟能追平。把下游上限改为每分钟 40 张，每分钟只能多消化 10 张，清空积压需要 10 分钟。[同样等 10 分钟](deployment-capacity.md#同样花十分钟为什么处理办法不同)，也可能由另一种瓶颈造成。最后查一查[队列归零时还有谁在运行](../resources/items/keda.md#队列空了为什么还有任务在跑)。

## 可观测性与评估

**两个助手都回答“已退款”，怎样发现其中一个退了两次？**

一段回答能让人检查措辞和证据。任务一旦要改动外部系统，评估者还需要另一份独立记录。再把同一类工单交给不同版本反复处理，才有条件谈稳定性和改进效果。

- **2021-12-17** 论文 · [WebGPT](https://arxiv.org/abs/2112.09332)　让浏览网页的模型收集引用，降低人工核对长回答事实的难度。评审者可以回到原文。
- **2023-08-07** 论文 · [AgentBench](https://arxiv.org/abs/2308.03688)　把模型放进八类交互环境，考察它能否通过一系列行动完成任务。一次回答之外多出了可观察的执行过程。
- **2024-06-17** 论文 · [τ-bench](https://arxiv.org/abs/2406.12045)　在用户对话、工具调用与业务规则交织的任务里对照数据库最终状态，再用 pass^k 衡量多次尝试都成功的可靠性。
- **2026-11-24** 观点 · [LangChain 的 Agent Lake 设想](https://www.langchain.com/blog/the-agent-lake)　提出把追踪数据与用户反馈、人工标注一起分析。结果信号可能晚到，采集时需要留出关联同一业务的办法。
- **2026-12-03** 发布 · [LangSmith Engine Goals](https://www.langchain.com/blog/goal-oriented-agent-improvement-langsmith-engine)　团队在视频编辑案例里回填成品是否发布，再追查哪些局部修改意外改掉了其他片段。业务指标在这里提供调查线索。
- **2026-12-10** 发布 · [AgentCore 持续故障分析](https://aws.amazon.com/blogs/machine-learning/track-agent-failures-with-continuous-insights-in-amazon-bedrock-agentcore/)　对经过指定评估的会话归并重复故障，便于跨版本跟踪同类问题。比较数量之前，先查两版各覆盖了多少会话。
- **2026-12-12** 案例 · [LangChain 的线上选模复盘](https://www.langchain.com/blog/second-frontier-of-intelligence)　把内部助手的请求按意图是否明确分开观察，发现总体比较不容易看出的差异。换成退款业务，还需要重新定义成功条件。

为 R42 设计一个会失败的测试。样本甲只有一笔 80 元退款，样本乙先退两笔再冲正一笔。两份账本净额相同，若约定只允许发生一笔退款，乙就应单独标为异常。检查交易次数、金额与关联编号，再把两个样本编进[回归测试](observability-evaluation-landscape.md#把一次线上错误变成可重复实验)，[用四次试验算一遍](../resources/items/tau-bench.md#用四次试验算一遍)可靠性。

## 安全与治理

**主管批准了昨天的 80 元，助手今天可以照着新条款退 90 元吗？**

审批时看到的版本、执行时真正送出的参数和执行者当时具备的权限，可能在不同时间变化。沿着一条请求看，治理的一个重要变化是把这些判断放在能够独立核验的位置。

- **2019-08-06** 案例 · [OPA Gatekeeper](https://kubernetes.io/blog/2019/08/06/opa-gatekeeper-policy-and-governance-for-kubernetes/)　Kubernetes 团队介绍如何在资源准入时交给独立的策略引擎检查提交内容。这个例子解释了为什么执行入口适合做统一检查。
- **2023-05-10** 发布 · [Cedar 开源](https://aws.amazon.com/about-aws/whats-new/2023/05/cedar-open-source-language-access-control/)　用独立策略表达主体可以对哪些资源做哪些事。维护授权规则时可以脱离各个业务分支逐条审阅。
- **2025-06-16** 发布 · [Cedar Analysis](https://aws.amazon.com/blogs/opensource/introducing-cedar-analysis-open-source-tools-for-verifying-authorization-policies/)　提供验证策略性质的工具，能在上线前检查一次规则变更是否扩大了允许范围。验证的前提是把主体、操作与资源建模清楚。
- **2026-03-03** 发布 · [AgentCore Policy 正式可用](https://aws.amazon.com/about-aws/whats-new/2026/03/policy-amazon-bedrock-agentcore-generally-available/)　将细粒度的工具调用授权放到 Agent 代码之外。即使模型提议运行某个工具，调用仍要经过规则检查。
- **2026-12-10** 案例 · [Hyland 与 AWS 的审批原型](https://aws.amazon.com/blogs/machine-learning/from-approval-to-enforcement-how-hyland-and-aws-built-ai-agent-governance-with-agentcore/)　在启动和工具调用两个位置核验 Agent 版本的审批凭证。原型检查的是运行版本，某张工单的具体金额还需要业务层确认。

在模拟记录中把已批的 R42 金额改成 90 元，保留原来的审批编号。沿[人工确认与内容版本](security-governance.md#人工确认应对应哪份内容)逐项复查，预期这次变更会停在重新确认处。即使金额改回 80 元，也要检查之前是否已经入账。还可以[用同一张单据比较两种拒绝](../resources/items/cedar.md#用同一张单据解释两种拒绝)，找出该改哪条规则。

## 回到工单 R42

下面是这张工单的一份模拟记录。可以先盖住最右一列，判断在哪一步能够发现重复退款。

| 时刻 | 看到的记录 | 可以得出的结论 |
| --- | --- | --- |
| 周一 16:00 | 归档条款和复算表都指向 80 元 | 能解释应退多少，还没有执行许可 |
| 周一 16:20 | 主管批准了这份表，进程保存检查点 | 可以核对这次操作的范围 |
| 周一 16:21 | 账本写入交易 A，响应送达前进程退出 | 调用方没收到回执，账本已经改变 |
| 周二 09:00 | 新进程从“已批准”继续，换了操作编号再提交 | 丢失了两次尝试属于同一笔退款的线索 |
| 周二 09:01 | 账本出现交易 B，助手只报告 B 成功 | 按工单查交易明细，发现 A 和 B 同时存在 |

把三项技术放回这份记录。[ReAct](#运行时与编排)能解释助手为何根据观察选择下一步，图检查点能找回周一的“已批准”，[τ-bench 的评估思路](#可观测性与评估)提醒我们去查周二的账本。三者分别帮助系统行动、恢复和发现错误。防止交易 B 出现，还得改变接收方处理重复请求的办法。

**再跑一遍。** 在第一次提交前保存稳定的业务操作编号，让接收方按约定识别重复请求。恢复时先查询该编号对应的结果。如果接收方既不支持去重，又查不到明确结果，就把这笔操作交给人工对账。验收时故意再丢一次回执，确认账本里仍然只有交易 A。

**轮到你复核。** [对照四份模拟账本](https://blog.kingwen.cn/awesome-agentic-infra/notes/agentic-infra-evolution/#exercise)，检查审批 P7 对应的版本、退款次数和冲正对象。把同一张单据放在不同的恢复路径下，试着找出净额相同、处理结果却不同的两份记录。

这也给读新动态提供了一种方法。把一项更新放回表里，指出它会改变哪条记录。能让进程更快恢复的版本，可能完全没有改变账本的行为。想沿组件边界继续拆解，可以看[四种场景的参考架构](agentic-infra-reference-architecture.md)，也可以回到[行业动态](../INDUSTRY.md)找下一项变化。

[返回资源导览](README.md) · [返回首页](../README.md)
