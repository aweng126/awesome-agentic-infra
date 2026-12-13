---
name: "DeltaBox: Millisecond-Scale Sandbox Checkpoint and Rollback for Stateful AI Agents"
summary: 面向 Agent 树搜索与强化学习采样中的高频状态探索，通过 DeltaFS 管理文件状态、DeltaCR 从冻结的进程模板快速恢复，并由协调器保证文件系统与内存检查点的一致性。获得 [ATC 2026 最佳论文奖](https://atc.sigops.org/2026/accepted.html)。
type: paper
topic: sandbox-and-execution
aliases: ["DeltaBox", "Delta Box", "Scaling Stateful AI Agents with Millisecond-Level Sandbox Checkpoint/Rollback"]
keywords: ["沙盒", "ATC26", "ATC 2026", "沙箱检查点", "checkpoint", "rollback", "DeltaFS", "DeltaCR", "树搜索"]
url: https://arxiv.org/abs/2605.22781
anchor: resource-deltabox
order: 7
publication: 2026，ACM SIGOPS ATC（最佳论文奖）
updatedAt: '2026-12-14'
reviewedAt: '2026-12-03'
links:
  - label: 论文（arXiv）
    url: https://arxiv.org/abs/2605.22781
  - label: 作者项目页
    url: https://dongyunpeng-sjtu.github.io/deltabox/
  - label: ATC 2026 官方论文与奖项列表
    url: https://atc.sigops.org/2026/accepted.html
  - label: 获奖公告（IPADS）
    url: https://ipads.sjtu.edu.cn/zh/news/
---

## 研究问题

当搜索算法从一个中间状态试走多个分支时，每条分支都要从相同的工作文件和进程状态出发。连续两步之间可能只改动少量数据，完整复制整个环境会消耗探索预算。

## 主要工作

DeltaBox 将文件变化交给 DeltaFS 跟踪，由 DeltaCR 保存进程执行状态，状态管理器协调两者。这样，从一个搜索节点恢复时，进程读到的文件与它在该节点的内存相对应。[作者项目页](https://dongyunpeng-sjtu.github.io/deltabox/)

### 为什么单独保存文件还不够

假设测试进程已把配置 A 读入内存，随后 Agent 将文件改为 B 并重新加载。如果回滚只把磁盘恢复为 A，下一次测试可能仍在验证 B。反过来，恢复旧进程却给它一套新文件，也会得到难以解释的结果。树搜索里的两个子节点若从不同状态起步，分数就难以比较。

| 要恢复的对象 | 建立分支时的观察点 | 返回父节点后核对 |
| --- | --- | --- |
| 文件 | 记录配置摘要和一份临时文件名 | 原配置可读，子分支新增文件不可见 |
| 进程 | 记录内存中已加载的版本和计数器 | 读取的是父节点的值 |
| 外部服务 | 记录另一个系统签发的回执 | 单独查询，不能假定回执消失 |

前两行描述进程与文件必须一起复原的原因。最后一行是应用层的边界测试。若分支会创建工单，先把工单系统换成隔离的模拟服务，沿[长任务恢复](../../notes/durable-execution.md)的回执流程核对重复写入。

### 读懂“零等待”的前提

[论文表 3](https://arxiv.org/pdf/2605.22781#page=12)拆分了 SWE-bench 蒙特卡洛树搜索轨迹回放中的各项成本。下面只取 Agent 感受到的阻塞时间，单位为毫秒。检查点列扣除了和模型推理重叠的部分。

| 对照路径 | 检查点额外等待 | 恢复阻塞 |
| --- | ---: | ---: |
| CRIU + 文件复制 | 91.1 | 613.2 |
| DeltaBox，进程模板可用 | 0 | 1.86 |
| DeltaBox，模板已被淘汰 | 同一检查点流程 | 9.29 |

保存时，后台仍要处理进程状态。推理时间覆盖了保存过程，下一次动作就不用再等。恢复时，有模板可以直接派生进程，模板被淘汰则走 CRIU 恢复路径。调低模型延迟或缩小模板预算，都可能改变这组数字的含义。完整的单次操作耗时可另查[表 2 的逐事件均值](https://arxiv.org/pdf/2605.22781#page=11)。

## 适用场景

作者用 SWE-bench 轨迹回放和强化学习分支采样测试高频回滚。项目页给出的检查点和恢复延迟分别为 14 毫秒和 5 毫秒。复现实验时应注明内核版本、预热模板、状态改动量和分支数，并分别记录每次恢复的延迟及整个任务的用时。[实验设置与结果](https://dongyunpeng-sjtu.github.io/deltabox/)

### 先验证正确性，再量收益

1. 在相同父节点上分出两条路径。第一条修改文件和常驻计数器，第二条只读。交换顺序再运行，确认只读路径的结果一致。
2. 固定同一组动作和输入，让回滚分别集中在最近节点和较早节点。分开统计模板保留与被淘汰时的恢复次数、内存峰值和尾延迟。
3. 将两组轨迹各跑一次短推理间隔和长推理间隔。记录总耗时以及下一步已经准备好、却仍在等检查点完成的时间。

这是根据论文设计的复核思路。一个只在任务结束时归档文件的系统很少重复回到同一父节点，先量清回滚在整个任务里的占比，再决定是否需要保留进程模板。

## 论文与实现

可以先读论文的文件与进程一致性设计，再对照作者展示的轨迹和基线。对于会向外部服务写入数据的应用，需单独验证这些外部操作的处理方式。[论文](https://arxiv.org/abs/2605.22781) · [会议论文及奖项](https://atc.sigops.org/2026/accepted.html)
