# 行业动态

追踪 Agent 基础设施的官方发布与工程实践。展开复测建议，查看受影响的团队和验证方法。

## 2026-12-30

- [Qwen Code 0.35.0 支持在回复中途立即发送更正](https://github.com/QwenLM/qwen-code/releases/tag/v0.35.0) · 2026-12-30 · [运行时与编排](resources/runtime-and-orchestration.md) — 托管网页终端的 Send now 可以提前送入排队消息。模型仍在输出、尚未发出工具请求且还有推理轮次时，执行器可以中断当前输出。一旦工具请求已发出，就让这批工具先执行完。
  - **影响范围** 在网页终端追加参数、调整代码任务范围的开发者
  - **复测建议** 在“只读第 3 版”这条更正到达前后分别触发一次只读查询。记录模型流何时结束、实际读取的版本，以及下一轮收到的消息顺序。
  - [Qwen Code](resources/items/qwen-code.md)
- [vLLM-Omni 首批 Cloud TPU 后端覆盖哪些图像和视频模型](https://vllm.ai/blog/2026-12-30-vllm-omni-torchtpu) · 2026-12-30 · [推理与模型服务](resources/inference-and-model-serving.md) — vllm-omni-torchtpu 0.34.0 在 TPU v7x 验证了 FLUX、Qwen-Image、Wan 和 LTX-2 的扩散阶段。Wan 2.1 文生视频 1.3B 版在每次合并请求和夜间都测，14B 版只列在夜间测试中。语音支持仍在计划里。
  - **影响范围** 为多模态服务选择设备、模型权重和回归样本的团队
  - **复测建议** 按权重版本、分辨率、帧数和步数分组，分开记录首次请求与预热后的生成耗时。换分辨率后重新预热，核对输出质量。
  - [vLLM-Omni](resources/items/vllm-omni.md)
- [MiniCPM-o 5.5 在继续听用户说话时就能发起工具调用](https://vllm.ai/blog/2026-12-29-minicpm-o-5-5) · 2026-12-29 · [工具与协议](resources/tools-and-protocols.md) — 在 vLLM-Omni 的双工示例中，模型可以不先出声就请求工具。客户端独立接收函数调用，按调用编号交回结果，另行报告音频播放进度。
  - **影响范围** 开发语音客服、实时助手和异步工具客户端的团队
  - **复测建议** 连续查询两笔测试订单，让第二笔先返回。取消一次旧查询再送回迟到结果，最后在播放中途断线。分别核对订单归属、失效结果和实际播放位置。
  - [vLLM-Omni](resources/items/vllm-omni.md)
- [Qwen Code 0.34.0 可按事件回看 Inbox 的处理决定](https://github.com/QwenLM/qwen-code/releases/tag/v0.34.0) · 2026-12-29 · [可观测性与评估](resources/observability-and-evaluation.md) — 同一个拉取请求会陆续产生多次事件。现在可以从一次事件追到当时的决定、执行结果和相关会话，复盘时能分清旧提交的结论与新提交的状态。
  - **影响范围** 用 Event Inbox 跟进代码评审和持续集成的团队
  - **复测建议** 让第一版测试晚于第二版结束，第二版故意保留一处失败。重启后按事件编号分别找回两条记录，检查第一版通过有没有掩盖第二版失败。
  - [Qwen Code](resources/items/qwen-code.md)
- [无人值守的编码任务如何通过网关调用 Bedrock](https://aws.amazon.com/blogs/machine-learning/no-human-no-browser-no-problem-governed-model-access-with-amazon-bedrock-agentcore/) · 2026-12-29 · [安全与治理](resources/security-and-governance.md) — AWS 的 Claude Code 示例让 AgentCore Identity 代机器客户端获取短期令牌。网关校验客户端与权限范围，再用自己的角色调用模型。运行程序无需等待人工登录，执行角色也不必直接具备模型调用权限。
  - **影响范围** 在持续集成或定时作业中运行编码助手的平台团队
  - **复测建议** 用只获准访问模型的测试任务生成草稿。逐段核对令牌签发、网关判定与模型调用记录，再检查业务系统是否仍要求独立的提交授权。
  - [Amazon Bedrock AgentCore Runtime](resources/items/amazon-bedrock-agentcore-runtime.md)
- [LangChain 按任务交付和代码合并分别核算编码成本](https://www.langchain.com/blog/engineering-leaders-roi) · 2026-12-29 · [可观测性与评估](resources/observability-and-evaluation.md) — 一次排查可能留下可复现的故障记录，最终无需改代码。LangChain 团队将使用费用关联到工作类型和合并结果，用不同的验收口径解释哪些支出产生了成果。
  - **影响范围** 评估编码助手效果和预算的工程负责人
  - **复测建议** 抽取同一周已结束的修复与调查任务，先按任务编号合并重试费用，再按合并记录或复现材料独立验收。将待评审任务单列，比较两组单位成本。
- [MAGI-2 的一次视频生成对照中，显存降幅大于耗时降幅](https://vllm.ai/blog/2026-12-29-magi2-day0) · 2026-12-29 · [推理与模型服务](resources/inference-and-model-serving.md) — vLLM-Omni 团队在 8 张 B300 上生成同一段 10 秒视频。FlashInfer 路由专家由 BF16 换成 NVFP4，峰值显存分配从 173.42 降至 89.41 GiB，耗时从 113.36 降至 111.58 秒。各配置只计时一次。
  - **影响范围** 在固定显存预算下部署视频生成模型的团队
  - **复测建议** 保持权重、提示、随机种子和帧数一致，交替重复两种配置。若希望利用空余显存提高并发，加入第二个请求，另测等待时间、峰值和成片质量。
  - [vLLM-Omni](resources/items/vllm-omni.md)
- [Amazon Bedrock 推出托管 OpenAI Codex 执行循环的预览服务](https://aws.amazon.com/blogs/machine-learning/introducing-amazon-bedrock-managed-agents-for-openai-preview/) · 2026-12-28 · [部署与调度](resources/deployment-and-scheduling.md) — Bedrock Managed Agents for OpenAI 负责运行 Codex 循环并保存会话。命令和文件操作可交给 AgentCore Runtime 或自管环境。即便不配置命令环境，仍可通过 Gateway 调用远端 MCP 工具。
  - **影响范围** 在 AWS 内接入托管 Agent、需要交接文件与工具权限的团队
  - **复测建议** 在测试会话生成两版报表，中途断线再接手。检查会话记录能否读回、工具取得哪版数据、约定交付位置能否读到新文件。
  - [Amazon Bedrock Managed Agents for OpenAI](resources/items/amazon-bedrock-managed-agents-openai.md)
  - [Amazon Bedrock AgentCore Runtime](resources/items/amazon-bedrock-agentcore-runtime.md)
  - [Codex（Agent Harness）](resources/items/codex.md)
  - [OpenAI Agents API](resources/items/openai-agents-api.md)
- [vLLM-Router 为工具返回后的下一轮推理预留名额](https://vllm.ai/blog/2026-12-28-vllm-router-agent-aware-scheduling) · 2026-12-28 · [推理与模型服务](resources/inference-and-model-serving.md) — 在 16 张 H20-3e、128 个并发会话且预填充与解码部署在一起的回放中，实验构建和 0.1.15 的前缀命中率都约为 95%。实验构建按任务跨轮调度，首个词元平均早到 5.58 秒，整条模型请求平均只缩短 1.21 秒。
  - **影响范围** 多个模型副本同时服务新任务和多轮工具调用的推理团队
  - **复测建议** 保持请求到达顺序和工具耗时一致，分别统计新任务、返回任务的排队时间。再看首个词元之后的等待和整批任务的完成时间。
  - [vLLM-Router](resources/items/vllm-router.md)
  - [vLLM](resources/items/vllm.md)
  - [Dynamo](resources/items/dynamo.md)
- [WEX 用共享 MCP 网关区分本人、受托应用和机器身份](https://aws.amazon.com/blogs/machine-learning/how-wex-built-a-shared-identity-aware-mcp-gateway-for-people-and-agents-with-amazon-bedrock-agentcore/) · 2026-12-28 · [安全与治理](resources/security-and-governance.md) — 入口用 Okta 核验调用者，访问 Jira 等下游服务时另取适用的凭据。团队先用 Cedar 记录策略会怎样判断，再逐个服务启用强制执行。
  - **影响范围** 让多支团队共用企业工具、需要复核操作归属的平台维护者
  - **复测建议** 在测试项目用两个权限不同的账户查单。把入口身份、下游操作人和策略模式对起来，核对预期拒绝的请求是否实际转发。
  - [Model Context Protocol (MCP)](resources/items/mcp.md)
  - [Cedar](resources/items/cedar.md)
- [Qwen Code 0.33.1 把反复改派的经验整理为技能草稿](https://github.com/QwenLM/qwen-code/releases/tag/v0.33.1) · 2026-12-28 · [记忆与上下文](resources/memory-and-context.md) — 多个代码评审任务被转到已有会话后，Inbox 可据此生成工作区技能草稿，供预览和下载。后续 0.35.0 提供了有条件的本地安装和回滚，安装前仍需确认。
  - **影响范围** 在项目内复用任务分派经验和维护工作区技能的团队
  - **复测建议** 在测试副本中只下载草稿，先确认工作区没有自动安装。再用支持受控安装的版本写入，手工修改文件后检查默认回滚是否保留人的改动。
  - [Qwen Code](resources/items/qwen-code.md)
- [AWS 建议把模型退役演练细化到每个区域](https://aws.amazon.com/blogs/machine-learning/design-for-fast-changing-models-managing-foundation-model-end-of-life-on-amazon-bedrock/) · 2026-12-28 · [部署与调度](resources/deployment-and-scheduling.md) — Bedrock 迁移案例按应用、模型版本和区域盘点依赖。旧模型进入 Legacy 后仍有可能接受调用，替代模型在各个区域的可用性和工具调用结果则需要提前验证。
  - **影响范围** 在多个区域部署服务、受数据驻留要求约束的团队
  - **复测建议** 分别在各地回放同一组脱敏样例，比较币种、工具参数、耗时和重试费用。禁用测试环境中的旧路径，确认回退方案不会再请求已退役版本。
- [vLLM Ascend 复盘如何移除一处视觉模型补丁](https://vllm.ai/blog/2026-12-28-vllm-ascend-hardware-plugin) · 2026-12-28 · [推理与模型服务](resources/inference-and-model-serving.md) — 早期为适配图像位置编码，Ascend 后端需要替换整段视觉注意力计算。上游开放更细的算子接口后，多个模型得以复用同一个设备实现，团队也移除了这处临时补丁。
  - **影响范围** 维护设备插件、升级多模态推理服务的开发者
  - **复测建议** 锁定引擎、插件与硬件软件栈的配套版本。分别用纯文本和图文样本检查实际加载的算子、输出与预热耗时，确认测试覆盖发生变化的图像路径。
  - [vLLM](resources/items/vllm.md)

## 2026-12-24

- [Cloudflare 把分词和图片编码拆出后，首个词元有快有慢](https://blog.cloudflare.com/tepd-disaggregation/) · 2026-12-23 · [推理与模型服务](resources/inference-and-model-serving.md) — 在 Cloudflare 的多页文档问答测试中，加入独立分词和视觉编码服务、GPU 从 12 张增至 16 张后，32 并发下首个词元时间的第 90 百分位从 3.16 秒降到 0.49 秒。另一组百万词元的纯文本测试只拆分词，中位数反而从 1.01 秒升到 1.43 秒。两组负载和资源不同。
  - **影响范围** 同时服务图文问答和长文本的推理平台团队
  - **复测建议** 固定并发、输入模板和输出长度。先重放相同的扫描件，再只替换末页。记录实际编码页数、传输耗时和首个词元时间，另列新增实例数。纯文本用相同的请求速率单独复测。
  - [vLLM](resources/items/vllm.md)
- [Kimi Code CLI 2.11.0 合并后台任务的等待与输出读取](https://github.com/MoonshotAI/kimi-code/releases/tag/%40moonshot-ai%2Fkimi-code%402.11.0) · 2026-12-23 · [运行时与编排](resources/runtime-and-orchestration.md) — 新会话用 TaskOutput 等待和读取。按任务编号查询时默认立即返回，指定正数最多等 1,500 秒。到时或收到用户追加指示可以结束这次等待，任务本身仍可能运行。恢复旧会话时要核对原有工具集。
  - **影响范围** 把后台测试接入编辑器、命令行或任务面板的团队
  - **复测建议** 让同一任务分三次打印进度。第一次等待到时后，按原任务号再读，区分新增输出和重复展示的上下文。核对最终退出码和文件，确认面板没有重复发起测试。
  - [Kimi Code CLI](resources/items/kimi-code.md)
- [AWS 演示 AgentCore 网关怎样处理第三方内容检查失败](https://aws.amazon.com/blogs/machine-learning/bring-third-party-guardrails-to-your-ai-agents-in-amazon-bedrock-agentcore/) · 2026-12-23 · [安全与治理](resources/security-and-governance.md) — 命中策略指定的动作和数据路径时，选中的内容会同步发送给第三方检测服务。AgentCore Policy 根据返回结果执行 Cedar 规则。检查超时也会导致请求被拒绝，单看拒绝次数分不清内容违规与服务故障。
  - **影响范围** 在网关后部署客服助手、接入外部检测服务的团队
  - **复测建议** 固定有权限的测试身份，用合成输入分别模拟正常放行、命中规则和检测超时。对照检测耗时、策略决定与后端接收记录，核对送往外部的字段是否符合预期。
  - [Amazon Bedrock AgentCore Runtime](resources/items/amazon-bedrock-agentcore-runtime.md)
  - [Cedar](resources/items/cedar.md)
- [Sakana AI 在聊天和独立 API 请求之间采用两种沙箱生命周期](https://e2b.dev/customers/sakana-ai) · 2026-12-23 · [沙箱与执行环境](resources/sandbox-and-execution.md) — 据 E2B 客户案例，Sakana Chat 在回合之间暂停沙箱，下轮优先恢复，原环境不可用时另建。Namazu API 为每次请求单独创建沙箱，响应结束就关闭。模板里预装了相同依赖，下一次请求能读到的文件却可能不同。
  - **影响范围** 让用户多轮修改图表，或把交互功能迁移到批处理接口的团队
  - **复测建议** 用一张带标记的表生成图，再要求只换颜色。分别从原对话和独立请求发起第二步，核对环境编号、原表标记和新图中的数据。
  - [E2B](resources/items/e2b.md)
- [vLLM 为 GLM-5.4 把 78 层权重映射到 106 次解码层计算](https://vllm.ai/blog/2026-12-23-glm54-day0) · 2026-12-23 · [推理与模型服务](resources/inference-and-model-serving.md) — 解码器中间的 28 层要算两遍。第二轮复用权重和第一轮选中的历史位置，同时保留自己最近 128 个词元的缓存。第二轮的窗口大小只描述其中一部分状态。
  - **影响范围** 按权重规模估算推理显存、并发和生成延迟的团队
  - **复测建议** 固定模型、设备与精度，先看加载权重后的占用，再改变输入长度和并发。记录剩余缓存块、等待时间与逐词元生成间隔，检查实际瓶颈。
  - [vLLM](resources/items/vllm.md)
- [Qwen Code 0.31.0 调整 AUTO 模式下的工作区外读取](https://github.com/QwenLM/qwen-code/releases/tag/v0.31.0) · 2026-12-22 · [运行时与编排](resources/runtime-and-orchestration.md) — 当读取目标在活动工作区之外，又不属于内置允许目录，也没有显式放行规则时，交互模式需要当次确认，非交互作业会拒绝。接入 TypeScript SDK 时还要核对它实际携带的 CLI 版本。
  - **影响范围** 本地调试与持续集成共用一套测试日志的团队
  - **复测建议** 用两份无敏感内容的模拟日志，一份放在工作区内，另一份放在不属于默认允许范围的演示目录。保持规则一致，对照两种运行方式下的提示与实际读取结果。
  - [Qwen Code](resources/items/qwen-code.md)
- [Claude Code 2.1.354 修复后台子任务回报前命令行提前退出的问题](https://github.com/anthropics/claude-code/releases/tag/v2.1.354) · 2026-12-21 · [运行时与编排](resources/runtime-and-orchestration.md) — 在非交互运行中，后台命令结束等事件可能让主进程在子任务回报前退出。本版修复了其中几种时序问题。排查结果丢失时，先查回报有没有到达，再核对程序保存了哪一轮的回答。
  - **影响范围** 从 claude -p 读取检查清单、汇总多个后台任务结果的团队
  - **复测建议** 让一个后台命令先结束，另一个子任务稍后交付带编号的结果。分开记录命令结束、结果到达和进程退出时间，再检查 JSON 中的早期回答与最终输出。
  - [Claude Agent SDK（Claude Code）](resources/items/claude-agent-sdk.md)
- [LangChain 反查评估分数，发现空回答也通过了简洁性检查](https://www.langchain.com/blog/machine-learning-eval-scores) · 2026-12-21 · [可观测性与评估](resources/observability-and-evaluation.md) — 团队用已有执行记录预测评分器的判断，再回看影响分数的特征。在文档助手样本里，因错误而没有答案的记录几乎全通过了简洁性检查。这个结果揭示了评分规则的盲点。
  - **影响范围** 用自动评分器做版本比较或上线验收的团队
  - **复测建议** 在固定样本里加入无正文、只有错误提示和简短但漏页的输出。分别统计按时交付率、已交付结果的简洁度，以及全部请求中拿到合格答案的比例。
- [LangChain 演示如何在整理长期记忆时保留新更正](https://www.langchain.com/blog/patterns-for-building-persistent-agents) · 2026-12-19 · [记忆与上下文](resources/memory-and-context.md) — 在 LangSmith Managed Agents 示例中，助手先记下带日期和来源的简短笔记，后台再把稳定内容写入主题文件。每条笔记确认保存后才移除。尚未解决的矛盾与处理期间新写入的内容留待核对。
  - **影响范围** 跨会话保存用户偏好、定期合并摘要的团队
  - **复测建议** 后台读完旧地址后，换个会话追加下周生效的新地址。在保存后、清理前打断任务再重跑，检查旧笔记是否重复、新记录是否还在，以及两个日期的查询各自返回什么。
- [Agent Sandbox 1.0.15 可在回收沙箱时保留持久卷声明](https://github.com/kubernetes-sigs/agent-sandbox/releases/tag/v1.0.15) · 2026-12-17 · [部署与调度](resources/deployment-and-scheduling.md) — Sandbox 和 SandboxTemplate 可为按卷模板创建的持久卷声明指定删除策略。默认随沙箱删除，选用 Retain 可保留声明。底层卷的回收、文件能否重新挂载和进程能否继续，仍需分别核对。
  - **影响范围** 使用 Kubernetes 模板创建执行环境、希望回收计算资源后继续使用文件的团队
  - **复测建议** 在测试集群用两种策略创建临时沙箱，分别在挂载目录写入标记。回收后先查声明与卷的状态，再挂载保留的卷读回标记。单独记录进程状态与任务进度的来源。
  - [Agent Sandbox](resources/items/agent-sandbox.md)
- [MCP 官方 Swift SDK 1.0 达到 Tier 1，接入仍要核对传输方式](https://blog.modelcontextprotocol.io/posts/swift-sdk-tier-1/) · 2026-12-17 · [工具与协议](resources/tools-and-protocols.md) — 官方说明覆盖 2026-07-28 版非实验性规范，旧版客户端可使用标准输入输出或 Streamable HTTP。更早的 HTTP+SSE 传输不在支持范围，工具参数仍需由处理函数校验。
  - **影响范围** 同时维护新旧协议客户端、用 Swift 接入现有工具服务的团队
  - **复测建议** 拿同一个只读查询让两版客户端各跑一次，再加入需要追问日期和缺少必填字段的情况。按版本核对首条消息、补充输入的方式与工具实际收到的参数。
  - [Model Context Protocol (MCP)](resources/items/mcp.md)

## 2026-12-14

- [Qwen Code 0.30.0 支持为本地子会话单独检出工作树](https://github.com/QwenLM/qwen-code/releases/tag/v0.30.0) · 2026-12-13 · [运行时与编排](resources/runtime-and-orchestration.md) — 启用这一选项时，新工作树从父会话已提交的 HEAD 开始，尚未提交的补丁需要另行交接。同一版的 qwen serve 还把活跃会话分配到多个 ACP 子进程，默认每个子进程容纳 8 个会话。
  - **影响范围** 让多个子会话并行改代码或独立复核补丁的团队
  - **复测建议** 在临时仓库里准备已提交、已暂存和仍在编辑的三份文件内容。让新子会话读出自己的工作目录、提交号和文件内容，再检查它实际测试的是哪一版。独立检出只验证文件基线，进程隔离需另测。
  - [Qwen Code](resources/items/qwen-code.md)
- [Expedia 把同一套评估函数用于本地、提交检查与线上抽样](https://www.langchain.com/blog/evaluation-of-agentic-products-powered-by-langsmith-at-expedia-group) · 2026-12-11 · [可观测性与评估](resources/observability-and-evaluation.md) — 各团队根据产品选择评估标准，约定统一的输入、输出和评分说明。该团队使用 LangSmith 管理数据集、实验和反馈。需要模型判断时，模型负责标注，计数交给代码，便于复查分数从何而来。
  - **影响范围** 同时修改应用逻辑、评分规则或评估数据集的团队
  - **复测建议** 保存相同样例在新旧应用中的原始输出。两组输出各用两版规则评分，逐条核对改判原因。线上抽样还要写清样本来源和分母。
- [Agent Sandbox 1.0.14 调整服务选择器，旧版快照客户端需先升级](https://github.com/kubernetes-sigs/agent-sandbox/releases/tag/v1.0.14) · 2026-12-10 · [部署与调度](resources/deployment-and-scheduling.md) — 控制器管理的 Service 改按沙箱 UID 选择 Pod，沙箱状态选择器同时包含名称哈希和 UID。使用 GKE 快照的旧版 Python 客户端可能无法解析两个条件，官方要求先升到 1.0.0 或更高版本。
  - **影响范围** 使用 GKE 快照、缓存选择器或自行解析沙箱状态的 Kubernetes 平台团队
  - **复测建议** 在测试集群留一份升级前的环境记录。按官方顺序升级并刷新客户端缓存，分别检查原环境重连、新环境创建和一次快照恢复。三次都读回各自的标记文件。
  - [Agent Sandbox](resources/items/agent-sandbox.md)
- [vLLM 展示同一轮计算如何验证草稿并起草下一组词元](https://vllm.ai/blog/2026-12-10-zaya1.5-8b-diffusion) · 2026-12-10 · [推理与模型服务](resources/inference-and-model-serving.md) — 在 ZAYA1.5-8B-Diffusion 的实现中，同一套模型权重既核对当前候选，也起草下一组 7 个词元。实际输出要看有多少候选连续通过验证，不能按草稿长度推算加速倍数。
  - **影响范围** 评估长输出、代码生成和多步工具任务解码开销的推理服务团队
  - **复测建议** 在相同模型与设备上固定输入和采样条件，记录每轮接受的候选数、最终输出数与这一轮耗时。把生成耗时和工具等待分列，最后用相同任务集独立验收。
  - [vLLM](resources/items/vllm.md)
- [E2B 指南说明自动暂停后如何确认进程是否保留](https://e2b.dev/resources/which-sandbox-can-pause-and-resume-a-coding-agent) · 2026-12-07 · [沙箱与执行环境](resources/sandbox-and-execution.md) — E2B 提醒，少数自动暂停在节点持续拒绝内存快照时会退回仅保存文件系统。原工作目录仍在，进程却需要重建。暂停事件中的 pause_mode 可以帮助分辨实际保存了什么。
  - **影响范围** 用远程工作区等待代码评审、依赖后台进程继续任务的团队
  - **复测建议** 各做一次完整暂停和仅文件系统暂停。保留文件摘要、进程内随机值和一条外部模拟回执。恢复后先重连再读值，遇到缺失的进度只重建必要步骤。
  - [E2B](resources/items/e2b.md)

## 2026-12-13

- [Qwen Code 0.29.10 修复切换会话后循环任务不再唤醒的问题](https://github.com/QwenLM/qwen-code/releases/tag/v0.29.10) · 2026-12-12 · [运行时与编排](resources/runtime-and-orchestration.md) — 循环任务安排好下一次唤醒后，即使用户切换会话或关闭 Web Shell 标签页，守护进程也会保留相应会话。升级后可以用这两种操作测试下一轮是否按计划启动。
  - **影响范围** 用 Web Shell 跟进循环任务的团队
  - **复测建议** 给一项合成任务安排下一次唤醒，分别在切换会话、关闭标签页后回看任务记录。核对原会话是否按期继续、是否只执行一次。单独测试守护进程重启，不要把两种结果混在一起。
  - [Qwen Code](resources/items/qwen-code.md)
- [LangChain 分享如何用线上评估选择模型](https://www.langchain.com/blog/second-frontier-of-intelligence) · 2026-12-12 · [可观测性与评估](resources/observability-and-evaluation.md) — LangChain 用内部助手 Robin 比较高推理强度的 Opus 5.5 和中等推理强度的 GPT-6.1 Sol。按任务类型分组时差异不明显，单看开放式请求时，Opus 在减少用户纠正方面得分更高。团队据此按首条消息的明确程度选择模型，再跟踪完成情况和每个会话的成本。
  - **影响范围** 按任务分配模型的应用团队
  - **复测建议** 从同一业务各抽取明确请求和开放请求，去除客户信息。固定工具与完成条件，逐组比较用户纠正次数、交付率和每次交付成本。交换样本占比后再次计算，检查整体平均值是否掩盖某一组的变化。
- [AWS 详解 Claude Managed Agents for Amazon Bedrock 预览](https://aws.amazon.com/blogs/machine-learning/introducing-claude-managed-agents-for-amazon-bedrock-preview/) · 2026-12-11 · [部署与调度](resources/deployment-and-scheduling.md) — AWS 托管 Agent 循环和会话历史，内置工具的执行进程可运行在接入方账户中的 AgentCore Runtime 或自行管理的计算环境里。选型时需分别核对预览地域、工具权限以及会话和记忆的保留设置。
  - **影响范围** 在 AWS 上接入托管执行循环的团队
  - **复测建议** 用两行模拟订单生成一份报表。把内置工具、应用自定义工具、会话历史和最终文件分别标到实际运行位置。结束测试会话后，核对各处的数据留存、读取权限和清理回执。
  - [Claude Managed Agents](resources/items/claude-managed-agents.md)
  - [Amazon Bedrock AgentCore Runtime](resources/items/amazon-bedrock-agentcore-runtime.md)
- [Cloudflare 开源 Rust 推理引擎 Infire](https://blog.cloudflare.com/open-sourcing-infire/) · 2026-12-11 · [推理与模型服务](resources/inference-and-model-serving.md) — Cloudflare 以 Apache 2.0 许可发布研究用参考实现，展示多 GPU 推理、KV 缓存管理和 Prefill 与 Decode 分离的实验。原文中的吞吐对比对应特定模型、硬件与并发条件，可作为设计实验的参考。
  - **影响范围** 评估自建推理服务的团队
  - **复测建议** 先按原文固定模型、硬件和并发，再加一组短问答与长报告混合的请求。对照吞吐、首个 Token 和生成间隔，同时核对输出质量。研究实现的峰值不能直接用作生产容量。
- [Claude Code 2.1.346 调整失败回合的追踪状态](https://github.com/anthropics/claude-code/releases/tag/v2.1.346) · 2026-12-11 · [可观测性与评估](resources/observability-and-evaluation.md) — 失败回合在 OpenTelemetry 中标为错误，依赖这一状态的告警和历史报表需要核对统计口径。终端与 SDK 会话还可选择把自定义和追加的系统提示写入追踪记录，默认关闭。
  - **影响范围** 维护 Claude Code 错误告警的团队
  - **复测建议** 在两个版本各跑一次成功回合和一次可控的测试失败，确认同一故障生成多少条错误记录。按版本重算错误率，再调整告警阈值。检查未开启提示词采集时，示例提示内容没有进入追踪。
  - [Claude Agent SDK（Claude Code）](resources/items/claude-agent-sdk.md)
- [AWS 为 AgentCore Evaluations 增加持续故障分析](https://aws.amazon.com/blogs/machine-learning/track-agent-failures-with-continuous-insights-in-amazon-bedrock-agentcore/) · 2026-12-10 · [可观测性与评估](resources/observability-and-evaluation.md) — 对经过 Failure Analysis 评估的线上会话，服务会将重复故障归到已有问题，保留稳定的标识、受影响会话数和样例。跨版本比较时，可以据此追踪同类故障，再结合被评估会话的覆盖范围判断修复效果。
  - **影响范围** 跟踪线上问题修复效果的团队
  - **复测建议** 按问题标识抽取发布前后的代表会话，核对它们是否仍指向同一个根因。同时保留总会话量、参加评估的会话量和受影响会话量，避免把抽样率变化误判为修复。
- [Hyland 与 AWS 演示如何在运行时核验 Agent 版本审批](https://aws.amazon.com/blogs/machine-learning/from-approval-to-enforcement-how-hyland-and-aws-built-ai-agent-governance-with-agentcore/) · 2026-12-10 · [安全与治理](resources/security-and-governance.md) — 原型在 Agent 启动前和工具调用前分别通过 AgentCore Gateway 核验版本审批凭证，再由各网关的 Cedar 策略判断本次操作能否执行。暂停或撤销版本后，两处都会拒绝新请求。
  - **影响范围** 管理多个 Agent 版本审批的团队
  - **复测建议** 在测试环境分别保留获批和已暂停的版本。核对启动决定与后续工具决定能否追到同一版本，检查被拒请求没有产生业务写入。记录审批发生变化到两处生效的时间差。
  - [Amazon Bedrock AgentCore Runtime](resources/items/amazon-bedrock-agentcore-runtime.md)
  - [Cedar](resources/items/cedar.md)
- [AWS 介绍 Quick 如何协调并行任务与审批等待](https://aws.amazon.com/blogs/machine-learning/agentic-os-how-aws-quick-runs-and-coordinates-agents/) · 2026-12-07 · [运行时与编排](resources/runtime-and-orchestration.md) — Quick 用确定性的协调器分配工作进程并传递消息。某个任务等待工具审批时，其他任务和对话可以继续。工作进程失效后，系统可在其他进程上根据会话事件记录恢复任务。
  - **影响范围** 设计并行任务与人工确认的团队
  - **复测建议** 安排两条相互独立的测试任务。让一条等待确认，另一条继续生成报告。记录等待期间的消息归属，并在测试进程重建后确认已完成的报告没有重复交付。
  - [Strands Agents（Harness SDK）](resources/items/strands-agents.md)

## 2026-12-10

- [LangChain 发布 LangSmith Managed Agents](https://www.langchain.com/blog/langsmith-managed-agents) · 2026-12-09 · [部署与调度](resources/deployment-and-scheduling.md) — 将 Deep Agents Harness 与 LangSmith Agent Server 组合，内置会话持久化、定时任务、事件触发、记忆与身份管理。团队可以从 Studio 原型导出代码项目继续开发，官方提供云托管、BYOC 和自托管部署选项。选型时仍需核对运行状态、数据落点与权限边界。
- [Kimi Code CLI 2.10.0 调整会话索引与本地搜索接口](https://github.com/MoonshotAI/kimi-code/releases/tag/%40moonshot-ai%2Fkimi-code%402.10.0) · 2026-12-10 · [运行时与编排](resources/runtime-and-orchestration.md) — 移除全局全文搜索及对应的本地 API，使用 Node.js 内置 SQLite 维护会话索引；索引不可用时可回退读取会话文件。该版还修复退出时遗留 MCP 服务和后台命令的问题。依赖原搜索入口的客户端需要核对升级影响。
  - **影响范围** 依赖本地会话搜索或订阅会话进度的客户端维护者
  - **复测建议** 分开核对会话列表、按标识读取历史会话和全文检索。旧入口不可用时应明确提示，避免误报数据丢失。另做一次断线重连，在测试运行中重新订阅进度，确认助手回到空闲时，面板仍能正确显示失败的测试。
  - [Kimi Code CLI](resources/items/kimi-code.md)
- [Qwen Code 0.29.8 增加可选的 Managed Agent 分布式追踪](https://github.com/QwenLM/qwen-code/releases/tag/v0.29.8) · 2026-12-09 · [可观测性与评估](resources/observability-and-evaluation.md) — 在 Managed Agent 执行链路引入可选的 OpenTelemetry 分布式追踪，默认关闭。同版改善 Web Shell 中 PR 状态、评审线程数的展示，以及查询异常时的退避和重复查询控制。观测方案仍需分别核对遥测配置、数据覆盖与实际任务结果。
  - [Qwen Code](resources/items/qwen-code.md)
- [Claude Code 2.1.341 修复后台会话重启与定时任务重复执行](https://github.com/anthropics/claude-code/releases/tag/v2.1.341) · 2026-12-09 · [运行时与编排](resources/runtime-and-orchestration.md) — 修复定时任务跨会话重复运行、后台会话重启后漏跑任务或重放首条提示及工具调用的问题。2.1.339 与 2.1.340 还修复工作树误清理和中断恢复时的消息缺失。使用 SDK 的应用应确认实际执行程序版本，并独立验证有副作用的任务是否重复执行。
  - **影响范围** 使用后台会话运行周期任务的团队
  - **复测建议** 准备一个只写本地测试计数的周期任务，保留两个会话并重启其中一个后台会话。按计划触发时刻汇总实际执行次数，分别检查一次未触发和同一时刻多次触发。
  - [Claude Agent SDK（Claude Code）](resources/items/claude-agent-sdk.md)
- [AWS 介绍 AgentCore payments 的 Agent 商务支付能力](https://aws.amazon.com/blogs/machine-learning/agentcore-payments-now-supports-agentic-commerce-with-stripe-paypal-and-amazon-pay/) · 2026-12-09 · [安全与治理](resources/security-and-governance.md) — 在已有面向 API、MCP 服务等的支付能力之外，托管服务支持通过 Stripe、PayPal 和 Amazon Pay 完成购物结算。支付凭据与 Agent 分离，买家在独立审批步骤确认交易，授权记录约束实际扣款；首发时预授权后延迟购买仅支持 Stripe。该能力属于独立支付组件，并非任意 Runtime 应用自带的功能。
- [AWS 支持在 AgentCore Runtime 上部署 Strands Box](https://aws.amazon.com/blogs/machine-learning/deploy-ai-agents-with-layered-policy-governed-isolation-using-strands-box-on-amazon-bedrock-agentcore-runtime/) · 2026-12-08 · [沙箱与执行环境](resources/sandbox-and-execution.md) — AWS 介绍通过 AgentCore CLI 部署分层隔离方案：在会话 microVM 内运行采用 Dogwood 策略的 Strands Box，由外部 Gateway 承接工具凭据，并可选用私有 VPC 进一步限制出站访问。各层有不同的控制职责，不能把该组合方案等同于所有 Runtime 部署的默认配置。
  - **影响范围** 评估分层隔离部署的团队
  - **复测建议** 用同一份测试清单逐层标出工作文件、计算进程、工具凭据和网络连接的责任方。先核对实际启用的配置，再用允许和拒绝两类模拟工具请求验证结果。分别保留运行环境与网关决定。
  - [Amazon Bedrock AgentCore Runtime](resources/items/amazon-bedrock-agentcore-runtime.md)
- [Qwen Code 0.29.6 增强 Hosted Harness 容量控制及任务恢复](https://github.com/QwenLM/qwen-code/releases/tag/v0.29.6) · 2026-12-07 · [运行时与编排](resources/runtime-and-orchestration.md) — 扩展子 Agent 可声明每轮模型调用上限；恢复后尚未获得执行者的回合也计入容量限制，原工作进程失去任务所有权后关闭等待中的请求并拒绝迟到回复。升级托管运行系统时需要验证排队、任务恢复和外部副作用的处理。
  - [Qwen Code](resources/items/qwen-code.md)
- [AWS 分享利用 AgentCore Memory 的跨 Agent 语义记忆设计](https://aws.amazon.com/blogs/machine-learning/cross-agent-semantic-memory-with-amazon-bedrock-agentcore/) · 2026-12-07 · [记忆与上下文](resources/memory-and-context.md) — 示例让多个专业 Agent 向同一记忆资源写入事件，按统一用户标识及命名空间组织事实、偏好和会话摘要；长期记忆异步提取，再供其他 Agent 语义检索。共享命名空间不等于已实现访问控制，生产使用需另行检查授权、隐私及数据更新延迟。
  - **影响范围** 让多个助手共享客户偏好的团队
  - **复测建议** 让销售助手保存一条合成偏好，分别在提取完成前后从支持助手读取。再切换到另一个测试用户查询，核对没有带入上一位的偏好。把异步可见时间与用户范围分别记录。
- [LangChain 分享由业务领域专家参与 Agent 评估的方法](https://www.langchain.com/blog/citizen-evaluator-developer) · 2026-12-04 · [可观测性与评估](resources/observability-and-evaluation.md) — 建议由领域专家和工程团队共同定义业务验收条件、整理样例并开展标注，再结合实际使用反馈持续修订评估规则。文中以金融助手的合规与法律团队协作为例，这是厂商分享的实践而非普适的评估标准。

## 2026-12-07

- [Kimi Code CLI 2.9.1 修订工具调用失败的处理方式](https://github.com/MoonshotAI/kimi-code/releases/tag/%40moonshot-ai%2Fkimi-code%402.9.1) · 2026-12-07 · [运行时与编排](resources/runtime-and-orchestration.md) — 不合法的工具参数现在以失败的工具结果返回，让 Agent 有机会修正请求，而不再由后台隐式重试。失败调用、此前的助手文本和 Token 用量仍保留在会话中；同版本还修复了部分 OpenAI 兼容服务及空参数 schema 的请求错误，Desktop 1.6.1 发布说明列出同样的修复。
  - [Kimi Code CLI](resources/items/kimi-code.md)
- [Qwen Code 0.29.5 改善 Hosted Harness 的任务恢复与调度可靠性](https://github.com/QwenLM/qwen-code/releases/tag/v0.29.5) · 2026-12-06 · [运行时与编排](resources/runtime-and-orchestration.md) — 此版修复任务领取停滞时仍续租、接受任务的响应丢失后状态无法及时收敛等问题，并将 Harness 回复期限从请求送达开始计算，而不是从排队开始计算。升级后仍需用实际任务核验中断恢复、重复副作用与会话状态。
  - [Qwen Code](resources/items/qwen-code.md)
- [LangChain 分享以工单协调人和 Agent 的设计思路](https://www.langchain.com/blog/unreasonable-effectiveness-of-ticketing-systems-for-agents) · 2026-12-06 · [运行时与编排](resources/runtime-and-orchestration.md) — 作者区分人向 Agent 委派可独立验收的任务、Agent 向人请求异步审批，以及 Agent 之间拆分和跟踪长任务三类情形。工单可显式记录目标、阻塞和交付结果，帮助协调工作；这是工程经验而非统一协议，也不能替代实际权限检查与任务完成验证。

- [LangSmith Tool Gateway 进入公开 Beta](https://www.langchain.com/blog/langsmith-tool-gateway) · 2026-11-19 · [工具与协议](resources/tools-and-protocols.md) — 在 Agent 和 MCP 服务之间增加统一的工具接入层，集中管理账号、调用权限及工具调用记录。官方文档区分供 Agent 发现的工具集合与实际调用的授权策略，并支持敏感操作的人工确认；工具调用追踪需要启用，组织审计日志另有套餐要求。
  - **影响范围** 集中接入多个 MCP 服务的团队
  - **复测建议** 用两个权限范围不同的测试账户读取工具清单，随后只对模拟资源试调。分开记录发现结果、授权决定、人工确认和实际调用，让拒绝的请求在业务系统里保持零写入。
- [Kimi Code CLI 2.7.0 新增原生 Amazon Bedrock 模型接入](https://aws.amazon.com/blogs/machine-learning/use-kimi-code-cli-with-models-on-amazon-bedrock/) · 2026-11-19 · [运行时与编排](resources/runtime-and-orchestration.md) — AWS 介绍新版 CLI 可以复用已有 AWS 身份与短期凭证，而不必另行管理 Bedrock API Key。实际调用仍取决于 IAM 授权、地域、模型与网络可用性；这是本地 Harness 接入托管模型服务的方案，并非将执行环境迁移到云端。
  - [Kimi Code CLI](resources/items/kimi-code.md)

## 2026-12-06

- [Claude Code 2.1.337 修复会话分支与恢复中的重复执行问题](https://github.com/anthropics/claude-code/releases/tag/v2.1.337) · 2026-12-04 · [运行时与编排](resources/runtime-and-orchestration.md) — 在仍处于打开状态的会话上创建分支后，仅作用于该会话的周期任务可能执行两次，本版修复了这一问题。云端和自托管会话也修复了重启后误报工作流丢失的情况，已完成的子 Agent 无需因此重新运行。
  - [Claude Agent SDK（Claude Code）](resources/items/claude-agent-sdk.md)
- [AWS 分享 Quick 与 Kiro 的组织级使用量观测方案](https://aws.amazon.com/blogs/machine-learning/monitor-aws-quick-and-kiro-usage-and-adoption-across-your-organization/) · 2026-12-04 · [可观测性与评估](resources/observability-and-evaluation.md) — Quick 的聊天、Agent 使用时长、反馈和索引用量记录可以进入企业自有 S3 存储并形成统计数据集，结合 Kiro 使用报告与部门信息开展用量分析。应明确统计周期、用户去重口径及个人活动记录的访问权限，也需要另行评价任务质量。

## 2026-12-04

- [LangChain 分享企业 Agent 的知识维护闭环](https://www.langchain.com/blog/knowledge-factory) · 2026-11-21 · [记忆与上下文](resources/memory-and-context.md) — 将工作步骤、相对稳定的业务知识和实时数据的访问指引分别维护。执行任务的 Agent 可以上报知识缺口，再由负责整理知识的 Agent 结合原始资料与运行记录提出修订。这是 LangChain 分享的工程方法，可用于设计知识纠错流程。
- [AWS 发布面向自托管模型的分布式 KV 缓存 Skill 实践](https://aws.amazon.com/blogs/machine-learning/cut-self-hosted-llm-cost-and-latency-with-the-distributed-kv-caching-agent-skill/) · 2026-11-20 · [推理与模型服务](resources/inference-and-model-serving.md) — AWS 介绍通过 LMCache 将 vLLM 或 SGLang 与共享缓存层集成，并以实际流量估计缓存复用收益。短输入的缓存读取可能慢于重新计算，选型需要结合重复前缀比例、首 Token 延迟和缓存成本，接入后还应验证模型输出。
  - **影响范围** 考虑引入共享 KV 缓存的推理团队
  - **复测建议** 用相同输入分别记录本地重算和跨节点读取所需时间。按前缀长度、复用次数与队列负载分组，计入缓存传输和存储成本，找出读取开始比重算更快的区间。
  - [vLLM](resources/items/vllm.md)
  - [SGLang](resources/items/sglang.md)
- [Claude Code 2.1.336 支持单独延长 SDK 后台命令的超时](https://github.com/anthropics/claude-code/releases/tag/v2.1.336) · 2026-12-03 · [运行时与编排](resources/runtime-and-orchestration.md) — 在 Agent SDK 或云端会话中运行耗时的后台 Shell 命令，可以单独调长它的默认时限，前台命令沿用原有设置。这个版本还修复了后台会话重启后重复执行某些已停止或已主动结束的回合的问题。
  - [Claude Agent SDK（Claude Code）](resources/items/claude-agent-sdk.md)
- [LangChain 用文档助手的生产记录检验模型微调效果](https://www.langchain.com/blog/fine-tuning-an-open-model-on-our-docs-agents-traces) · 2026-12-02 · [可观测性与评估](resources/observability-and-evaluation.md) — 团队从实际提问中留出 128 道题，每题运行 8 次。GLM 5.3 Flash 在这套题上的平均得分从微调前的 0.679 升至 0.735。接入线上流量后，微调模型最初有 18.7% 的请求耗时超过 30 秒。团队加入简洁作答的提示，随后六天这一比例降至 5.9%。
- [Qwen Code 0.29.4 将 Hosted Harness 调度统一为工作进程拉取任务](https://github.com/QwenLM/qwen-code/releases/tag/v0.29.4) · 2026-12-04 · [运行时与编排](resources/runtime-and-orchestration.md) — 升级托管部署前，应检查工作进程是否仍依赖控制面推送任务或通过 HTTP 直连。该版本移除了这两条旧路径，由工作进程主动领取任务。Managed Agent 的 ACP v1 请求也可由不同副本处理，负载均衡器无需将同一会话固定到一个副本。
  - [Qwen Code](resources/items/qwen-code.md)
- [Kimi Code CLI 2.9.0 支持为会话创建独立 Git 工作树](https://github.com/MoonshotAI/kimi-code/releases/tag/%40moonshot-ai%2Fkimi-code%402.9.0) · 2026-12-03 · [运行时与编排](resources/runtime-and-orchestration.md) — 在同一个 Git 项目中并行安排两项改动时，可以从 Web 界面为新会话选择工作树，让各会话在各自的目录编辑文件。通过本地服务创建会话的客户端也可以请求工作树。组织管理员还能统一配置工具和插件限制，恢复已有会话时也会应用组织策略。
  - **影响范围** 在同一代码库并行运行多个会话的团队
  - **复测建议** 在测试仓库为两项改动各建一个工作树。只修改各自的样例文件，再比较目录、分支、文件差异和测试产物。检查共享的外部缓存是否影响结果，另行核对进程与权限边界。
  - [Kimi Code CLI](resources/items/kimi-code.md)
- [LangSmith Engine Goals 将业务结果关联到 Agent 的执行记录](https://www.langchain.com/blog/goal-oriented-agent-improvement-langsmith-engine) · 2026-12-03 · [可观测性与评估](resources/observability-and-evaluation.md) — 团队可以用自然语言设定目标，Engine 会检查执行记录里是否已有相应指标，并据此筛选改进建议。LangChain 在内部视频编辑工具中把成品是否发布写回执行记录，由此发现一次局部修改可能重做整段视频。团队把这些会话加入回归集，同时检查用户要求的改动和此前已获认可的片段。

## 2026-12-03

- [Cloudflare 推出 Search for Agents：站点内容索引与可发现检索入口](https://blog.cloudflare.com/search-for-agents/) · 2026-11-25 · [记忆与上下文](resources/memory-and-context.md) — Cloudflare 介绍站点所有者可启用由 AI Search 支持的索引服务，在自身域名提供可发现的检索入口，并返回 Markdown 形式的相关内容，而非生成的问答结果。该进展体现检索与模型推理的职责分离；可访问范围、内容更新频率及索引质量仍需按站点配置核对。
  - **影响范围** 向 Agent 提供站内检索的内容团队
  - **复测建议** 用一个含明确答案的问题和一个站内无答案的问题测试。核对返回片段、来源地址和原文版本，修改一处内容后记录索引可见的时间。单独评估下游模型是否引用了正确证据。
- [Amazon SageMaker HyperPod 新增全局推理网关](https://aws.amazon.com/blogs/machine-learning/introducing-amazon-sagemaker-hyperpod-global-inference-gateway-one-endpoint-across-regions-and-clusters/) · 2026-11-20 · [推理与模型服务](resources/inference-and-model-serving.md) — AWS 介绍面向已登记 HyperPod 集群的跨集群、跨地域推理路由。全局层负责选择集群并处理故障转移，集群内部网关继续选择模型服务实例；这是请求路由层的职责，不替代模型执行引擎。实际部署需另行评估地域、模型可用性及故障转移条件。
- [Amazon Bedrock AgentCore Harness 更新托管默认配置及生命周期钩子](https://aws.amazon.com/blogs/machine-learning/amazon-bedrock-agentcore-harness-adds-strands-harness-defaults-built-in-tools-and-lifecycle-hooks/) · 2026-11-19 · [部署与调度](resources/deployment-and-scheduling.md) — AWS 介绍基于 Strands harness 的托管默认能力，以及在调用生命周期关键节点执行检查或发送通知的机制。需分别理解托管 Harness 与自有代码的 Runtime 部署责任，并明确应用权限及固定配置要求；通知型钩子与可作出允许或拒绝决定的同步检查并不等价。
  - [Amazon Bedrock AgentCore Runtime](resources/items/amazon-bedrock-agentcore-runtime.md)
  - [Strands Agents](resources/items/strands-agents.md)
- [LangChain 提出 Agent Lake：将运行追踪与业务结果关联](https://www.langchain.com/blog/the-agent-lake) · 2026-11-24 · [可观测性与评估](resources/observability-and-evaluation.md) — LangSmith 团队提出将面向 Agent 追踪数据的存储与分析能力组合起来，同时保留用户反馈、人工标注等结果信息。值得关注的是追踪记录与结果评价的区别，以及数据留存、隐私边界和人工复核对评价质量的影响；这是厂商提出的平台设计观点，不是统一行业标准或独立性能对比。
- [MCP 两周年回顾：开放治理、协议演进与社区生态](https://blog.modelcontextprotocol.io/posts/mcp-turns-two/) · 2026-11-24 · [工具与协议](resources/tools-and-protocols.md) — MCP 维护者回顾项目从开源发布、治理机制建设到加入 Agentic AI Foundation 的进程，以及此后协议和扩展的演进。对基础设施选型而言，协议版本、扩展的成熟度及实际客户端支持仍需分别核对，不能把社区进展等同于所有实现已支持。
- [Amazon SageMaker AI 推理端点新增运行指标观测](https://aws.amazon.com/blogs/machine-learning/amazon-sagemaker-ai-now-detects-latency-drift-idle-gpus-and-missed-optimizations-on-your-inference-endpoints/) · 2026-11-19 · [推理与模型服务](resources/inference-and-model-serving.md) — AWS 官方介绍面向使用 vLLM 服务容器及 GPU 实例的 SageMaker AI 推理端点提供默认启用、可退出的运行指标监测，关注延迟趋势、GPU 使用率和配置变化。官方说明其依据运行指标而非请求与响应正文；实际适用范围以服务配置和官方文档为准，不等同于 Agent 应用的完整任务质量评价。
