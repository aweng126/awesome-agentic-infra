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

## 适用场景

作者用 SWE-bench 轨迹回放和强化学习分支采样测试高频回滚。项目页给出的检查点和恢复延迟分别为 14 毫秒和 5 毫秒。复现实验时应注明内核版本、预热模板、状态改动量和分支数，并分别记录每次恢复的延迟及整个任务的用时。[实验设置与结果](https://dongyunpeng-sjtu.github.io/deltabox/)

## 论文与实现

可以先读论文的文件与进程一致性设计，再对照作者展示的轨迹和基线。对于会向外部服务写入数据的应用，需单独验证这些外部操作的处理方式。[论文](https://arxiv.org/abs/2605.22781) · [会议论文及奖项](https://atc.sigops.org/2026/accepted.html)
