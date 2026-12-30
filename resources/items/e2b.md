---
name: E2B
summary: 面向 Agent 的沙箱平台，通过 SDK 和环境模板管理 Linux microVM，支持暂停恢复和状态快照；提供 E2B Cloud 托管服务及开源单节点自托管 E2B Embed。
type: project
topic: sandbox-and-execution
aliases: []
keywords: ["沙盒", "沙箱", "代码执行", "环境模板", "Linux", "暂停恢复", "内存持久化"]
role: sandbox-service
delivery: hybrid
url: https://docs.e2b.dev/
anchor: resource-e2b
order: 3
links:
  - label: 官网
    url: https://e2b.dev/
  - label: 代码仓库
    url: https://github.com/e2b-dev/E2B
  - label: 文档
    url: https://docs.e2b.dev/
  - label: 模板快速开始
    url: https://docs.e2b.dev/template/quickstart
  - label: 更新记录
    url: https://docs.e2b.dev/changelog
  - label: 开源运行时
    url: https://github.com/e2b-dev/runtime
  - label: E2B Embed 发布说明
    url: https://e2b.dev/resources/introducing-e2b-embed
maintainer: E2B 团队与社区
form: 托管沙箱服务、开源 SDK 与单节点自托管运行时
license: Apache-2.0（SDK 与开源 Runtime）
status:
  label: E2B Cloud 与 E2B Embed 均已提供
  source: https://e2b.dev/resources/introducing-e2b-embed
  checked: '2026-12-03'
updatedAt: '2026-12-30'
reviewedAt: '2026-12-03'
capabilities:
  - id: environment-lifecycle
    scope: 提供 Linux 沙箱的创建、暂停、恢复和终止管理，运行与保留期限取决于平台配置。
    source: https://docs.e2b.dev/sandbox
  - id: environment-template
    scope: 模板描述基础镜像与应用依赖，为新环境提供一致的初始状态。
    source: https://docs.e2b.dev/template/quickstart
  - id: execution-state-preservation
    scope: 完整暂停可保存内存与文件。自动暂停若退回仅文件系统模式，恢复后需重建进程。两种模式均要重连外部客户端。
    source: https://e2b.dev/resources/which-sandbox-can-pause-and-resume-a-coding-agent
  - id: execution-isolation
    scope: 官方将 Cloud 与单节点 Embed 的沙箱隔离描述为 Firecracker microVM，两者的运维责任不同。
    source: https://e2b.dev/resources/introducing-e2b-embed
  - id: filesystem-persistence
    scope: 暂停可选择只保存文件系统，恢复时重新引导，进程内存不随该模式保留。
    source: https://docs.e2b.dev/sandbox/persistence
---

## 背景与目标

