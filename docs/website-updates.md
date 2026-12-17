# 日常网站更新手册

在本仓库打开 Codex，切换到 Sol 后直接说 **“更新一下网站”**。新会话从根目录的 [AGENTS.md](../AGENTS.md) 找到本手册，所需进度都能从仓库和 GitHub 恢复。也可以直接说 **“按 docs/website-updates.md 更新一下网站。”**

GitHub Actions 每天北京时间 **09:17** 计划采集官方订阅，有变化时将候选写入 `discovery-data` 分支的 `candidates.json`。采集独立于本机，积压可以跨天处理。你说**“更新一下网站”**，即授权当前会话筛选候选、核对全站影响、编辑并测试，将一批日常内容通过一个 PR 合并到 `main`，直到在正式页面验收。你说**“先给我看”**，则把改动留在草稿 PR，等你明确同意后再发布。[采集工作流](../.github/workflows/update-discovery.yml) · [发布工作流](../.github/workflows/pages.yml)

## 1. 接手已有工作

以下命令都从仓库根目录运行。使用 Node.js 24、npm、Git 和已登录本仓库账号的 GitHub CLI。新检出或依赖锁文件变更后运行 `npm --prefix site ci`。

```sh
git status --short --branch
gh pr list --base main --state open --json number,title,headRefName,url
gh run list --workflow pages.yml --branch main --event push --limit 3 --json databaseId,headSha,status,conclusion,url
gh run list --workflow update-discovery.yml --branch main --limit 3 --json databaseId,status,conclusion,createdAt,event
git fetch origin refs/heads/main:refs/remotes/origin/main refs/heads/discovery-data:refs/remotes/origin/discovery-data
```

- **已有本项目维护者发起的日常更新 PR**，先读改动、讨论和检查结果，确认是同一批工作，再在原分支续做，完成下面的检查与发布。保留明确要求先审的草稿，其他贡献者的 PR 或无关任务按各自的约定处理。
- **上一批已经合并**，若发布仍在运行或上次会话中断，按第 5 步核对该合并提交的部署与正式页面，再处理新候选。
- **采集正在运行**，等归档任务完成后重新获取数据分支。若预定时间已过而最新成功记录仍是昨天，可以用 `gh workflow run update-discovery.yml --ref main` 补采一次，按返回的运行链接确认结果。成功运行也可能没有新提交，每次运行的 `official-update-review` 附件会保留 30 天，里面列有各来源的状态。若拉取归档失败，先恢复访问或报告使用的快照日期。
- **可以开始新一批**，保留工作区的已有改动，从最新 `origin/main` 建立独立编辑分支。工作区有其他任务时使用独立 Git 工作树。

## 2. 读取待办并核对原文

```sh
npm --prefix site run --silent updates:inbox
```

在本批编辑分支运行这个命令。它读取刚获取的候选，并结合**当前检出版本**的 [行业动态](../INDUSTRY.md) 和 [编辑决定](../site/editorial-decisions.json) 过滤已处理项。在旧分支上读取，已经收录的文章可能再次出现。

先看“待跟进”和“元数据有变化，待复核”的条目，结合新增候选选择本批最有价值的变化。打开官方原文，核对**原始发布日期、受影响的版本或产品、变化的具体行为**。用原文 URL 核对已有收录，再用产品名、别名和能力概念查找受影响的页面。订阅更新时间有助于发现修订，文章的发布日期以原文为准。

订阅有日期和有效原文链接、却没有标题时，候选的 `title` 为空，报告标明“订阅缺标题”。打开原文核对标题和正文日期，按内容决定是否收录。不要把链接路径、提示文字或订阅日期当作文章事实。若来源后来补齐标题，按元数据变动复核并保留原链接。

核对 Kimi 会话工作树时，可以从仓库根目录用下面的命令查找相关表述。

```sh
rg -ni 'Kimi Code|kimi-cli|worktree|工作树|并行会话' INDUSTRY.md resources notes README.md site/src/pages/index.astro site/src/lib/topic-metadata.ts
```

