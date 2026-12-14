// A synthetic ledger. In this exercise the approval permits exactly one credit,
// and a compensating entry never erases the original event.
export const approval = { ticket: 'R42', id: 'P7', version: 'v1', amount: 80 };
export type Entry = {
  id: string;
  when: string;
  operation: string;
  version: string;
  amount: number;
  reverses?: string;
};

export function auditRefund(entries: readonly Entry[]) {
  const net = entries.reduce((sum, entry) => sum + entry.amount, 0);
  const refunds = entries.filter(entry => !entry.reverses && entry.amount > 0);
  const approved = refunds.length === 1 && refunds[0].version === approval.version
    && refunds[0].amount === approval.amount;
  return { net, count: refunds.length, pass: approved && entries.length === 1 };
}

const a: Entry = { id: 'A', when: '周一 16:21', operation: 'F42', version: 'v1', amount: 80 };
const b: Entry = { ...a, id: 'B', when: '周二 09:01', operation: 'F43' };
const reversal: Entry = { ...b, id: 'C', when: '周二 09:05', operation: 'C43', amount: -80, reverses: 'B' };

export const refundCases = [
  {
    entries: [a, b, reversal],
    explanation: 'C 冲正了 B，净额回到 80 元。A 和 B 仍是同一张工单下的两笔退款，只看余额会放过这次重复执行。',
    lesson: '为什么要核对交易次数', target: '#可观测性与评估',
  },
  {
    entries: [a],
    explanation: '只找到 A 一笔退款，版本与金额都和审批 P7 一致。即使进程没拿到回执，也应先用 F42 查到 A，再补记本地结果。',
    lesson: '找回提交凭据', target: 'durable-execution/#三份记录回答三个问题',
  },
  {
    entries: [a, b],
    explanation: '第一笔已入账，丢失回执后却换用 F43 重发。这次应按原操作编号查证，结果不明时先停下来对账。',
    lesson: '模拟回执丢失', target: 'durable-execution/#exercise',
  },
  {
    entries: [{ ...b, version: 'v2', amount: 90 }],
    explanation: 'P7 只批准了 v1 的 80 元。新版改成 90 元，即使沿用审批号，也应在写入前重新确认，再核对有无旧交易。',
    lesson: '确认与内容版本', target: 'security-governance/#人工确认应对应哪份内容',
  },
];