E2B 为 Agent 提供可通过程序创建和管理的沙箱，用于运行生成的代码、处理数据和调用工具。应用通过 SDK 操作独立的 Linux 执行环境，把代码运行、文件处理和环境生命周期接入自己的 Agent 流程。2026 年 9 月 30 日，E2B 发布 Embed，将开源 Runtime 与管理界面部署到接入方控制的单台机器。[官方介绍](https://docs.e2b.dev/) · [Embed 发布说明](https://e2b.dev/resources/introducing-e2b-embed)

## 核心能力

- **命令与文件操作**：在沙箱内执行命令、读写文件，并把运行结果传回应用。[文件读写](https://docs.e2b.dev/filesystem/read-write)
- **环境模板**：预先定义基础镜像、依赖、环境变量、文件和启动命令，让新沙箱具有需要的工具环境。[模板说明](https://docs.e2b.dev/template/quickstart)
- **暂停与恢复**：默认暂停保留文件系统和内存，也可选择只保存文件系统；支持设置暂停状态保留期限。[持久化说明](https://docs.e2b.dev/sandbox/persistence)
- **状态快照**：保存运行中的沙箱状态，供后续创建新实例使用；快照与暂停现有实例是不同操作。[快照说明](https://docs.e2b.dev/sandbox/snapshots)
- **生命周期管理**：创建、连接、暂停或终止沙箱，并配置超时后的处理方式。[生命周期文档](https://docs.e2b.dev/sandbox)

## 核心概念与工作方式

Sandbox 是具体执行任务的 Linux 虚拟机；Template 是创建沙箱时采用的环境定义。应用可以从现有模板启动沙箱，也可以通过 CLI 或 SDK 构建包含专用依赖的模板，再按需创建实例。[模板快速开始](https://docs.e2b.dev/template/quickstart)

运行中，应用保存沙箱标识，就可以在后续请求中重新连接环境。任务暂时等待时可以暂停沙箱，继续工作时再恢复；完成后则主动终止并释放资源。暂停保留执行状态，终止意味着结束该沙箱的生命周期。[状态与恢复](https://docs.e2b.dev/sandbox/persistence)

## 使用场景与接入方式

E2B 的常见用途包括代码执行助手、数据分析 Agent，以及需要安装工具、操作项目文件的自动化流程。官方仓库提供 Python 和 JavaScript／TypeScript SDK，也收录与多种模型配合的示例。[官方仓库](https://github.com/e2b-dev/E2B)

使用托管服务时，先取得 API Key，在应用中安装 SDK，再创建沙箱并执行命令或代码。需要专用环境时可以补充自定义模板；需要跨请求继续工作时，可以结合沙箱标识和暂停、恢复接口管理执行环境。[接入示例](https://docs.e2b.dev/)

E2B Embed 面向使用方自行运维的单节点环境，提供 Firecracker microVM、模板及管理界面；其功能范围与托管服务不同，不包含官方发布说明列出的部分密钥、卷和身份管理功能。另有由 E2B 运维、部署在客户云账户内的 BYOC 方式。具体功能与部署责任应分别核对。[Embed 官方说明](https://e2b.dev/resources/introducing-e2b-embed) · [部署方式](https://e2b.dev/)

### 两个沙箱都通过了，为什么补丁合不起来

[E2B 的并行编码示例](https://e2b.dev/resources/how-to-run-many-coding-agents-in-parallel-with-e2b)在每个任务自己的沙箱中检出仓库，记录起始提交，收集差异后再暂停或释放环境。沿用这个分工，做一个只需要本地 Git 的检查。

假设两个临时副本从同一提交出发。甲和乙分别把 `report.txt` 的同一行标题改成不同的文字，各自新增一个测试文件。只看普通的 `git diff` 会漏掉未跟踪的测试。在甲的干净测试副本里，先记下起点，改完后只收集这次要交付的文件。

```sh
base=$(git rev-parse HEAD)
# 修改 report.txt，新增 test-A.txt 后执行下面两行
git add -- report.txt test-A.txt
git diff --cached "$base" > ../A.patch
```

乙将文件名中的 A 换为 B。另备一份同起点的干净副本，分别用 `git apply --check` 核对两份补丁。应用甲以后再检查乙，同一行的上下文已改变，乙无法直接套用。先把两个测试都带到集成版本中，商定标题后再运行。沙箱隔开了工作过程，合并仍要验证共同结果。

本站用三个临时 Git 副本核对了上述差异和冲突，没有启动云端沙箱。真实任务还需把起始提交、补丁和测试结果移到环境之外，确认能读回再回收。

## 先决定保留文件还是保留进程

给一个数据分析助手准备三份状态。第一份是读入磁盘的 CSV，第二份是已经加载到 Python 变量中的表，第三份是数据源那边仍然有效的访问会话。恢复后能列出 CSV 文件，只证明第一份状态存在。还要分别检查计算进程和外部会话。

[暂停说明](https://docs.e2b.dev/sandbox/persistence)区分完整状态与仅文件系统模式。[快照说明](https://docs.e2b.dev/sandbox/snapshots)则描述从同一时间点创建新实例。比较几种做法时，把下一次连接所用的标识也记下来。

| 动作 | 适合的工作 | 验证方式 |
| --- | --- | --- |
| 完整暂停后恢复 | 等待用户确认后继续分析 | 保存沙箱 ID，回到原进程检查内存变量 |
| 仅文件系统暂停 | 重启计算便宜，准备文件耗时 | 复核文件摘要，再从启动入口重建进程 |
| 从快照启动新实例 | 在同一分析起点并行尝试几组参数 | 核对新实例标识，并区分各自的产物目录 |
| 从模板创建 | 每次都应从相同的依赖组合开始 | 验证版本与启动命令，避免带入上个任务的临时数据 |

### 自动暂停后，进程为什么不见了

假设次日接手一份分析。文件摘要和昨天一致，客户端已经断线。第一步先读这一轮的 `sandbox.lifecycle.paused` 事件，再决定要不要重启分析程序。[E2B 的编码助手指南](https://e2b.dev/resources/which-sandbox-can-pause-and-resume-a-coding-agent)说明，若超时后节点持续拒绝内存快照，少数自动暂停会退回仅文件系统模式，事件的 `pause_mode` 会显示 `filesystem`。原来的配置只能说明希望保留什么。

| 现场 | 下一步 | 判断依据 |
| --- | --- | --- |
| 旧连接断了，尚未查到事件 | 重新连接原沙箱，先查原进程和结果文件 | 两种暂停方式都会断开外部连接 |
| 事件记录 `filesystem` | 校验文件后重建进程，从最后确认的步骤继续 | 从磁盘引导无法保留原来的内存变量 |
| 完整暂停后原进程仍在 | 从原进程读取内存标记，检查它是否已交付结果 | 再运行一遍启动脚本可能把已做的工作重复一次 |

需要靠下一次请求唤醒服务时，再核对[按请求自动恢复的条件](https://docs.e2b.dev/sandbox/auto-resume)。显式配置的仅文件系统自动暂停与按请求自动恢复不能一起使用。

### 同一份报表，聊天和 API 为什么接不上

[E2B 记录的 Sakana AI 案例](https://e2b.dev/customers/sakana-ai)中，Sakana Chat 和 Namazu API 都使用预装表格、文档依赖的模板。用户先上传表格画图，再要求换颜色。聊天入口在回合结束时暂停沙箱，下次优先恢复原环境，原环境不可用时另起一个。案例中的聊天快照按 Sakana 的策略保留六个月。Namazu API 则为每次请求创建独立会话，响应结束就关闭它。

把这条流程移到自己的应用时，先用合成表格写入标记 `sheet-17`。在同一对话追加指令，再让一次独立的 API 请求执行相同修改。分别记录环境标识、原表是否可读、导出图能否取回。若新环境只能导入绘图库，却没有原表，就需要由应用重新提供输入或已保存的产物。六个月是客户案例中的选择，不能据此填写自己项目的保留期限。

### 一个不需要模型的状态探针

保存为 `probe.py`，在测试环境中用 Python 3 启动。以下脚本在本地验证过，只使用标准库。要验证托管环境，需自行准备有权限的沙箱，可能产生费用。脚本本身不创建云资源。

```python
from pathlib import Path
from secrets import token_hex

path = Path("sample-state.txt")
if not path.exists():
    path.write_text(token_hex(4))
in_memory = token_hex(4)
for step in range(2):
    print("file", path.read_text(), "process", in_memory, flush=True)
    if step == 0:
        input("按回车继续")
```

同一个进程按回车前后两列都会保持。退出后从同一目录重新运行，文件列保持，进程列重新生成。测试暂停恢复时应连接回原有的执行进程。如果产品或客户端无法重新接管原来的标准输入，就改用可查询状态的测试服务记录这两个值。单纯再次执行 `python3 probe.py` 一定会启动新进程，不能用来否定内存保留。

### 回收与复用的取舍

[21st 的构建案例](https://e2b.dev/customers/21st)把每次复制已有沙箱改成从预制模板启动。相同依赖可以预装，运行时产生的工作则要另存。若要比较这两条路径，先约定新环境必须拿到哪些文件，再从请求创建一直计时到首次通过同一项构建检查。

重复任务只共享依赖时，模板通常比保留每位用户的整个会话更容易管理。一次预处理占用大量时间时，再比较保存状态的成本和重算成本。把暂停保留期限、主动终止和到期后的重建路径一起设计。测试结束后清理专用目录中的脚本和标记文件，核对沙箱、快照各自的留存状态。

若需要在同一个实例标识下退回旧状态，可对照 [Cube Sandbox 的回滚语义](cube-sandbox.md)。如果需求是从一个起点并行创建新环境，阅读 [Daytona 的快照实验](daytona.md)。

## 实验：行数和总额都对，表格还能错在哪里

假设任务只允许给 CSV 重新排序，每行有一个订单号和以分计的金额，所有订单使用同一币种。沙箱作业写出文件后，宿主可以用 [E2B 文件读取接口](https://docs.e2b.dev/filesystem/download)取回内容。在允许下载前，宿主还需要用自己保存的原始输入独立验收。

把以下脚本保存为 `check_rows.py`，运行 `python3 check_rows.py`。脚本只用 Python 3 标准库，直接在内存里模拟三种结果，不需要 E2B 账号，也不会创建文件或启动云环境。

```python
from collections import Counter
from csv import reader
from io import StringIO

def rows(text):
    return [(key, int(cents)) for key, cents in reader(StringIO(text))]

original = rows("A,1200\nB,800\nC,800")
outputs = {
    "仅重排": "C,800\nB,800\nA,1200",
    "重复行": "C,800\nC,800\nA,1200",
    "错金额": "C,800\nB,1200\nA,800",
}
for name, text in outputs.items():
    actual = rows(text)
    missing = Counter(original) - Counter(actual)
    extra = Counter(actual) - Counter(original)
    print(name, len(actual), sum(v for _, v in actual))
    print("缺少", sorted(missing.elements()), "多出", sorted(extra.elements()))
```

三次都显示 3 行、合计 2800 分。比较下面两列，就能看到校验结果为什么不同。

| 结果 | 缺少的原始行 | 多出的行 |
| --- | --- | --- |
| 仅重排 | 无 | 无 |
| 重复行 | B 的 800 分 | 另一条 C 的 800 分 |
| 错金额 | A 的 1200 分、B 的 800 分 | A 的 800 分、B 的 1200 分 |

`Counter` 把“订单号和金额”作为一对，保留每一对出现的次数。只核对编号集合，第三种结果就会漏过。把第一份输出恢复成输入顺序，两边的差集仍然为空。如果任务还要求按特定列排序，需另加顺序检查。

这个例子假定 CSV 无表头、每条订单恰好两列、金额为整数。若任务要合并同类项，应该按约定的分组键从原始输入重新计算预期值。涉及多种币种时分别核算。拿到文件并通过这些检查后，还要依照[表格交付场景](../../notes/agentic-infra-reference-architecture.md#场景二受控表格整理与文件产物)确认接收人和版本。
