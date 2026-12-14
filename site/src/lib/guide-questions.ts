import type { SearchItem } from './search';

// Each group needs a hit. Separate the subject and the problem so a single
// word such as 文件 or 审批 cannot trigger a loosely related recommendation.
const questions: Record<string, NonNullable<SearchItem['question']>> = {
  'durable-execution/#用故障位置决定恢复路径': {
    groups: [['任务', '进程', '工作流', '运行'], ['中断', '重启', '崩溃', '断了', '挂了', '断点'], ['恢复', '继续', '接着', '重试', '重跑', '续跑']],
    hint: '按中断位置核对检查点、外部写入和回执，再决定能否继续。',
  },
  'sandbox-execution-landscape/#环境状态与任务状态': {
    groups: [['沙箱', '容器', '沙盒', 'sandbox'], ['重启', '重建', '恢复', '关掉', '关闭', '重开', '重置'], ['文件', '目录', '数据', '工作区', '磁盘']],
    hint: '区分文件、进程和外部记录，逐项验证恢复后还保留了什么。',
  },
  'retrieval-evaluation/#从错误引用往回查': {
    groups: [['引用', '出处', '引文', '来源'], ['错', '不对', '无关', '不准', '对不上', '不符', '不支持']],
    hint: '把答案和引用分开验收，从原文位置往回查到候选和检索范围。',
  },
  'tools-protocols/#对照两种协作方式': {
    groups: [['mcp'], ['a2a']],
    hint: '对照调用工具与委派任务，先确定结果由谁负责交付。',
  },
  'inference-serving/#从一条任务时间线开始': {
    groups: [['首字', '第一个字', '首个词元', '首个token', '首token', 'ttft'], ['慢', '快', '耗时', '延迟', '总时间', '整轮', '端到端']],
    hint: '将首个词元到达时间、后续生成和整个任务的完成时间放在一起看。',
  },
  'deployment-capacity/#同样花十分钟为什么处理办法不同': {
    groups: [['队列', '排队', '积压', '堆积'], ['扩容', '加机器', '增加机器', '加实例', '加副本', '清空', '清掉', '消化', '清完', '清理', '降不下来']],
    hint: '比较任务到达速度、执行槽和下游限额，检查扩容能否缩短等待。',
  },
  'observability-evaluation-landscape/#exercise': {
    groups: [['多次', '重复', '每次', '每一轮', '好几次', '每回', '反复'], ['成功', '通过', '可靠', '稳定', '都对']],
    hint: '用四次试验比较“至少成功一次”和“每次都成功”的差别。',
  },
  'security-governance/#人工确认应对应哪份内容': {
    groups: [['审批', '确认', '批准', '授权', '审核'], ['内容', '金额', '参数', '版本', '操作', '收款人'], ['改', '变', '过期', '换', '更新']],
    hint: '核对审批对应的内容版本，以及执行前是否需要重新确认。',
  },
};

export function guideQuestion(slug: string, anchor: string) {
  return questions[slug + '/#' + anchor];
}
