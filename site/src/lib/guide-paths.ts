import type { Note } from './content';

// Short link labels keep the complete reading path in reach in the article sidebar.
const paths = [
  { name: '01 / 建立全局认识', entries: [
    ['agentic-infra-overview', '基础设施分工'],
    ['agentic-infra-reference-architecture', '四种场景的参考架构'],
    ['agentic-infra-evolution', '技术演进脉络'],
  ] },
  { name: '02 / 理解执行系统', entries: [
    ['agent-runtime-landscape', '运行时与开发框架'],
    ['agent-harness', 'Harness 执行循环'],
    ['sandbox-execution-landscape', '沙箱与环境恢复'],
    ['memory-context-landscape', '会话、记忆与检索'],
    ['retrieval-evaluation', '文档问答与引用核验'],
    ['tools-protocols', '工具调用和任务委派'],
  ] },
  { name: '03 / 上线、恢复与治理', entries: [
    ['managed-agent-runtime-landscape', '托管平台的责任边界'],
    ['deployment-capacity', '队列与容量估算'],
    ['inference-serving', '定位推理延迟'],
    ['durable-execution', '长任务恢复与防重'],
    ['observability-evaluation-landscape', '执行追踪与任务评估'],
    ['security-governance', '授权、审批与回执'],
  ] },
] as const;

export function guidePaths(notes: readonly Note[]) {
  const remaining = new Map(notes.map(note => [note.slug, note]));
  const sections = paths.map(({ name, entries }) => ({
    name,
    guides: entries.map(([slug, label]): Note & { label: string } => {
      const note = remaining.get(slug);
      if (!note) throw new Error('Missing or repeated guide in reading order: ' + slug);
      remaining.delete(slug);
      return { ...note, label };
    }),
  }));
  // A new article still appears even if it has not been assigned a short label yet.
  for (const note of remaining.values()) {
    sections[sections.length - 1].guides.push({ ...note, label: note.title });
  }
  return sections;
}

// One source for the home page, guide directory and search destinations.
export const scenarios=[
  ['book','让问答助手标注出处','检索范围、用户权限与引用校验','场景一有出处的文档问答'],
  ['sandbox','让 Agent 处理表格','执行环境、文件权限与产物交付','场景二受控表格整理与文件产物'],
  ['runtime','让长任务在中断后继续','进度保存、重复执行与人工审批','场景三需要跨时间运行的业务任务'],
  ['tools','从失败测试到代码评审','补丁交接、独立验证与提交回执','场景四从失败测试到代码评审'],
] as const;
