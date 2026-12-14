import type { ResourceCapability, ResourceRole } from './resource-taxonomy';

interface ComparisonCase {
  question: string;
  baseline: string;
  trigger: string;
  migration: string;
  guide: [path: string, title: string];
  checks: [capability: ResourceCapability, task: string][];
  outcome: string;
}

// Each check is an editorial test to try, never a claim that a vendor passed it.
// Buttons are available only for dimensions with recorded primary sources.
const cases: Partial<Record<ResourceRole, ComparisonCase>> = {
  'agent-framework': {
    baseline: '只按固定顺序读表、复算和导出时，先用普通函数和业务表记录进度。步骤短且能从头安全重跑，可以暂缓引入工作流框架。',
    trigger: '报销要跨天等审批，重启后又会重复送审时，比较状态持久化、人工暂停和节点恢复。把保存检查点的频率与重跑代价放在一起测。',
    migration: '导出一份等待审批的单据，记录状态字段、节点版本与业务操作号。新旧实现分别恢复一次，核对目标只有一张单据。',
    question: '等待报销审批时服务重启，下一次请求从哪一步继续？',
    guide: ['notes/durable-execution/', '动手模拟一次恢复'],
    checks: [
      ['session-state', '记录单据版本、会话标识和待确认动作。换一个进程，检查它可以读回哪些对象。'],
      ['human-review', '等待时把单据从第 3 版改成第 4 版。确认旧答复不会直接放行新内容。'],
      ['workflow-recovery', '让模拟送审接口写入后中断，恢复时统计重跑的节点、下游记录和重复请求。'],
    ],
    outcome: '保留状态快照、节点轨迹与一份送审回执。只需要跨轮对话时，先验证会话层，别把它当作整个工作流的恢复保证。',
  },
  'agent-harness': {
    baseline: '若助手只产出一份补丁，现有流水线负责执行和验收，先保留这个分工。明确基线和允许修改的目录就能检验第一版。',
    trigger: '任务需要多轮读写、执行测试和等待评审时，记录每轮工具结果、人工接管次数和未提交文件。把重复读取与重跑算进成本。',
    migration: '向新执行器只提供仓库基线、补丁、依赖与测试入口。它能否重现原失败，再独立通过同一套测试？不要把整个旧会话当作唯一的交接材料。',
    question: '编码助手改完文件后中断，能接回测试和评审吗？',
    guide: ['notes/agent-harness/', '跟着日期修复任务练习'],
    checks: [
      ['execution-events', '给同一份失败测试，分别保存文件变更、测试命令、退出状态和最终说明。'],
      ['session-state', '分别保留一个已提交和未提交的改动。重启客户端或换会话，核对测试目录、基线提交、实际文件和任务进度。'],
      ['human-review', '对模拟发布请求选择拒绝，核对已通过的测试仍可查看，外部提交数为零。'],
    ],
    outcome: '让另一名评审者只读交接记录，复述改了哪里、验证了哪个版本、还缺谁的确认。',
  },
  'agent-product': {
    baseline: '一人偶尔整理周报时，固定模板和只读材料就能起草。先检查是否真需要长期保留个人偏好或连接多个账号。',
    trigger: '经常在多个入口接续、每次都要手工补资料时，实测可节省的时间，再算账号接入、权限复查和错用旧公告的代价。',
    migration: '保留原始公告、模板和未发出的草稿。换入口后用同一账号验证来源，再撤销旧连接，核对旧任务是否仍在运行。',
    question: '换个入口写周报，助手还记得偏好、读得到正确的公告吗？',
    guide: ['notes/agent-runtime-landscape/#同一份周报换入口还是换助手', '检查同一份周报的偏好与出处'],
    checks: [
      ['persistent-personal-memory', '默认先写风险，仅本周先写进展。下一次用同一个助手换入口，看能否恢复默认顺序。'],
      ['account-connection', '核对公告来源的账号和助手使用权限。给两份测试公告标上 A17 和 A18，草稿应引用较新的 A18。'],
      ['execution-environment-choice', '另备一份只存于本机的修订稿。核对任务实际在哪台电脑执行，不能访问时应标明材料缺失。'],
      ['task-activity-view', '离开后再回来，分别查看提纲和附件核对的进度，找出尚未完成的一项。'],
      ['human-review', '只允许起草。在测试邮箱核对收件人、草稿和已发送记录，确认没有投递。'],
    ],
    outcome: '分别记录周报顺序、公告编号、附件版本和草稿状态。用虚构资料即可，无需发送邮件。',
  },
  'sandbox-service': {
    baseline: '固定格式的报表只需可信的解析程序时，用受限的批处理任务即可。把输入、结果和保留期限记录清楚。',
    trigger: '每次要安装不同依赖、执行生成代码或隔开不同用户时，先列出必要的隔离条件。再测启动、暂停计费、导出和清理时间。',
    migration: '导出文件清单、内容摘要和环境定义，在空环境里重建。若恢复必须依赖原平台的内存快照，单列无法搬走的工作和重算时间。',
    question: '暂停环境再回来，文件、进程和工具回执各能留下什么？',
    guide: ['notes/sandbox-execution-landscape/', '复核工作区与执行状态'],
    checks: [
      ['environment-lifecycle', '记录环境标识，分别测试原环境重连、暂停后恢复与新建。自动暂停时，对照原配置和事件记录的实际保存模式。'],
      ['filesystem-persistence', '在工作目录与持久化目录各写一份测试文件，核对恢复后的路径和内容摘要。'],
      ['execution-state-preservation', '在原进程内保存随机标记。恢复后重新连接，再核对标记与外部工具的模拟回执，区分断线、进程重建和业务重做。'],
      ['execution-isolation', '为两个测试任务分别分配新环境，确认各自只看到预期的工作文件。'],
    ],
    outcome: '用环境标识、文件摘要、进程计数和业务回执四列记结果。批量一次性任务和长期工作区可能需要不同的保证。',
  },
  'isolation-runtime': {
    baseline: '如果团队只提交作业，平台已有的执行边界经核验满足要求，通常可以沿用现有底座。先确认谁负责宿主机和补丁维护。',
    trigger: '当不同租户的程序要共享宿主机，或现有环境缺少必要接口时，先核对边界和兼容性，再量密度、启动耗时与维护窗口。',
    migration: '把镜像、系统接口、卷和设备依赖写成复现清单。换一台目标主机试跑相同构建，比较结果摘要和失败日志，保留旧环境的回退入口。',
    question: '一台宿主机运行两份构建任务，要隔开什么、限制什么？',
    guide: ['topics/sandbox-and-execution/', '从底座读到环境服务'],
    checks: [
      ['execution-isolation', '只使用合成工作区。分别标出应用进程、系统接口、内核和宿主机由谁提供。'],
      ['resource-limits', '为相同构建配置 CPU 与内存预算。记录资源占用、耗时和退出状态。'],
      ['execution-state-preservation', '若需要迁移，记录恢复依赖的运行版本、外部卷和设备条件，再核对文件和进程状态。'],
    ],
    outcome: '分开列出底座提供的机制和环境服务需要补齐的配置。可恢复一次构建，仍需单独检查调度、清理与计费。',
  },
  'context-framework': {
    baseline: '文档少、更新有序时，带版本的原文目录加关键词查询就能起步。可按编号直接找到的订单应优先查询业务记录。',
    trigger: '同义问法经常漏召回，或要还原过去某个时点的关系时，分开测试向量检索与时间关系。记录重建索引和删除旧数据所需时间。',
    migration: '保留原文、稳定片段号、版本时间、访问范围和评测题。更换切分或编码方式后重建索引，逐题比较引用与权限，不能只比返回条数。',
    question: '用户询问上个月的服务条款，要找原文还是还原当时的关系？',
    guide: ['notes/memory-context-landscape/', '查看检索与记忆的分工'],
    checks: [
      ['knowledge-indexing', '导入同时含有旧版、新版和附录的文档，记录片段能否指回来源和版本。'],
      ['temporal-graph', '补录一封较早的变更邮件，分别查询当前负责人和当时的负责人，核对生效日期。'],
      ['context-retrieval', '固定问题和可用范围，先看返回的证据，再看模型解释。另测证据缺失的情况。'],
    ],
    outcome: '按来源准确、时间正确和权限范围分别验收。既要条款原文又要追溯关系时，可以让两种索引协作。',
  },
  'inference-engine': {
    baseline: '小批量请求通过现有端点已经达到质量与等待目标时，先保留调用记录。偶尔一次慢响应还不足以决定自建服务。',
    trigger: '持续排队或固定前缀反复计算时，用相同模型和输入回放高峰。把空闲算力、值班、升级、缓存预热和失败重试计入每次合格交付。',
    migration: '带走请求样本、模型与分词器版本、提示模板和验收规则。先在新端点离线回放，检查流式结束、错误处理和字段质量，再分批切换。',
    question: '一份长报告要回答十个问题，怎样减少等待又保证字段准确？',
    guide: ['notes/inference-serving/', '拆解一次请求的耗时'],
    checks: [
      ['prefix-cache', '固定模型和硬件，让报告分别出现在问题前后。比较冷、热请求的首个 Token 时间。'],
      ['structured-output', '用日期明确、缺失、模糊三份材料，分别统计结构通过率和字段正确率。'],
      ['prefill-decode-separation', '在短回复中插入长输入。固定资源总量，观察后续生成间隔和 KV 传输开销。'],
    ],
    outcome: '同时报告正确交付数、延迟分位数和每份成功报告的成本。硬件、版本或负载不同的跑分不宜直接排序。',
  },
  'hosted-runtime': {
    baseline: '短任务能在现有服务中完成，团队也能独立维护发布和监控时，可以复用原有环境。先把任务状态与模型调用分开。',
    trigger: '会话、环境和版本交接占据主要运维时间时，明确希望平台接管哪些环节，再核算托管费用、记录保留和数据迁出的代价。',
    migration: '先让一个旧任务停在待批准状态。迁出文件、配置和业务回执，在另一环境恢复，验证旧版能否接回任务以及谁负责处理在途请求。',
    question: '周报在生成中途发布了新版本，谁负责接管会话与文件？',
    guide: ['notes/managed-agent-runtime-landscape/', '演练一次带在途任务的发布'],
    checks: [
      ['managed-app-deployment', '准备一份现有应用，列出发布入口、依赖、运行身份以及团队仍需维护的组件。'],
      ['managed-harness', '定位模型循环、工具执行和会话托管各自的运行位置，标记工作文件何时离开环境。'],
      ['filesystem-persistence', '保留一份只写入工作区的周报草稿，重连后核对内容摘要和持久化范围。'],
      ['release-management', '让旧任务等待确认，再用新版本处理测试数据。核对状态兼容和切回旧版本的结果。'],
    ],
    outcome: '先确定交付的是应用代码还是托管执行配置。将会话、文件、外部回执和版本兼容分别写入交接单。',
  },
  'workload-orchestration': {
    baseline: '任务量稳定、环境相同时，可先用固定数量的工作进程和一个队列。看等待时间与闲置成本能否同时满足目标。',
    trigger: '高峰积压反复出现时，先排查下游限额。若主要时间花在等待环境就绪，再比较按需创建与预热池，记录预留资源的空闲时长。',
    migration: '保存环境规格、镜像、客户端版本和清理条件。升级时分开验证新建工作区和接续旧任务，再检查放弃后能否回收、重投是否重复执行。',
    question: '同时交付一批临时工作区，怎样确认它们可用并按期清理？',
    guide: ['topics/deployment-and-scheduling/', '了解容量与调度'],
    checks: [
      ['declarative-workload', '提交相同数量和规格的环境请求，记录期望状态、实际分配和失败原因。'],
      ['environment-template', '在支持模板的配置中准备相同依赖，比较冷创建与预热后第一条命令完成的时间。'],
      ['environment-lifecycle', '分别让任务完成、主动放弃和超时。检查资源回收、剩余工作文件及下次分配状态。'],
    ],
    outcome: '从提交请求量到真正能运行第一条命令，再记录空闲占用和清理用时。对象创建成功只是一个中间点。',
  },
  'observability-platform': {
    baseline: '单一服务已有可关联的结构化日志，固定样本也能离线复测时，先补齐任务编号、结果字段与失败样例。',
    trigger: '一次故障需要跨服务拼日志，或每次换版本都要手动对分时，比较定位时间、样本复用和误判。另算写入量、保留周期与脱敏工作。',
    migration: '导出一条脱敏追踪、一版样本和评分规则，在另一套工具中还原父子调用并重跑。若只导出了汇总分数，就无法追查哪一题退化。',
    question: '金额单位修好了，却把未知金额显示成零，哪条样例能发现？',
    guide: ['notes/observability-evaluation-landscape/', '从追踪记录建立回归集'],
    checks: [
      ['trace-analysis', '从错误回复向上查找模型输入和工具结果，标记“分”这一单位第一次消失的位置。'],
      ['dataset-experiments', '冻结 8,000 分、零和空值三份样本，分别运行旧版与新版格式化逻辑。'],
      ['evaluation-scoring', '对数值、缺失状态和格式分别评分。保存输出与追踪记录，再换一版评分规则复算，核对改判原因。'],
    ],
    outcome: '两版都答对两题也可能有新故障。检查能否回到具体样本、评分规则和调用步骤。',
  },
  'policy-engine': {
    baseline: '单个服务里规则少、变化慢时，集中在一处做明确校验，给每条允许和拒绝路径补测试。先确保所有写入都经过检查。',
    trigger: '多个服务重复实现同一规则、审批条件频繁变化时，比较策略分发、更新延迟和回滚。把策略维护与业务接入的责任分别列出。',
    migration: '将请求样例、主体属性、策略版本和预期决定一起迁出。新旧判断并行对照，先解决允许与拒绝不一致的样本，再切换实际执行。',
    question: '同一份审批为什么被拒绝，怎样证明规则修改后仍然有效？',
    guide: ['notes/security-governance/', '核对报销审批全过程'],
    checks: [
      ['policy-decision', '固定审核员和单据，分别提交当前版本、已修改版本与已关闭版本。'],
      ['policy-verification', '删除一个必需字段，补一个不匹配的动作，检查输入错误与正常拒绝的区别。'],
      ['decision-audit', '用测试标识关联策略版本、决定和业务回执，检查拒绝后确实没有入队。'],
    ],
    outcome: '分别记录策略是否有效、请求是否允许和业务是否执行。需要审计时，再核对记录由引擎还是接入层保存。',
  },
};

export function comparisonCase(role: ResourceRole) {
  return cases[role];
}
