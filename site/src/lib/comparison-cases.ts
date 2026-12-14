import type { ResourceCapability, ResourceRole } from './resource-taxonomy';

interface ComparisonCase {
  question: string;
  guide: [path: string, title: string];
  checks: [capability: ResourceCapability, task: string][];
  outcome: string;
}

// Each check is an editorial test to try, never a claim that a vendor passed it.
// Buttons are available only for dimensions with recorded primary sources.
const cases: Partial<Record<ResourceRole, ComparisonCase>> = {
  'agent-framework': {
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
    question: '暂停环境再回来，文件、进程和工具回执各能留下什么？',
    guide: ['notes/sandbox-execution-landscape/', '复核工作区与执行状态'],
    checks: [
      ['environment-lifecycle', '记录环境标识，分别测试重连同一环境、暂停后恢复与新建环境。'],
      ['filesystem-persistence', '在工作目录与持久化目录各写一份测试文件，核对恢复后的路径和内容摘要。'],
      ['execution-state-preservation', '保留一个只存在于内存的计数器。恢复后检查计数值，另查模拟工具的回执数量。'],
      ['execution-isolation', '为两个测试任务分别分配新环境，确认各自只看到预期的工作文件。'],
    ],
    outcome: '用环境标识、文件摘要、进程计数和业务回执四列记结果。批量一次性任务和长期工作区可能需要不同的保证。',
  },
  'isolation-runtime': {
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
    question: '金额单位修好了，却把未知金额显示成零，哪条样例能发现？',
    guide: ['notes/observability-evaluation-landscape/', '从追踪记录建立回归集'],
    checks: [
      ['trace-analysis', '从错误回复向上查找模型输入和工具结果，标记“分”这一单位第一次消失的位置。'],
      ['dataset-experiments', '冻结 8,000 分、零和空值三份样本，分别运行旧版与新版格式化逻辑。'],
      ['evaluation-scoring', '对数值、缺失状态和展示格式分别评分，逐项检查新错和修复，保留关联的追踪记录。'],
    ],
    outcome: '两版都答对两题也可能有新故障。检查能否回到具体样本、评分规则和调用步骤。',
  },
  'policy-engine': {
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