| 阅读位置 | 编辑时判断什么 |
| --- | --- |
| [行业动态](../INDUSTRY.md)及 `resources/items/` | 原文是否已收录或作过实质修订？是否明确涉及已有资源？核对详情中的行为、版本、使用条件，以及供对比页读取的 `capabilities` 与来源。 |
| `resources/<topic>.md` 与[专题导览](../notes/README.md) | 阅读主题范围、方案对比表与相关指南。只要变化会影响读者对能力边界或选型的判断，就在原段落修订并附一手来源。主题里的自动生成清单由同步命令更新。 |
| [技术演进脉络](../notes/agentic-infra-evolution.md) | 新证据是否改变了旧做法的适用条件、任务交接方式或验收办法？定位到具体问题，按[维护说明](content-depth.md#维护技术演进脉络)判断是补证据、改结论还是增写一个转折。回读关联的 R42 阶段、复测和年度导读。 |
| [领域导览](../notes/agentic-infra-overview.md)、[参考架构](../notes/agentic-infra-reference-architecture.md)与首页导言 | 新事实是否改变了跨产品的结论、组件职责或读者入口？单一产品的版本细节通常放在资源详情或动态即可。 |

独立 Git 工作树影响同一仓库的并行编辑。关于进程隔离的判断仍需沙箱证据。LangSmith 将业务结果写回执行记录的案例，则可对照[观测与评估导览](../notes/observability-evaluation-landscape.md)的“从执行记录到改进闭环”，判断是否有助于解释如何挑选回归样例。编辑在 PR 里简述本批实际修订的位置，以及查过而保留原结论的关键页面和原因。

## 3. 将编辑结论写到正确的位置

| 核对结果 | 写入位置与做法 |
| --- | --- |
| 值得作为行业进展收录 | 在 `INDUSTRY.md` 的本站核验日期下写一条中文摘要，附官方原文、原文发布日期和现有主题。原文明确涉及已有资源时，在条目下缩进列出对应的 `resources/items/<slug>.md` 链接。规范化原文 URL 用于识别已收录项。 |
| 已有资料的说法需要修订 | 修改对应 `resources/items/<slug>.md` 的具体段落并附一手来源。完整复核整篇介绍后才填写 `reviewedAt`。`status.checked` 只对应一次具体状态核验。资源文件改动后运行 `npm --prefix site run resources:sync`。 |
| 旧文重推、重复线索或本版已处理 | 在 `site/editorial-decisions.json` 按候选的 `url` 更新一条记录，原样使用本次 `fingerprint`，设 `status` 为 `skip`，用 `reason` 说明判断。 |
| 原文暂时打不开，或版本、适用范围仍待确认 | 以相同格式记录 `follow`，在理由里写清下次要核实的问题。未审到的候选留在队列里。 |

按[工程知识库编辑指南](content-depth.md)判断本次变化需要补充的示例、限制与验证方法。先对照旧结论，遇到行为变化就改写原段落。单个版本的琐碎修复不在详情中逐日追加。实质改动资源正文后记录 `updatedAt`，保留独立的完整核验日期。多版本兼容关系可以参考 [Qwen Code 对照表](../resources/items/qwen-code.md#typescript-sdk-与内置-cli-对照)。

在导览或主题介绍引用动态时，使用同一官方原文 URL。演进节点还要核对原文日期，发布前试一次从动态进入该节点再返回。构建会把动态关联到引用它的章节。专题介绍具体项目时，使用站内资源 Markdown 链接，资源详情会生成指回该段的入口。发布前检查它们是否确实指向讨论该问题的章节，避免为了产生回链而重复粘贴资料。

读者能看到的变更同步写入[更新日志](../CHANGELOG.md)。同一天合用一个日期标题，正文链接到本批动态、资源或导览。首页动态预览、主题动态入口、搜索索引和资源详情中的动态回链由构建生成，RSS 读取更新日志。检查这些入口能否找到相应内容。[Markdown 格式与收录标准](../CONTRIBUTING.md)

改完再运行一次 `updates:inbox`，确认已收录与略过的条目移出待办，需要跟进的条目仍可找到。若只有新增的 `skip` 或 `follow` 决定，按本批 PR 保存记录，向用户说明筛选结果。若连编辑记录也没有变化，直接结束本次更新。

## 4. 验证并合并本批内容

```sh
git diff --check
npm --prefix site run check
npm --prefix site test
npm --prefix site run build
npm --prefix site run test:browser
```

构建会检查资源索引、动态与详情页的双向链接。浏览器测试使用本机 Chrome 或 Chromium，必要时用 `CHROME_BIN` 指定可执行文件。若某一步失败，先读对应日志，再修复或针对已确认的环境问题重试。

在编辑分支按主题保存提交，推送到本批唯一的 PR。PR 说明写清读者会看到的变化、相关页面的编辑判断、官方原文和测试结果。栏目重构、批量删除或更改发布权限超出日常编辑范围，把这些改动单独留给用户确认。证据不足的候选留待跟进，其余有依据的内容可以继续发布。[内容更新示例](https://github.com/aweng126/awesome-agentic-infra/pull/1)

日常更新由当前会话执行合并。在本批已审阅并推送的分支上，等待 **Check and build** 成功、其余检查通过且 PR 可合并。如果分支产生新提交，重新检查差异和结果。草稿按用户的审稿约定保留。日常发布使用普通合并权限。

```sh
pr=$(gh pr view --json number --jq '.number')
reviewed_sha=$(git rev-parse HEAD)
gh pr checks "$pr" --watch &&
  test "$(gh pr checks "$pr" --json workflow,name,state --jq '.[] | select(.workflow == "Build and deploy website" and .name == "Check and build") | .state')" = SUCCESS &&
  gh pr merge "$pr" --merge --match-head-commit "$reviewed_sha"
```

## 5. 验收正式页面

从 PR 获取实际合并提交号，找到这个提交触发的 `main` 发布运行。刚合并时若查不到，稍后重查。将返回的 `databaseId` 记为 `run_id`，用 `gh run watch "$run_id" --exit-status` 跟踪结果。

```sh
merge_sha=$(gh pr view "$pr" --json mergeCommit --jq '.mergeCommit.oid')
gh run list --workflow pages.yml --branch main --event push --commit "$merge_sha" --json databaseId,status,conclusion,url
```

确认 **Publish to GitHub Pages** 成功，再从正式域名打开本批更改的页面，检查新增或修订的具体文字。动态关联了资源时，从动态点进资源详情，再沿“相关行业动态”返回同一条。改了专题或对比结论时，核对对应段落或能力字段。若正式页面仍是旧版，稍后复查。若发布失败，查看对应运行日志，修复或重试后再验收。[Pages 运行记录](https://github.com/aweng126/awesome-agentic-infra/actions/workflows/pages.yml) · [正式站点行业动态](https://blog.kingwen.cn/awesome-agentic-infra/industry/)

在与发布提交一致的工作区完成构建后，可以对照正式站和本地页面。命令只访问本次构建的站点地图中列出的地址。默认检查首页，传入相对路径检查改动页，跨站改动可使用 `--all`。

```sh
npm --prefix site run verify:live -- / compare/ resources/cedar/
npm --prefix site run verify:live -- --all
npm --prefix site run test:browser -- --live
```

`verify:live` 核对标题、规范地址、正文和正文链接。HTTP 200 但正文为空同样记为错误，只重试异常页面。若仍失败，区分内容版本不符、响应为空和连接失败。对照 Pages 产物并在正式域名复测，不能只按工作流状态报告成功。涉及搜索、筛选、收藏或演练的改动还需要浏览器交互检查。

验收后回复用户本批内容、受影响的页面、正式页面链接和 PR。仅更新了编辑记录时说明本次筛选结果。发布受阻时说明实际进度、原因和对应运行链接，只有确认读者能看见更新时才报告“已上线”。
