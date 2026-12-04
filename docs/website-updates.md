# 日常网站更新手册

在本仓库打开 Codex，切换到 Sol 后直接说 **“更新一下网站”**。新会话从根目录的 [AGENTS.md](../AGENTS.md) 找到本手册，所需进度都能从仓库和 GitHub 恢复。也可以直接说 **“按 docs/website-updates.md 更新一下网站。”**

GitHub Actions 每天北京时间 **09:17** 计划采集官方订阅，有变化时将候选写入 `discovery-data` 分支的 `candidates.json`。你发出更新指令后，当前会话里的模型负责阅读原文、编辑和测试。你在 GitHub 审核内容 PR，合并到 `main` 后由 GitHub Pages 发布。采集独立于本机，积压可以跨天处理。[采集工作流](../.github/workflows/update-discovery.yml) · [发布工作流](../.github/workflows/pages.yml)

## 1. 接手前查看采集和审核进度

以下命令都从仓库根目录运行。使用 Node.js 24、npm、Git 和已登录本仓库账号的 GitHub CLI。新检出或依赖锁文件变更后运行 `npm --prefix site ci`。

```sh
git status --short --branch
gh pr list --base main --state open --json number,title,headRefName,url
gh run list --workflow update-discovery.yml --branch main --limit 3 --json databaseId,status,conclusion,createdAt,event
git fetch origin refs/heads/main:refs/remotes/origin/main refs/heads/discovery-data:refs/remotes/origin/discovery-data
```

- **已有待审内容 PR**，先看其范围和检查结果，向用户给出已有 PR 链接。新候选继续留在队列里。用户要求修改这份稿件时，在原分支继续，这样同一时间只需审核一份日常内容 PR。
- **采集正在运行**，等归档任务完成后重新获取数据分支。若预定时间已过而最新成功记录仍是昨天，可以用 `gh workflow run update-discovery.yml --ref main` 补采一次，按返回的运行链接确认结果。成功运行也可能没有新提交，每次运行的 `official-update-review` 附件会保留 30 天，里面列有各来源的状态。若拉取归档失败，先恢复访问或报告使用的快照日期。
- **可以开始新一批**，保留工作区的已有改动，从最新 `origin/main` 建立独立编辑分支。工作区有其他任务时使用独立 Git 工作树。

## 2. 读取待办并核对原文

```sh
npm --prefix site run --silent updates:inbox
```

在本批编辑分支运行这个命令。它读取刚获取的候选，并结合**当前检出版本**的 [行业动态](../INDUSTRY.md) 和 [编辑决定](../site/editorial-decisions.json) 过滤已处理项。在旧分支上读取，已经收录的文章可能再次出现。

先看“待跟进”和“元数据有变化，待复核”的条目，结合新增候选选择本批最有价值的变化。打开官方原文，核对**原始发布日期、受影响的版本或产品、变化的具体行为**。再用项目名、别名或原文 URL 搜索 `INDUSTRY.md` 和 `resources/items/`，对照站内已有表述。订阅更新时间有助于发现修订，文章的发布日期以原文为准。

例如，AWS 的托管 Harness 公告同时提到 AgentCore Runtime 与 Strands。可以在动态下关联两篇详情。若 Runtime 详情已经写清适用范围，保留原文即可，托管 Harness 的新功能只在对应的动态里说明。

## 3. 将编辑结论写到正确的位置

| 核对结果 | 写入位置与做法 |
| --- | --- |
| 值得作为行业进展收录 | 在 `INDUSTRY.md` 的本站核验日期下写一条中文摘要，附官方原文、原文发布日期和现有主题。原文明确涉及已有资源时，在条目下缩进列出对应的 `resources/items/<slug>.md` 链接。规范化原文 URL 用于识别已收录项。 |
| 已有资料的说法需要修订 | 修改对应 `resources/items/<slug>.md` 的具体段落并附一手来源。完整复核整篇介绍后才填写 `reviewedAt`。`status.checked` 只对应一次具体状态核验。资源文件改动后运行 `npm --prefix site run resources:sync`。 |
| 旧文重推、重复线索或本版已处理 | 在 `site/editorial-decisions.json` 按候选的 `url` 更新一条记录，原样使用本次 `fingerprint`，设 `status` 为 `skip`，用 `reason` 说明判断。 |
| 原文暂时打不开，或版本、适用范围仍待确认 | 以相同格式记录 `follow`，在理由里写清下次要核实的问题。未审到的候选留在队列里。 |

读者能看到的变更同步写入 [更新日志](../CHANGELOG.md)。同一天合用一个日期标题，正文链接到本批动态或资源。改完再运行一次 `updates:inbox`，确认已收录与略过的条目移出待办，需要跟进的条目仍可找到。没有值得发布的变化时，向用户说明筛选结果即可。[Markdown 格式与收录标准](../CONTRIBUTING.md)

## 4. 验证并送审

```sh
git diff --check
npm --prefix site run check
npm --prefix site test
npm --prefix site run build
npm --prefix site run test:browser
```

构建会检查资源索引、动态与详情页的双向链接。浏览器测试使用本机 Chrome 或 Chromium，必要时用 `CHROME_BIN` 指定可执行文件。若某一步失败，先读对应日志，再修复或针对已确认的环境问题重试。

把本批相关文件提交到编辑分支并推送，创建一个以 `main` 为目标的 PR。说明读者会看到什么、为什么修改，附官方原文和测试结果。用 `gh pr checks <PR编号> --watch` 确认远端检查，向用户交付 **PR 链接、内容摘要和检查结果**，此时状态为“待审核”。[待审核 PR](https://github.com/aweng126/awesome-agentic-infra/pulls) · [一次完整的内容更新示例](https://github.com/aweng126/awesome-agentic-infra/pull/1)

用户合并后，按合并提交核对 `pages.yml` 的发布任务。只有部署成功且正式页面能看到本批条目时，才报告“已上线”。可从本期动态打开资源详情，再沿“相关行业动态”返回，核对双向链接。[Pages 运行记录](https://github.com/aweng126/awesome-agentic-infra/actions/workflows/pages.yml) · [正式站点行业动态](https://blog.kingwen.cn/awesome-agentic-infra/industry/)
