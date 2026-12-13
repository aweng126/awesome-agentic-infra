export const faults = {
  before: '请求未到达',
  lost: '已创建，回执丢失',
  saved: '回执已保存',
};
export const strategies = {
  retry: '未收到回执就重发',
  reconcile: '先核对，再用原键提交',
  hold: '目标不可查，转人工',
};

/** A single writer, a stable request payload, no in-flight operations. */
export function simulateRecovery(fault: keyof typeof faults, strategy: keyof typeof strategies) {
  const tickets = fault === 'before' ? 0 : 1;
  if (fault === 'saved') return {
    count: 1, state: '已交付', action: '读取本地回执 T-01，无须调用工单服务。',
    lesson: '结果已持久化。重复调度同一操作时，直接返回原编号。',
  };
  if (strategy === 'hold') return {
    count: tickets, state: '待核对', action: '保持原请求标识，记录责任人，暂停写入。',
    lesson: '演练能看到工单数，调用方却无法查询。保留未决状态，等目标恢复后再查。',
  };
  if (strategy === 'retry') return {
    count: tickets + 1, state: tickets ? '重复交付' : '已交付',
    action: tickets ? '当作新请求提交，生成 T-02。' : '当作新请求提交，生成 T-01。',
    lesson: tickets ? '本地只有 T-02，目标却有两张工单。切换恢复策略，观察差异。'
      : '这次恰好没有重复。试试将中断位置改成“已创建，回执丢失”。',
  };
  return {
    count: 1, state: '已交付', action: tickets ? '查到 T-01，补记回执。' : '核对无记录，用原操作键提交，收到 T-01。',
    lesson: '假设目标支持可靠查询和原子去重，同一键仍有效，提交内容未变。查询结果滞后时不能仅靠空结果判断。',
  };
}
