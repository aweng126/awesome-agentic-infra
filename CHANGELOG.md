# 更新日志

按日期记录新增资源、内容更新与站点改进，最新记录在前。点击条目链接可直接阅读相关内容。

## 2026-12-30

- [本期行业动态](INDUSTRY.md)收录 13 条进展。用同一句更正对照 [Qwen Code 发出工具请求前后](notes/agent-harness.md#指令改了哪一步还来得及停)的处理，再追踪[旧提交的测试晚到](notes/observability-evaluation-landscape.md#同一个-pr-为什么会有两份结论)会影响哪一版结论。
- 新增 [vLLM-Omni 的本地实验](resources/items/vllm-omni.md#实验第二笔订单先返回)。让两笔订单反序完成，再插入取消与重复通知。换设备部署前，可从[一处视觉模型补丁](notes/agentic-infra-evolution.md#换一种芯片要维护多少份模型代码)看硬件插件如何演进。
- 新增 [vLLM-Router](resources/items/vllm-router.md)，手算为返回任务保留两秒的代价。对照[两组缓存命中率接近的请求](notes/inference-serving.md#命中率相同为什么排队时间不同)，看看首个词元省下的时间去了哪里。
- 新增 [Bedrock Managed Agents for OpenAI 预览](resources/items/amazon-bedrock-managed-agents-openai.md)，用两版报表检查[谁在保管文件](notes/managed-agent-runtime-landscape.md#同样使用-codex谁负责保管文件)。再沿着[夜间任务的授权路径](notes/security-governance.md#同一份报告夜间任务能代我提交吗)核对能否代人提交。
- 用[连续三次改派](notes/memory-context-landscape.md#同事总把任务转给我能写成团队规则吗)验证技能草稿能否复用。用[六次告警调查](notes/observability-evaluation-landscape.md#没有合并代码的排查成本算给谁)核算没有合并代码时的交付成本。

## 2026-12-24

- [本期行业动态](INDUSTRY.md)收录 11 条进展，每条附适用范围与复测建议。沿[一份失败日志](notes/agent-harness.md#同一条失败日志在哪一步丢了)核对 Qwen Code 的读取范围、Kimi 的后台任务和 Claude Code 的多轮结果。升级本地服务还要分开验证[运行包和旧数据库](resources/items/qwen-code.md#内置-cli-对得上为什么本地服务仍然起不来)。
- [技术演进图](notes/agentic-infra-evolution.md#加了图片预填充前就慢了)补充图文输入带来的排队问题。对照[两组方向相反的首词元测试](notes/inference-serving.md#拆出输入处理首词元更快吗)，再手算[为什么 78 层权重要执行 106 层](resources/items/vllm.md#存了-78-层权重为什么要执行-106-层)。
- 沙箱回收后如何交接文件？对比[存储声明保留](resources/items/agent-sandbox.md#沙箱删了报告文件还在吗)与[聊天回合恢复](resources/items/e2b.md#同一份报表聊天和-api-为什么接不上)。另用[两段交错的对话](notes/memory-context-landscape.md#整理记忆时用户又改了地址)检查后台整理会不会丢掉新更正。
- 用[十份周报](notes/observability-evaluation-landscape.md#没有答案为什么简洁性更高)找出空回答造成的评分偏差，用[三次网关调用](notes/security-governance.md#请求被拒绝是哪一层没有通过)区分检测故障和规则命中。接入旧客户端时可查 [MCP Swift SDK 的兼容范围](resources/items/mcp.md#swift-sdk-通过一致性测试还要测什么)。

## 2026-12-17

- 从[架构演进图](notes/agentic-infra-evolution.md#架构演进图)接手模拟工单 R42。沿六个阶段看条款、余额、等待时间和写权限怎样改变系统分工，在[同一个检查点](notes/agentic-infra-evolution.md#核账再恢复)对照两种账本结果。
- [八条技术路线](notes/agentic-infra-evolution.md#八条技术路线)按 30 个问题组织 68 条原始材料。可按问题找技术、展开原文，或[按年份查证](https://blog.kingwen.cn/awesome-agentic-infra/notes/agentic-infra-evolution/#timeline)。从首页、搜索和行业动态可直达相关段落。
- 用[合成耗时记录](notes/agentic-infra-evolution.md#推理与模型服务)试算首个词元提前 400 毫秒，报告能否更早送达。对照 [LangGraph 的队列与检查点](notes/agentic-infra-evolution.md#等待超过请求时限)和 [Managed Agents 的架构拆分](notes/agentic-infra-evolution.md#容器不再保存全部状态)，判断进程中断后能找回什么。

## 2026-12-14

- 补充 [Kimi Code CLI 2.10.0 的重连检查](resources/items/kimi-code.md#重连后显示空闲测试通过了吗)，区分助手空闲、回合结束和测试通过。[观测导览](notes/observability-evaluation-landscape.md#追踪数据如何组织)用一次限流重试说明为什么两次模型请求只留下一个步骤。
- 用[一组周报交叉评分](notes/observability-evaluation-landscape.md#两次都是满分究竟改对了什么)拆开程序改动与评分规则改动。对照两次满分，找出漏报数据缺页的旧规则。
- 新增[自动暂停的状态判断](resources/items/e2b.md#自动暂停后进程为什么不见了)、[快照客户端升级检查](resources/items/agent-sandbox.md#控制器升级后原来的快照客户端还能用吗)和[三轮推测解码手算](resources/items/vllm.md#起草七个词元这一轮实际写出几个)。[行业动态](INDUSTRY.md)可查看原文与复测建议，[信息源](SOURCES.md)新增这三个项目的官方入口。
- [同类方案对比](https://blog.kingwen.cn/awesome-agentic-infra/compare/)补充 11 类方案的起步条件、升级信号和迁移验证。用[成本演练](https://blog.kingwen.cn/awesome-agentic-infra/compare/#delivery-cost)比较自建与托管，检查账单下降后每份合格报告是否更省。
- 沿一份[售后周报 R-17](notes/agentic-infra-reference-architecture.md#交接一六月的订单该引哪一版)推演四次交接。核对引用、文件版本、迟到回执和待审补丁，比较十二种处理方式的后果。
- 扩展[技术演进的年度对照](https://blog.kingwen.cn/awesome-agentic-infra/notes/agentic-infra-evolution/#timeline)。沿审批回调、沙箱快照、工具参数和任务评估的早期材料，理解[恢复一张工单](notes/agentic-infra-evolution.md#运行时与编排)要找回哪些证据。
- [本地实验](https://blog.kingwen.cn/awesome-agentic-infra/notes/#local-examples)可按主题和工具筛选。用同一份模拟数据在 [vLLM 导读](resources/items/vllm.md#实验首个词元快了报告呢)拆解首个词元和总耗时，再到 [KEDA 导读](resources/items/keda.md#实验队列空了还有几份报告)统计排队、执行和验收结果。
- 在[技术演进专题](notes/agentic-infra-evolution.md#回到工单-r42)加入[退款账本演练](https://blog.kingwen.cn/awesome-agentic-infra/notes/agentic-infra-evolution/#exercise)。核对工单 R42 的四份模拟记录，找出重复退款、冲正和审批版本变化。
- 全站搜索支持按首页场景和[导览简称](notes/README.md)直达原文。输入“任务中断后怎么继续”等问题，找不到原句时可以转到[对应的排查步骤](notes/durable-execution.md#用故障位置决定恢复路径)。
- [技术演进脉络](notes/agentic-infra-evolution.md)从一张退货工单串起八个主题。按[年份](https://blog.kingwen.cn/awesome-agentic-infra/notes/agentic-infra-evolution/#timeline)回看论文、规范和产品发布，从引用同一原文的行业动态跳到对应节点。[AgentCore 的两份公告](resources/items/amazon-bedrock-agentcore-runtime.md#什么时候开始默认使用新版平台)说明如何核对默认值、区域和实际运行版本。
- [个人助手的周报练习](notes/agent-runtime-landscape.md#同一份周报换入口还是换助手)比较记忆、账号与执行位置。按现行帮助文档修正 [Cue](resources/items/manus-cue.md) 的注册和号码说明，补充 [Dots 的本地与云端任务](resources/items/openai-dots.md#关掉电脑哪份周报还能继续)、[LightVela 的共用连接](resources/items/lightvela.md#能收到-qq-消息就能读-qq-邮箱吗)和 [Muse 的操作权限](resources/items/meta-muse.md#已连接邮箱哪些操作仍要确认)。
- [订单周报案例](notes/tools-protocols.md#把一次查询和两份报告对上)串起一次工具查询和两份调查。补齐 [MCP 新版成功响应](resources/items/mcp.md#何时能读取净额)的 `resultType`，对照[追踪中的两个编号](resources/items/opentelemetry-genai-semantic-conventions.md#为什么同一个工具有两个编号)。可在本地[打乱回执顺序](resources/items/a2a.md#实验让两份报告各归其位)，检验同一份报告重放和定稿冲突的处理。
- [CodeBuddy 发布包实验](resources/items/codebuddy-code.md#实验核对-sdk-包里的-cli-版本)核对 SDK 与内附 CLI 的版本。[AgentScope](resources/items/agentscope.md#用哪一版文档核对运行行为)补充正式版和开发版文档的区别。[ReAct](resources/items/react-paper.md#论文与实现)提供会议页、论文与代码入口，更新 [Muse](resources/items/meta-muse.md) 和 [Claude](SOURCES.md) 的官方资料地址。
- [知识导览](notes/README.md)、首页补充阅读和文章侧栏按同一条路线排列。正文表格超出屏幕宽度时，可选择“逐行阅读”，同时查看[问答结果与判定](notes/retrieval-evaluation.md#用四道题分别验收)。切回原表可继续横向比较。
- [部署与调度专题](notes/deployment-capacity.md)用 100 份表格演算清空时间。[交互演练](https://blog.kingwen.cn/awesome-agentic-infra/notes/deployment-capacity/#exercise)可调启动时间、到达速度、执行槽和限额，比较两种同样耗时的原因。
- [四个参考场景](notes/agentic-infra-reference-architecture.md)串联版本、交付与审批检查。[文档问答](notes/retrieval-evaluation.md)用同一批问题核对检索、答案和引用。新收录 [RAG 原论文](resources/items/rag-paper.md)，可在本地[复核六条回答](resources/items/rag-paper.md#实验答案正确时再查一遍引用)和[检查三份等额表格](resources/items/e2b.md#实验行数和总额都对表格还能错在哪里)。
- [Qwen Code 0.30.0](INDUSTRY.md#industry-2026-12-14) 支持用新工作树交接任务。运行[本地 Git 实验](resources/items/qwen-code.md#实验对照提交暂存区和两个工作目录)，检查子会话实际能读到哪一版补丁。[版本表](resources/items/qwen-code.md#typescript-sdk-与内置-cli-对照)补入 TypeScript SDK 0.1.52。
- 全站搜索打开后即可进入[我的收藏](https://blog.kingwen.cn/awesome-agentic-infra/resources/?favorites=1)、本地实验和交互演练。试着搜“任务恢复”，查看标题和正文中高亮的匹配词，点击结果可跳到相应小节。手机键盘弹出时，分类按钮可横向滑动。
- 25 张图随正文一起显示，附读图说明和可展开的源码。打开[执行循环](notes/agent-harness.md#五个组件如何分工)或[回执丢失示意图](notes/durable-execution.md#请求成功了为什么还会重做)，点击图示可放大、缩小或适应窗口，关闭后回到阅读位置。

- 首页和项目详情可直达[本地代码实验](https://blog.kingwen.cn/awesome-agentic-infra/notes/#local-examples)。按 [Python](https://blog.kingwen.cn/awesome-agentic-infra/notes/?tool=python#local-examples)、[Node.js](https://blog.kingwen.cn/awesome-agentic-infra/notes/?tool=node#local-examples) 或其他工具筛选，返回列表保留选择。站内搜索可直接定位每一段实验代码。

- 修复 [Cube Sandbox](resources/items/cube-sandbox.md) 和 [AgentRun](resources/items/alibaba-cloud-agentrun.md) 的资料入口，更新七个项目的官方链接。补充[阿里云沙箱迁移对照](resources/items/alibaba-cloud-agentrun.md#旧沙箱接入该查哪份迁移指南)，分别核对 SDK、接入点与模板。

- 为 18 个框架、编码工具和协作产品补充实践案例，可跟随[补丁验收](notes/agent-harness.md#用同一份补丁核对三个环节)与[个人助理试用](notes/agent-runtime-landscape.md#第一次试用时怎样检查改动范围)核对实际产物。新增 [Pi 会话分支](resources/items/pi.md)和 [AutoGen 状态恢复](resources/items/autogen.md)，[本地实验](https://blog.kingwen.cn/awesome-agentic-infra/notes/#local-examples)可按所需工具筛选。

- 补充 18 个项目的操作案例，包括并发请求、会话恢复、工作负载身份与资料修订。新增 [Docker 文件保留](resources/items/docker-engine.md)、[Playwright MCP 本机页面](resources/items/playwright-mcp.md)和 [OpenLLMetry 父子追踪](resources/items/openllmetry.md)三个实跑示例。

- 新增[重复试验演练](https://blog.kingwen.cn/awesome-agentic-infra/notes/observability-evaluation-landscape/#exercise)，对照每次成功与至少一次成功的差别。切换或重置试验后，读屏名称随结果同步变化。手机阅读长文时可从页眉打开目录，跳到当前小节、其他章节或页首。

- [行业动态](INDUSTRY.md)为覆盖八个主题的 16 条进展补充影响范围与复测建议。可[只看有复测建议的动态](https://blog.kingwen.cn/awesome-agentic-infra/industry/?practice=1)，或从搜索结果直达对应条目。

- [同类方案](https://blog.kingwen.cn/awesome-agentic-infra/compare/)的 11 类角色增加验证场景。支持从项目详情或搜索进入，按步骤核对官方资料，切换角色、筛选有记录的项目并保留当前维度。手机端可以直接选择角色。

- 18 个项目补充实践案例。可复现 [ADK 会话查找](resources/items/google-adk.md)、[LlamaIndex 索引重载](resources/items/llamaindex-oss.md)、[Cedar](resources/items/cedar.md) 与 [OPA](resources/items/open-policy-agent-opa.md) 的同题授权实验，以及[订单金额回归测试](resources/items/phoenix.md)。
- [推理与模型服务](notes/inference-serving.md)增加从缓存到副本路由的实验路径。[vLLM](resources/items/vllm.md) 和 [SGLang](resources/items/sglang.md) 可对照 Prefill 与 Decode 分离的适用范围。[托管运行平台](notes/managed-agent-runtime-landscape.md)可沿修订版、会话和交付记录逐步核对。

- 六篇论文导读补充实验对照与复核步骤，包括 [τ-bench 重复试验](resources/items/tau-bench.md)与 [DeltaBox 恢复路径](resources/items/deltabox.md)。[Ray 天气查询](resources/items/build-a-tool-using-agent.md)与 [OWASP 送审案例](resources/items/owasp-agentic-security-initiative.md)补充实践步骤。
- 用同一笔订单核对 [MCP 两版交互](resources/items/mcp.md)、[A2A 并行调查](resources/items/a2a.md)和 [OpenTelemetry 调用耗时](resources/items/opentelemetry-genai-semantic-conventions.md)。构建时检查页面中的 JSON 示例能否解析。

- 八个[技术主题](README.md#topics)补充导读、流程图、验证路径与直达清单入口。十二篇[专题](notes/README.md)沿实际任务展开，新增[代码评审参考架构](notes/agentic-infra-reference-architecture.md#场景四从失败测试到代码评审)、[订单调查报文](notes/tools-protocols.md)与[报销审批复测](notes/security-governance.md)。
- 在[推理与模型服务](notes/inference-serving.md)调节四段耗时，对照首个 Token、总延迟和每次成功交付的成本。首页和知识导览也可直达三项交互演练。

- 跟随 [Agent Harness](notes/agent-harness.md) 修复日期计算，运行 [LangGraph 跨进程审批实验](resources/items/langgraph.md#实验在另一个进程里继续审批)，在[长任务恢复](notes/durable-execution.md)中切换故障位置和恢复策略。补充 [ReAct 实验对照](resources/items/react-paper.md)与[交接案例](resources/items/long-running-harnesses.md)。
- [沙箱主题](resources/sandbox-and-execution.md)增加架构分工与状态验证。六个沙箱服务补齐隔离与生命周期依据，四个编码执行系统增加接入示例。正文支持复制代码和放大图示。

- 从[技术主题总览](README.md#topics)进入八个技术方向，在[知识导览](notes/README.md)按阅读路径查阅专题。首页增加交互地图和搜索，近期动态移到首屏附近。
- 新增 [Agent Harness](notes/agent-harness.md)、[长任务恢复](notes/durable-execution.md)、[工具与协议](notes/tools-protocols.md)、[安全与治理](notes/security-governance.md)、[推理与模型服务](notes/inference-serving.md)五篇专题。
- 新增 [ReAct](resources/items/react-paper.md)、[SGLang](resources/items/sglang-paper.md) 两篇论文导读和 [Anthropic 长任务工程案例](resources/items/long-running-harnesses.md)。[Qwen Code](resources/items/qwen-code.md) 增加 SDK 与内置 CLI 对照表。
- 资源库支持分批浏览和紧凑模式，同类方案可按具体能力查阅核验范围。行业动态支持关键词、类型和月份筛选，专题与项目详情可沿引用双向查阅。

## 2026-12-13

- [Qwen Code](resources/items/qwen-code.md) 补充会话唤醒、追踪关联和两版 SDK 内置的 CLI 版本。[Claude Agent SDK](resources/items/claude-agent-sdk.md) 补充工作流恢复、命令超时修复和遥测变化。
- [运行时导览](notes/agent-runtime-landscape.md#agent-harness-与-coding-agent)区分 Quick 的任务调度与 Strands AI Functions 的本地协作，[安全与治理](resources/security-and-governance.md)补充双网关核验版本审批的原型。
- [Claude Managed Agents 详情](resources/items/claude-managed-agents.md)与[托管运行时导览](notes/managed-agent-runtime-landscape.md#托管-harness-与综合构建平台)补充 Bedrock 预览的会话托管与工具执行边界。
- [部署与调度](resources/deployment-and-scheduling.md)补充按输入项重试批量任务的案例，[记忆与上下文导览](notes/memory-context-landscape.md#记忆生命周期保存读取更新删除)说明跨工作区读取和清空记忆时的检查要点。
- [推理与模型服务](resources/inference-and-model-serving.md)加入 Infire 参考实现，区分文档解析缓存与推理前缀缓存，[观测与评估导览](notes/observability-evaluation-landscape.md)补充异步追踪、模型路由评估和按问题标识追踪故障的案例。[本期行业动态](INDUSTRY.md#industry-2026-12-13)收录八条进展。

## 2026-12-10

- [Managed Agent Runtime 导览](notes/managed-agent-runtime-landscape.md#托管-harness-与综合构建平台) 增加 LangSmith Managed Agents 的交付方式、Harness 与运行平台关系，并补充持续型任务的验收要点。
- [Kimi Code CLI](resources/items/kimi-code.md) 补充 2.10.0 搜索接口移除、索引调整及 Desktop 1.7.0 会话与退出清理；[Qwen Code](resources/items/qwen-code.md) 增加 0.29.6 容量与任务恢复、0.29.7 ACP 兼容、0.29.8 可选遥测及三个 SDK 内置 CLI 版本说明。
- [Claude Agent SDK](resources/items/claude-agent-sdk.md) 补充 2.1.339–2.1.341 的会话、工作树与后台任务恢复修复。[Amazon Bedrock AgentCore Runtime](resources/items/amazon-bedrock-agentcore-runtime.md) 与[沙箱导览](notes/sandbox-execution-landscape.md) 补充分层隔离部署的职责和适用范围。
- [安全与治理](resources/security-and-governance.md)、[记忆与上下文导览](notes/memory-context-landscape.md)和[观测与评估导览](notes/observability-evaluation-landscape.md)新增支付审批、共享语义记忆、领域专家参与评估案例。[本期行业动态](INDUSTRY.md#industry-2026-12-10) 收录九条官方进展。

## 2026-12-07

- [Qwen Code](resources/items/qwen-code.md) 核对 TypeScript SDK 0.1.45 / 0.1.46 的 npm 发布包，确认分别内置 CLI 0.29.4 / 0.29.5，并补充 0.29.5 托管执行修复与可选受限 Shell 的适用范围；[Kimi Code CLI](resources/items/kimi-code.md) 补充原生 Bedrock 模型接入边界，以及 CLI 2.9.1 与 Desktop 1.6.1 的工具错误处理变化。
- [工具与协议](resources/tools-and-protocols.md)与[安全与治理](resources/security-and-governance.md)增加 LangSmith Tool Gateway Beta 案例，区分工具发现、调用授权与观测；[参考架构](notes/agentic-infra-reference-architecture.md#场景三需要跨时间运行的业务任务) 补充工单协作与任务验收的边界。[本期行业动态](INDUSTRY.md#industry-2026-12-07) 收录五条官方进展。

## 2026-12-06

- [Claude Agent SDK](resources/items/claude-agent-sdk.md) 补充 Claude Code 2.1.337 的会话分支与重启恢复修复，提示检查实际执行版本。
- [观测与评估导览](notes/observability-evaluation-landscape.md#任务评估不仅看最终文本) 增加 AWS Quick 与 Kiro 的企业用量统计案例，区分用户采用情况和任务质量。[本期行业动态](INDUSTRY.md#industry-2026-12-06) 收录两篇官方进展。

## 2026-12-04

- [记忆与上下文导览](notes/memory-context-landscape.md#记忆生命周期保存读取更新删除) 补充企业知识与实时数据的维护方式。[推理与模型服务](resources/inference-and-model-serving.md) 增加共享 KV 缓存的选型要点，行业动态关联 vLLM 与 SGLang。
- [Claude Agent SDK](resources/items/claude-agent-sdk.md) 补充后台 Shell 命令的超时设置与适用版本。[观测与评估导览](notes/observability-evaluation-landscape.md#持续改进的落地顺序) 用文档助手案例说明如何选取离线难题，以及如何在线上检查慢请求。
- [Qwen Code](resources/items/qwen-code.md) 补充 Hosted Harness 升级时的调度变化及 SDK 与 CLI 的版本对应关系。[Kimi Code CLI](resources/items/kimi-code.md) 增加从 Web 界面、本地 API 和 Desktop 1.6.0 为并行会话创建 Git 工作树的说明。
- [本期行业动态](INDUSTRY.md#industry-2026-12-04) 收录上述两项发布，以及 LangSmith Engine Goals 用实际发布结果发现多轮编辑问题的案例。
- [贡献指南](CONTRIBUTING.md#submitting-changes) 补充了收录行业进展时如何核对相关页面，以及何时同步修订导览与选型建议。

## 2026-12-03

- [运行时与编排](resources/runtime-and-orchestration.md)和[部署与调度](resources/deployment-and-scheduling.md)在小屏上提供分组目录，组尾可以返回目录。从资源详情页页尾可以回到主题清单里刚读过的那一条。
- [行业动态](INDUSTRY.md)中的 AWS Harness 更新可直接打开 AgentCore Runtime 和 Strands Agents SDK 的详情，两篇详情也能回到该条动态并阅读 AWS 原文。
- 资源库全部 76 条资料现有独立详情。新增 [MemGPT](resources/items/memgpt-towards-llms-as-operating-systems.md)、[PagedAttention](resources/items/pagedattention.md) 与 [DeltaBox](resources/items/deltabox.md) 论文导读，以及 [Ray 部署教程](resources/items/build-a-tool-using-agent.md)和 [OWASP 防护资料](resources/items/owasp-agentic-security-initiative.md)阅读指引。

- [行业动态](https://blog.kingwen.cn/awesome-agentic-infra/industry/)增加主题筛选与关联数量，支持从主题页直接查看对应动态；收录日期目录随筛选更新，原有文章链接仍可直达。
- [行业动态](INDUSTRY.md)补充 Cloudflare 站点检索、SageMaker HyperPod 全局推理网关和 AgentCore Harness 更新三条经原文核验的进展；在 [AgentCore Runtime](resources/items/amazon-bedrock-agentcore-runtime.md) 介绍中明确 Runtime 与托管 Harness 的职责区别。
- [AgentBench](resources/items/agentbench.md) 与 [τ-bench](resources/items/tau-bench.md) 新增独立论文导读，比较跨环境任务能力、真实业务结果验证及重复运行可靠性，说明指标与评估边界；既有资源定位和标识不变。

- [资源库](https://blog.kingwen.cn/awesome-agentic-infra/resources/)与资源详情新增收藏、取消收藏，支持[我的收藏](https://blog.kingwen.cn/awesome-agentic-infra/resources/?favorites=1)和其他条件组合筛选；收藏仅保存在当前浏览器，无需登录，不上传个人收藏数据。
- 图表示意图改为接近视口时才加载 Mermaid 并绘制，已浏览图表随主题更新，保留可展开源码及键盘滚动；补充页面结构化元数据、社交分享信息及 404 禁止索引，项目最近核验日期与真实导航路径同步输出。
- 改善移动端与无障碍阅读：当前导航项自动横向显现，搜索支持中文输入法组合输入并适配小屏可滚动对话框，提升次级文字对比度、触控区域和跳到正文的键盘焦点；Markdown 表格保留语义并提供独立键盘滚动区域。
- [首页基础设施关系图](https://blog.kingwen.cn/awesome-agentic-infra/)新增主题速览，可通过图中链接悬停、键盘聚焦或原生选择控件查看八个主题的职责与实际资料数量，保留原有直达主题链接并提供组合筛选入口。
- 新增独立[行业动态](INDUSTRY.md)页面及首页选读入口，首期收录三条经过原文核验的官方技术进展，保留原文日期、本站收录日期和相关主题，区别于候选发现报告与站点更新日志。
- 优化[资源详情](resources/items/langgraph.md)和专题导览本页目录：跟随阅读位置突出当前章节，支持从移动端页尾返回目录，并为已核验能力、同类资源和跨主题能力增加直接跳转。
- [信息源](SOURCES.md)为七个已登记的官方博客及发布日志提供 RSS / Atom 订阅入口，新增独立的每周候选发现与人工复核流程，不自动发布源站内容。
- 全站搜索改用首次打开时加载的共享索引，支持项目及导览正文检索、别名优先排序与正文命中摘要；加载失败可重试，不再在每个页面重复嵌入搜索数据。
- [项目详情](resources/items/langgraph.md)根据已经记录的能力自动展示跨主题关联及匹配数量，点击进入主题、类型、能力交集筛选；与同角色比较独立呈现，[资源库](https://blog.kingwen.cn/awesome-agentic-infra/resources/)增加跨主题参考架构入口。
- [Paperclip](resources/items/paperclip.md)新增 4 项官方能力证据，区分组织审批、进度、预算和会话适配职责；全库 66 个项目均至少有一项结构化能力证据（63 个维度、163 项记录），新增发布覆盖回归检查；论文、规范和文章仍按独立标准维护。
- [通用与个人 Agent 产品](notes/agent-runtime-landscape.md#通用与个人-agent-产品)四个项目新增 3 个能力维度、9 项官方证据，区分产品层持久记忆、用户可见任务进度、人工确认与支付预算，不将产品功能等同于通用 SDK 或审计接口。
- [运行时与编排](resources/runtime-and-orchestration.md)剩余六个 Agent Harness（Qwen Code、Kimi Code CLI、CodeBuddy Code、ZCode、TraeCode CLI、Muse Code）新增 12 项官方证据，覆盖会话、消息事件与人工确认；标注 CLI 2.0 套餐范围与源码构建差异。
- [运行时与编排](resources/runtime-and-orchestration.md)的 Pi、Codex、Claude Agent SDK、OpenCode、Gemini CLI 与 GitHub Copilot SDK 新增 13 项官方能力证据，复用会话状态、执行事件与人工确认三个维度，明确会话历史与工作文件状态、实时事件与持久审计的区别；同步 Copilot SDK 的当前官方仓库地址。
- 阿里云 AgentCore、OpenAI Agents API 与 Claude Managed Agents 新增 4 个能力维度、12 项一手证据，区分托管 Harness、工作空间治理、自有执行环境及完整服务自托管；部署与调度主题全部 13 个项目均具备能力记录。
- [部署与调度](resources/deployment-and-scheduling.md)六个自带代码托管平台新增 5 个能力维度、18 项官方证据，区分会话亲和、文件和应用状态、运行时身份以及应用版本管理，并标注相关预览功能。
- [部署与调度](resources/deployment-and-scheduling.md)的 Agent Sandbox、Google AX、KEDA、Ray Serve 建立 10 项能力证据，新增 5 个部署调度维度并复用环境管理标签；覆盖声明式工作负载、事件与服务容量等职责。
- [工具与协议](resources/tools-and-protocols.md)两个项目新增 5 个能力维度并复用人工介入维度，形成 7 项官方证据，补充协议、工具集成与专用工具服务的职责边界。
- [沙箱与执行环境](resources/sandbox-and-execution.md)全部 10 个项目新增 9 个能力维度、22 项一手证据，区分执行隔离、资源与出站控制、环境管理、文件持久化、执行状态与浏览器观测。
- [资源库](https://blog.kingwen.cn/awesome-agentic-infra/resources/?capability=policy-decision)筛选已核验能力后，匹配资源卡片直接显示该能力的适用范围与官方依据；移除筛选后恢复紧凑列表。
- [安全与治理](resources/security-and-governance.md)四个项目新增 7 个能力维度、9 项一手证据，区分工作负载身份、授权决策、策略验证、审计日志及交互和工具调用检查。
- [推理与模型服务](resources/inference-and-model-serving.md)四个项目新增 7 个能力维度、9 项官方证据；区分模型网关、执行引擎与分布式服务编排，将 Dynamo 的主要角色校正为分布式推理服务编排。
- [资源库](https://blog.kingwen.cn/awesome-agentic-infra/resources/)按能力职责分组筛选项，保持链接参数不变；[同类方案对比](https://blog.kingwen.cn/awesome-agentic-infra/compare/)展示已记录项目状态、官方依据及独立核验日期，避免把历史项目与当前版本混淆。
- [运行时与编排](resources/runtime-and-orchestration.md)的 8 个开发框架和 Temporal 工作流引擎建立 6 个能力维度、20 项证据记录，区分工作流、会话、实例状态与人工介入；Strands SDK 介绍补齐官方 Rust 文档信息。
- [记忆与上下文](resources/memory-and-context.md)四个项目新增 7 个受控能力维度、10 项一手证据记录，区分记忆提取、范围划分、上下文检索、时序图、记忆版本与索引；资源库和对比页自动显示已记录项目覆盖率。
- 可观测性与评估主题试点结构化能力：Langfuse、Phoenix 和 OpenLLMetry 的 8 项能力记录均附官方资料与适用范围，接入[资源库筛选](https://blog.kingwen.cn/awesome-agentic-infra/resources/?capability=trace-analysis)及详情页、同类方案对比；未收录的能力不视为不支持。
- 新增 [同类方案对比](https://blog.kingwen.cn/awesome-agentic-infra/compare/)，基于资源元数据按主要角色展示定位、交付方式、许可及最近核验日期；资源详情页提供同类资源入口，不引入质量排名。
- 新增 [Agentic Infra 参考架构](notes/agentic-infra-reference-architecture.md)，以文档问答、受控表格处理、长任务为例，串联八个主题的组件职责、概念区别及选型路径。
- [首页](https://blog.kingwen.cn/awesome-agentic-infra/)增加专题全景快捷入口，新导览自动加入列表；导览页底部按关联主题返回资源目录，并增加首页、导览目录、搜索与主题导航的一致性验证。
- 新增 [Observability & Evaluation 全景](notes/observability-evaluation-landscape.md)，比较语义约定、插桩与观测平台，结合研究基准说明任务成功率、一致性及实验反馈流程。
- 新增 [Managed Agent Runtime 全景](notes/managed-agent-runtime-landscape.md)，按自带代码、托管 Harness 与自托管方式说明职责边界，比较国内外代表平台、会话恢复和上线验收问题。
- 新增 [Memory & Context 全景](notes/memory-context-landscape.md)，区分上下文窗口、会话与任务状态、长期记忆、知识检索及 KV cache，比较 Mem0、Graphiti、Letta Code 和 LlamaIndex OSS，补充记忆生命周期和评估问题。
- 新增 [Sandbox & Execution 全景](notes/sandbox-execution-landscape.md)，整理隔离底座、执行编排与服务、环境生命周期和状态管理，提供按任务需求查阅的方案对比及验证问题。
- 完成[安全与治理](resources/security-and-governance.md)主题复核及方案定位导读，更新 Cedar 授权诊断、NeMo Guardrails 运行引擎、OPA Agent 工具授权指南、SPIRE 身份互信和 OWASP 防护资料入口。至此，全库 76 条资源均具备内容核验记录。
- 完成[推理与模型服务](resources/inference-and-model-serving.md)主题复核，补充 Dynamo Sidecar 后端、LiteLLM 网关与 SDK 分发变化、SGLang 会话感知 KV 缓存和 vLLM 工具调用约束，校订兼容性及许可入口。
- 完成[部署与调度](resources/deployment-and-scheduling.md)主题全部资源复核及方案定位导读，修正 Google AX 控制面 PostgreSQL 架构，补充 Agent Sandbox v1beta1 与快照范围、KEDA Temporal Scaler、Ray Serve 及官方 Agent 部署教程。
- 复核四个国内托管运行平台：补充阿里云 AgentCore 的 Workspace 存储与发布治理、AgentRun 的伸缩和模型代理、腾讯云 Agent Runtime 的 Beta 地域及配置边界，更新火山引擎 AgentKit Runtime 的生态组件与文档入口。
- 更新 [Amazon Bedrock AgentCore Runtime](resources/items/amazon-bedrock-agentcore-runtime.md) 的 microVM V2 快照启动与会话存储边界、[Google Cloud Agent Runtime](resources/items/google-cloud-agent-runtime.md) 的长任务和反馈服务，以及 [Foundry Hosted Agents](resources/items/microsoft-foundry-hosted-agents.md) 的状态存储、会话与启动快照区别。
- 完成[工具与协议](resources/tools-and-protocols.md)主题复核：更新 Composio 会话文档入口、会话策略与授权范围说明，补充 Playwright MCP 和 CLI/Skills 的定位差异及安全边界。
- 完成[可观测性与评估](resources/observability-and-evaluation.md)主题复核和方案定位导读，更新 Langfuse v4 数据模型及 Beta 扩展能力、OpenLLMetry 与遥测规范的关系、Phoenix PXI 辅助分析与独立许可边界。
- 完成[运行时与编排](resources/runtime-and-orchestration.md)主题剩余五个项目的复核：补充 Cloudflare Agents 的 Harness 分层与模块迁移、Google ADK 2.0 图工作流语言支持、AgentScope 上下文管理、VeADK 飞书渠道和多实例会话存储，以及 Paperclip 的连接权限与预算层级。
- 更新 [AutoGen](resources/items/autogen.md) 原仓库归档状态与迁移建议，补充 [Microsoft Agent Framework](resources/items/microsoft-agent-framework.md) 的 Harness Agent 与 Go SDK 预览、[LangGraph](resources/items/langgraph.md) 的生态分层和 v1 迁移提示、[Temporal](resources/items/temporal.md) 的 AI Cookbook。
- 新增 [Cloudflare Sandboxes](resources/items/cloudflare-sandboxes.md) 与 [AWS Lambda MicroVMs](resources/items/aws-lambda-microvms.md) 介绍，补充基于 Durable Objects 的沙箱管理和无服务器微虚拟机执行环境。
- 完成[沙箱与执行环境](resources/sandbox-and-execution.md)主题复核，更新 [Daytona](resources/items/daytona.md) 的 v2 文档和原仓库归档状态、[E2B](resources/items/e2b.md) 的 Embed 自托管与快照能力、[gVisor](resources/items/gvisor.md) 的 CNCF 项目状态，并完善 Cube Sandbox、Docker Sandboxes 等介绍。
- 新增 [OpenAI Agents API](resources/items/openai-agents-api.md) 与 [Claude Managed Agents](resources/items/claude-managed-agents.md) 的完整介绍，补充托管 Harness、会话、执行环境与服务自托管的差异，并同步 [Runtime 全景](notes/agent-runtime-landscape.md#云厂商产品)。
- 复核五篇论文的官方来源，更新 [DeltaBox](resources/items/deltabox.md) 的正式论文题名及 ATC 2026 最佳论文奖信息，并将 [τ-bench](resources/items/tau-bench.md) 的发表信息更新为 ICLR 2025。
- 完成[记忆与上下文](resources/memory-and-context.md)主题的资源复核，更新 [Letta Code](resources/items/letta-letta-code.md) 的 MemFS 记忆组织方式、[Graphiti](resources/items/graphiti.md) 与 Zep 的产品边界及 [Mem0](resources/items/mem0.md) 的自托管说明，重新核对 [LlamaIndex OSS](resources/items/llamaindex-oss.md) 的项目状态。
- [资源详情](resources/items/codex.md)新增最近内容核验日期；未记录核验的介绍明确显示“尚未记录”，与项目状态的单独核验日期区分。

## 2026-09-30

- 新增 [OpenAI Dots](resources/items/openai-dots.md) 与腾讯 [LightVela](resources/items/lightvela.md) 的完整介绍，与 Muse、Cue 一同归入“运行时与编排”的 Agent 产品分组，并补充到 [Runtime 全景](notes/agent-runtime-landscape.md#通用与个人-agent-产品)。
- [信息源](SOURCES.md#产品与版本更新)加入 LightVela 官方更新日志，便于持续跟进产品变化。

## 2026-09-29

- [Runtime 全景](notes/agent-runtime-landscape.md#通用与个人-agent-产品)新增“通用与个人 Agent 产品”分组，收录 [Meta Muse](resources/items/meta-muse.md) 与 [Manus Cue](resources/items/manus-cue.md) 的完整介绍；在运行时主题与资源库中区分产品层、Agent Harness 和运行平台。
- 新增 [Muse Code](resources/items/muse-code.md) 介绍，归入 Agent Harness，补充编程执行、会话管理与程序化接入入口。
- [信息源](SOURCES.md#常读)的常读清单加入 Manus 官方博客，持续关注产品发布与 Agent 工程实践。

## 2026-09-28

- 新增一级导航[信息源](SOURCES.md)，直接浏览常读网址及工程博客、产品更新、研究与社区入口；名称直达原站，全站搜索同步支持查找信息源。
- 在[运行时与编排](resources/runtime-and-orchestration.md)新增 Agent Harness 分类及 11 篇项目介绍，覆盖 Pi、Codex、Claude Agent SDK、OpenCode、Gemini CLI、GitHub Copilot SDK，以及 Qwen Code、Kimi Code CLI、CodeBuddy Code、[ZCode](resources/items/zcode.md) 和 TraeCode CLI；[Runtime 全景](notes/agent-runtime-landscape.md#agent-harness-与-coding-agent)同步汇总各方案定位与接入方式。
- 完善 [Strands Agents（Harness SDK）](resources/items/strands-agents.md) 介绍，区分可组合的 SDK 与预装配 Harness，补充上下文、会话和运行控制说明；同步 [Runtime 全景](notes/agent-runtime-landscape.md)中的名称与定位。
- 在[首页](https://blog.kingwen.cn/awesome-agentic-infra/)直接展示[领域导览](notes/agentic-infra-overview.md)与 [Runtime 全景](notes/agent-runtime-landscape.md)，主导航和文章侧栏提供[资源导览](notes/README.md)入口。
- 主题导航直接进入[运行时与编排](resources/runtime-and-orchestration.md)，通过侧栏切换主题；精简范围介绍，首页提供“按主题浏览”入口，手机菜单显示当前主题。
- 更新日志按天合并为要点清单，首页展示最近三个日期的重点内容，[RSS](https://blog.kingwen.cn/awesome-agentic-infra/feed.xml) 同步按天提供更新。

## 2026-09-27

- 补齐各主题项目与平台的站内介绍，主题清单按资源角色组织；从[资源库](https://blog.kingwen.cn/awesome-agentic-infra/resources/)可查阅方案定位、核心能力、工作方式与接入资料。
- 新增 [Docker Engine](resources/items/docker-engine.md)、[Docker Sandboxes](resources/items/docker-sandboxes.md)、[Cube Sandbox](resources/items/cube-sandbox.md) 介绍与 [DeltaBox](resources/sandbox-and-execution.md#resource-deltabox) 论文，丰富沙箱执行及环境状态管理资料，并补充 DeltaBox 的 ATC26 接收来源。
- 新增 [MCP](resources/items/mcp.md)、[A2A](resources/items/a2a.md) 和 [OpenTelemetry GenAI](resources/items/opentelemetry-genai-semantic-conventions.md) 规范导读，介绍用途、关键概念与相关实现。
- 根据官方资料补充 [AutoGen](resources/items/autogen.md) 的维护模式、[Daytona](resources/items/daytona.md) 的仓库迁移，以及[腾讯云 Agent Runtime](resources/items/tencent-cloud-agent-runtime.md) 弹性部署的 Beta 状态。
- 更新[领域导览](notes/agentic-infra-overview.md)与 [Runtime 全景](notes/agent-runtime-landscape.md)，明确领域关系和方案分类，并连接对应项目介绍；各主题简介聚焦项目定位、能力与交付形态。
- 为聚焦资源发现与基本介绍，移除《任务失败后如何恢复：检查点、重试与外部副作用》，同步清理相关入口；现有框架和平台的汇总保留在 [Runtime 全景](notes/agent-runtime-landscape.md)。
- [资源库](https://blog.kingwen.cn/awesome-agentic-infra/resources/)增加组件角色与交付方式筛选，搜索支持中文别名和能力关键词；从介绍页返回时保留筛选和阅读位置，手机端支持收起筛选面板。
- 精简[仓库首页](https://github.com/aweng126/awesome-agentic-infra/blob/main/README.md)，集中展示项目定位、阅读入口、中文主题导航与网站截图；网站首页同步突出项目介绍和资源数量。
- 新增 [RSS 订阅](https://blog.kingwen.cn/awesome-agentic-infra/feed.xml)、站点地图与分享图片，并增加每周外链巡检和内容复核报告。

## 2026-09-26

- 首次整理 40 项基础设施资源，提供简介与一手来源；发布[领域导览](notes/agentic-infra-overview.md)，区分 Agentic、Serving 与 Training 的职责，按七个主要主题及关联模型服务组织[资源目录](README.md#topics)。
- 新增 [Agent Runtime 全景](notes/agent-runtime-landscape.md)，汇总开源框架、运行平台和云厂商产品；收录 [Paperclip](resources/items/paperclip.md) 与 [Google AX](resources/items/google-ax.md)，补充组织协作和开源运行平台分类。
- [在线站点](https://blog.kingwen.cn/awesome-agentic-infra/)上线，提供主题浏览、资源搜索与筛选、深浅色切换、导览阅读和更新日志；首页展示三类基础设施的关系图。
- [资源库](https://blog.kingwen.cn/awesome-agentic-infra/resources/)采用紧凑资料列表，主题数量随搜索和类型筛选同步变化；为条目增加固定定位链接，例如 [LangGraph](resources/runtime-and-orchestration.md#resource-langgraph)。
- 精简[仓库首页](https://github.com/aweng126/awesome-agentic-infra/blob/main/README.md)和主题索引，移除重复的目录说明、相关主题列表与统一整理提示；[贡献指南](CONTRIBUTING.md)聚焦资源补充、事实修正和链接完善。
- 发布《任务失败后如何恢复：检查点、重试与外部副作用》，介绍任务恢复机制；该文章已于 2026-09-27 移除。
