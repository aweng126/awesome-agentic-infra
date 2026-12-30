export const exercises = [
  {
    slug: 'durable-execution',
    title: '模拟工单回执丢失',
    description: '切换恢复策略，观察工单是否重复创建。',
    keywords: '任务恢复 回执 幂等 重试 重复交付',
  },
  {
    slug: 'inference-serving',
    title: '将一次任务缩短到 5 秒',
    description: '调节检索和生成耗时，找出最慢的一步。',
    keywords: '延迟 推理耗时 TTFT 端到端',
  },
  {
    slug: 'deployment-capacity',
    title: '100 份积压多久能清空？',
    description: '调节启动耗时和下游限额，对照积压曲线。',
    keywords: '部署与调度 排队 任务队列 冷启动 扩容 吞吐量 堆积 弹性伸缩 KEDA Ray Serve',
  },
  {
    slug: 'observability-evaluation-landscape',
    title: '四次里成功三次，够可靠吗？',
    description: '改变试验结果，对照至少一次和每次都成功。',
    keywords: 'τ-bench tau-bench pass^k pass@k 可靠性 重复运行 一致性 组合',
  },
  {
    slug: 'agentic-infra-evolution',
    title: '复核 R42 的退款账本',
    description: '四份交易记录，哪一份可以通过验收？',
    keywords: '退款 工单 R42 重复退款 重复执行 冲正 净额 审批版本',
  },
] as const;

export function guideLevel(slug: string) {
  if (['agentic-infra-overview', 'agentic-infra-reference-architecture', 'agentic-infra-evolution'].includes(slug)) return '入门';
  if (['inference-serving', 'deployment-capacity', 'durable-execution', 'managed-agent-runtime-landscape'].includes(slug)) return '进阶';
  return '实践';
}

/** Publication gate: each destination must still be a real section containing runnable code. */
export const localExercises = [
  {
    slug: 'vllm', section: '实验首个词元快了报告呢', name: 'vLLM 导读',
    tool: 'Python 标准库', title: '拆解首个词元和报告总耗时',
    result: '在四条记录中找出首个词元早到 400 毫秒、最终交付时间却没变的原因。',
  },
  {
    slug: 'vllm-omni', section: '实验第二笔订单先返回', name: 'vLLM-Omni 导读',
    tool: 'Python 标准库', title: '第二笔订单先返回，答案给谁？',
    result: '让两笔订单反序完成，检查已取消的旧查询和重复回报是否被忽略。',
  },
  {
    slug: 'keda', section: '实验队列空了还有几份报告', name: 'KEDA 导读',
    tool: 'Python 标准库', title: '队列空了，还有几份报告？',
    result: '复用首个词元实验的记录，分别统计等待、执行中、已完成和已通过验收的任务。',
  },
  {
    slug: 'tau-bench', section: '用四次试验算一遍', name: 'τ-bench',
    tool: 'Python 标准库', title: '计算重复运行的成功率',
    result: '枚举六种组合，复核交互演练里的 50% 和 100%。',
  },
  {
    slug: 'phoenix', section: '先做一个可以独立检验的评估器', name: 'Phoenix 导读',
    tool: 'Python 标准库', title: '让评分器识别错误金额',
    result: '用五组输入检查分与元的转换，区分空值和零。',
  },
  {
    slug: 'rag-paper', section: '实验答案正确时再查一遍引用', name: 'RAG 论文',
    tool: 'Python 标准库', title: '答案正确时再查一遍引用',
    result: '检查六条文档问答，辨别错引、缺少依据和恰当的暂缓。',
  },
  {
    slug: 'e2b', section: '实验行数和总额都对表格还能错在哪里', name: 'E2B 导读',
    tool: 'Python 标准库', title: '验收一份重新排序的表格',
    result: '比较三份总额相同的 CSV，查出重复行和错配的金额。',
  },
  {
    slug: 'a2a', section: '实验让两份报告各归其位', name: 'A2A 导读',
    tool: 'Python 标准库', title: '让两份报告各归其位',
    result: '打乱两项调查的进度和定稿，查出重复回执与版本冲突。',
  },
  {
    slug: 'google-adk', section: '不调用模型检查一个会话的作用范围', name: 'Google ADK',
    tool: 'Python + google-adk', title: '换一个用户还能读到会话吗？',
    result: '分别更换用户和内存服务，比较三个查询结果。',
  },
  {
    slug: 'langgraph', section: '实验在另一个进程里继续审批', name: 'LangGraph',
    tool: 'Python + SQLite', title: '重启进程后继续审批',
    result: '分三次运行，观察暂停、恢复与最终状态。',
  },
  {
    slug: 'llamaindex-oss', section: '动手做一次索引重载', name: 'LlamaIndex',
    tool: 'Python + llama-index-core', title: '把索引写入磁盘再读回来',
    result: '对比重载前后返回的文档标识和退货条款。',
  },
  {
    slug: 'qwen-code', section: '实验对照提交暂存区和两个工作目录', name: 'Qwen Code 导读',
    tool: 'Git + Shell', title: '子会话能读到未提交的补丁吗？',
    result: '对照 HEAD、暂存区、父目录和新工作树里的四次读取。',
  },
  {
    slug: 'codebuddy-code', section: '实验核对-sdk-包里的-cli-版本', name: 'CodeBuddy Code',
    tool: 'Python 3.8+ · 联网', title: '查出 SDK 包里的 CLI 版本',
    result: '校验约 76 MB 的 npm 发布包，比对两份清单，无需安装或登录。',
  },
  {
    slug: 'pi', section: '实验同一段对话的两个分支', name: 'Pi',
    tool: 'Node.js + Pi SDK', title: '切换同一段对话的分支',
    result: '保留三个历史条目，分别读出两条导出路线。',
  },
  {
    slug: 'autogen', section: '实验迁移前固定一份对话状态', name: 'AutoGen',
    tool: 'Python + AgentChat', title: '为旧应用做一次状态回放',
    result: '用预设回复和内存快照，比较恢复前后的对话状态。',
  },
  {
    slug: 'openllmetry', section: '实验在内存里查清两条-span-的关系', name: 'OpenLLMetry',
    tool: 'Python + Traceloop SDK', title: '核对父子 Span 的关联',
    result: '在进程内查看工作流和明细步骤，定位导出前的问题。',
  },
  {
    slug: 'docker-engine', section: '实验换一个容器报告还在吗', name: 'Docker Engine',
    tool: 'Docker + POSIX shell', title: '换一个容器验收报告',
    result: '比较挂载卷和临时目录，核实哪些文件仍可用。',
  },
  {
    slug: 'playwright-mcp', section: '实验从快照找到按钮再验证变化', name: 'Playwright MCP',
    tool: 'Node.js + Chrome', title: '让工具点击一个本地按钮',
    result: '从页面快照读取引用，点击后再检查状态变化。',
  },
  {
    slug: 'cedar', section: '用同一张单据解释两种拒绝', name: 'Cedar',
    tool: 'Node.js + Cedar WASM', title: '查清同一张单据被拒的原因',
    result: '对照未命中允许规则与命中禁止规则的结果。',
  },
  {
    slug: 'open-policy-agent-opa', section: '用四个测试保护一条复核规则', name: 'Open Policy Agent',
    tool: 'OPA + Rego', title: '用测试固定复核规则',
    result: '沿用 Cedar 案例，加入字段缺失，运行四个测试。',
  },
] as const;
