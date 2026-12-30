---
name: vLLM-Router
summary: 为多个 vLLM 工作进程分配推理请求。可结合前缀缓存与负载选副本，在多轮工具调用之间跟踪同一项任务，并分别调度预填充和解码。
type: project
topic: inference-and-model-serving
role: inference-orchestration
delivery: self-hosted
aliases: ["vLLM Router", "vllm-router"]
keywords: ["Program Scheduling", "跨轮调度", "KV 感知路由", "会话亲和性", "预填充与解码分离"]
url: https://github.com/vllm-project/router
anchor: resource-vllm-router
order: 7
links:
  - label: 项目仓库
    url: https://github.com/vllm-project/router
  - label: 跨轮调度
    url: https://github.com/vllm-project/router/blob/f5dfdbf80fdacae01d32f0e933693a9fc0727c1d/docs/program_scheduling/program-scheduling.md
  - label: 接入约定
    url: https://github.com/vllm-project/router/blob/f5dfdbf80fdacae01d32f0e933693a9fc0727c1d/docs/program_scheduling/agent-integration.md
  - label: 分离部署
    url: https://github.com/vllm-project/router/blob/f5dfdbf80fdacae01d32f0e933693a9fc0727c1d/docs/program_scheduling/pd-program-scheduling.md
  - label: 官方测试
    url: https://vllm.ai/blog/2026-12-28-vllm-router-agent-aware-scheduling
maintainer: vLLM 项目社区
form: 开源推理请求路由与调度服务
license: Apache-2.0
updatedAt: '2026-12-30'
reviewedAt: '2026-12-30'
capabilities:
  - id: kv-aware-routing
    scope: 可根据可复用前缀和当前负载选择工作进程。跨轮调度需要启用相应配置，并让路由器识别同一任务。
    source: https://vllm.ai/blog/2026-12-28-vllm-router-agent-aware-scheduling
  - id: prefill-decode-separation
    scope: 在预填充和解码分离部署时，路由器可分别选择两类工作进程。跨轮调度、远程缓存复用和自动保留各有开关。
    source: https://github.com/vllm-project/router/blob/f5dfdbf80fdacae01d32f0e933693a9fc0727c1d/docs/program_scheduling/pd-program-scheduling.md
---

## 背景与目标

一批代码助手读完同一个仓库，各自去运行测试。推理服务暂时收不到新请求。若立刻把空出的容量都分给新任务，测试结束的那一刻，原来的助手可能一起回来排队。

[vLLM-Router](https://github.com/vllm-project/router) 位于客户端和 [vLLM](vllm.md) 工作进程之间。模型服务负责计算，路由器决定请求送往哪个副本、何时放行。当一项任务会多次回来时，路由器还能把这些请求关联成一个 Program。

## 核心能力

- **选择副本**　对照前缀能复用多少、各副本还有多少排队工作。已有完整前缀的副本也可能晚于空闲副本开始回答。[路由策略与测试](https://vllm.ai/blog/2026-12-28-vllm-router-agent-aware-scheduling)
- **跨轮调度**　工具运行期间可以暂时保留这项任务的调度资格。到期后归还逻辑容量，下一轮再申请。物理缓存块由引擎管理，保留资格无法保证下次命中。[调度说明](https://github.com/vllm-project/router/blob/f5dfdbf80fdacae01d32f0e933693a9fc0727c1d/docs/program_scheduling/program-scheduling.md)
- **分离部署**　预填充阶段需要处理新增输入，解码阶段需要持续读写缓存。可以优先把后续轮次送到原解码副本，逐轮决定在哪里预填充。[分离部署说明](https://github.com/vllm-project/router/blob/f5dfdbf80fdacae01d32f0e933693a9fc0727c1d/docs/program_scheduling/pd-program-scheduling.md)

## 核心概念与工作方式

一个请求只有一次到达时间，一个 Program 却可能在等待测试、读取日志后多次返回。让它始终占着容量，会让其他请求等得更久。过早放弃原来的位置，又可能使短暂离开的任务重新排队。

下面的接口以[本次核对的代码版本](https://github.com/vllm-project/router/tree/f5dfdbf80fdacae01d32f0e933693a9fc0727c1d)为准。独立命令行通过 `--enable-program-scheduling` 启用跨轮调度。默认从请求体里的 `vllm_xargs.agentic_context` 识别参与调度的请求。启用开关和业务请求带齐上下文要分别检查。[官方接入约定](https://github.com/vllm-project/router/blob/f5dfdbf80fdacae01d32f0e933693a9fc0727c1d/docs/program_scheduling/agent-integration.md)

| 模拟事件 | program_id | step_id | 预期 |
| --- | --- | --- | --- |
| 请求分析失败日志 | test-17 | 1 | 开始跟踪这项任务 |
| 网络中断，重试同一逻辑步骤 | test-17 | 1 | 保留步骤编号，单独计入请求尝试次数 |
| 带着工具输出再次调用模型 | test-17 | 2 | 识别为同一任务的下一步 |
| 另一个用户也提交相同日志 | test-18 | 1 | 用独立任务编号，分别调度 |

`expected_resume` 表示是否还预计有下一轮。工具是否需要执行尚未确定时，官方建议保留继续的可能，只在确定为最后一次模型请求时声明结束。相同的步骤编号也不能替业务系统去重。

## 使用场景与接入方式

已有多个模型副本、会话之间的工具等待长短不一时，先采集一批真实时间间隔。只用单个副本且没有明显排队时，可以先排查输入长度和模型计算，不必为了测试引入新的部署层。

### 等两秒还是立即让出位置

设有两个逻辑名额。甲去运行测试，乙仍在生成，丙同时到达。假设丙需要独占一个名额 3 秒，乙在这段时间内不结束，忽略所有切换开销。下面的 2 秒是演示用的固定保留时间。

| 甲何时回来 | 立即释放甲的名额 | 为甲最多保留 2 秒 |
| --- | --- | --- |
| 0.5 秒后 | 丙先运行，甲还要等 2.5 秒 | 甲可以接续，丙要等甲再次让出名额 |
| 8 秒后 | 丙在第 3 秒完成，甲回来时有空位 | 丙等到第 2 秒才开工，第 5 秒完成，甲没有少等 |

短等待时，保留名额让甲更快恢复，代价由丙承担。长等待时，空留的两秒只推迟了丙。真实实现可用历史间隔估计保留收益。比较两种策略时同时统计返回任务和新任务的等待，再看整批交付时间。[查看一次真实回放](../../notes/inference-serving.md#命中率相同为什么排队时间不同)
