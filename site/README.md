# 在线站点

本目录使用 Astro 将仓库内容构建为静态网站。部署完成后的地址为：

**https://blog.kingwen.cn/awesome-agentic-infra/**

项目站点继承账号个人站点的自定义域名 `blog.kingwen.cn`，原地址 `https://aweng126.github.io/awesome-agentic-infra/` 会跳转到上述地址。这是 [GitHub Pages 的域名继承规则](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/about-custom-domains-and-github-pages#using-a-custom-domain-across-multiple-repositories)。本仓库的 **Custom domain** 保持为空即可，路径前缀仍为 `/awesome-agentic-infra/`。

站点在构建时读取根目录的 `resources/`、`notes/`、`SOURCES.md`、`INDUSTRY.md`、`CHANGELOG.md` 和 `CONTRIBUTING.md`。日常整理资源或修改导览时，直接编辑这些 Markdown 文件即可，GitHub 文档和网页共用一份内容。

## 本地开发

使用 Node.js 24 LTS 和随附的 npm；CI 也使用 Node.js 24。Astro 当前要求 Node.js 至少为 22.12，且不支持奇数版本，详见 [Astro 安装要求](https://docs.astro.build/en/install-and-setup/#prerequisites)。

从仓库根目录运行：

```sh
cd site
npm ci
npm run dev
```

访问终端显示的地址，默认是 `http://localhost:4321/awesome-agentic-infra/`。修改仓库内容后若页面未自动刷新，重启开发服务即可。

提交前验证：

```sh
npm run check
npm test
npm run build
npm run test:browser
npm run preview
```

前三个命令分别执行 Astro / TypeScript 检查、内容处理测试和静态构建。`test:browser` 使用已安装的 Chrome / Chromium 及独立临时配置，检查 320–1440px 的真实浏览器布局、键盘与触控相关交互、搜索和表格滚动；需要指定安装路径时设置 `CHROME_BIN`。默认在本机临时服务器测试构建产物，`npm run test:browser -- --live` 可复核正式站点；不会使用已有浏览器会话。Pages 工作流在发布前也执行浏览器冒烟测试。最后一个命令用于查看 `dist/` 中的构建结果，访问地址同样保留 `/awesome-agentic-infra/` 前缀。构建目录和依赖目录由本地或 CI 生成，不需要提交。

## 行业动态阅读

行业动态支持主题、关键词、类型和收录月份交叉筛选，对应 URL 参数为 `topic`、`q`、`kind`、`month`。若筛选条件与单条永久链接冲突，优先显示链接指向的条目。动态引用的官方原文也出现在专题或主题介绍时，自动生成延伸阅读链接。

## 资源收藏

资源卡片和详情页可收藏或取消收藏；资源库“我的收藏”可与关键词、主题、类型和其他筛选条件组合。收藏按稳定资源 slug 存入当前浏览器的 localStorage（`agentic-infra-favorites:v1`），同一站点的页面之间共享，并随刷新保留。清除筛选不会删除收藏；清除浏览器站点存储则会删除收藏。无需登录，不上传、不跨设备同步，收藏筛选 URL 仅表示查看当前浏览器的收藏，不包含任何收藏记录。存储不可用时显示明确提示；不提供个性化选型清单或分享。

## 图表与页面索引

图示在 Markdown 里维护。单元测试先用 Mermaid 验证原始语法，站点在构建时通过 `beautiful-mermaid` 排版流程图和时序图，只输出受支持的 SVG 图形、文字和页内箭头标记。每张图需要单行 `accTitle` 和 `accDescr`。请避免使用依赖 HTML 的标签或未支持的新图形。遇到绘制错误，按文件名与图示序号检查源文，再运行构建。

页面在关闭脚本时仍显示图示、文字说明和可展开的源码。点击图示或“放大图示”打开阅读器，可用加号、减号调整比例，按 `0` 适应窗口，方向键移动视图，按 `Esc` 关闭。浏览器回归还检查主题切换、窗口旋转和返回文章时的位置。

静态构建在同一进程中复用已解析的目录、专题与资源内容。开发预览和独立脚本每次重新读取文件。

页面规范地址和站点地图与页面实际路径一致；输出 [WebSite](https://schema.org/WebSite) / [WebPage](https://schema.org/WebPage) JSON-LD，资料页的最近完整核验日期作为 lastReviewed，资源详情与导览依据可见面包屑生成 BreadcrumbList。不会推断作者、评分或修改日期。404 使用 noindex，页内查询筛选保留资源库的规范路径。

## 更新内容

| 修改目标 | 编辑位置 |
| --- | --- |
| 资源元数据与项目介绍 | 根目录 `resources/items/*.md` |
| 主题范围与方案总览入口 | 根目录 `resources/<topic>.md` 的生成区域之外 |
| 领域导览与方案总览 | 根目录 `notes/*.md` |
| 常读博客、产品更新与研究入口 | 根目录 `SOURCES.md` |
| 内容与站点更新记录 | 根目录 `CHANGELOG.md` |
| 收录规则与贡献方式 | 根目录 `CONTRIBUTING.md` |
| 首页、布局与交互 | 本目录 `src/` |
| 站点域名、路径前缀与仓库地址 | 本目录 `site.config.json` |

部署到其他仓库或路径时，编辑 `site.config.json` 中的 `origin`、`base` 与 `repository`。Astro、Markdown 链接转换和构建检查共用这份配置；`title` 与 `description` 用于站点介绍。

Markdown 内继续使用仓库相对链接，站点构建负责转换对应的网页链接。资源条目格式与收录规则见 [贡献指南](../CONTRIBUTING.md)。

### 主题资源、资源库与导览

- `/topics/` 按核心能力、跨领域能力和关联基础设施组织入口。每个主题可以进入相应的资源、动态、导览与可用对比组。
- `/topics/<slug>/` 组合主题文件的范围说明、资源目录生成的清单及 `## 方案总览` 中的关联链接。项目清单按主要职责组织，保留原有资源定位锚点。
- `/resources/` 读取 `resources/items/*.md` 的名称、简介、别名、关键词和分类，提供搜索与筛选。有完整介绍的资源名称进入站内详情，来源链接保留直达官方资料的入口。
- `/resources/<slug>/` 展示同一资源文件中的完整正文、资料和官方链接；项目、规范等使用相应的介绍模板，没有正文的条目不生成详情页。
- `/notes/<slug>/` 展示领域导览或方案总览全文，正文来自根目录的 `notes/<slug>.md`。

主导航为首页、知识导览、技术主题、资源库、方案对比、行业动态。信息源和更新日志保留原有页面，可从行业动态及页脚进入。资源库可切换紧凑模式并分批显示，筛选按全量计算。方案对比默认展示一组，按角色和能力查看证据范围，移动端可切换回表格。

主题目录收录于站点地图，保留 `#agent-core`、`#cross-cutting`、`#related-infrastructure` 分组锚点。旧的运行时内容锚点继续跳转。首页保留 `/#topics`、`/#related-infrastructure` 和 `/#guides`。

资源详情页、资源库和全站搜索共用同一份资源数据，主题页不复制完整介绍或导览正文。现有 `/topics/<slug>/#resource-*` 定位链接继续有效，供日志、导览引用和全站搜索使用。

### 维护资源目录

资源文件使用 YAML frontmatter，名称、摘要、类型、主题、主来源、固定锚点和顺序是必填元数据。`aliases` 与 `keywords` 补充检索词，`role` 与 `delivery` 分别描述主要职责和交付方式，取值集中在 `src/lib/resource-taxonomy.ts`。`form` 保留面向读者的形态说明，不代替受控分类。资源详情可补充维护方、许可证、附来源与核验日期的状态，以及多种官方入口；格式与分类型正文要求见 [贡献指南](../CONTRIBUTING.md#entry-format)。

从 `site/` 目录运行：

```sh
npm run resources:sync
npm run resources:check
```

第一个命令更新主题 Markdown 的生成区域，使 GitHub 阅读入口与网页保持一致。第二个命令检测元数据、详情内容和索引漂移，`check` 与 `build` 也会执行该检查。开发时主题清单直接由资源目录生成，提交时仍需同步并提交 GitHub 索引。

主题的手写范围说明与方案总览保留在生成区域之外。正文链接可使用相对路径，例如从其他资源介绍引用 `langgraph.md`；站点将其转换为详情地址，尚未提供正文的资源链接指向原主题条目。

### 维护信息源

根目录 `SOURCES.md` 是信息源页面和全站搜索的共同来源。二级标题按“常读、工程博客、产品与版本更新、研究与论文、社区精选”分组，每条使用 `- [名称](https://...) — 关注理由`。常读入口置于首组，同一网址只维护一次。名称直接打开原站，不生成站内介绍页，也不计入资源库数量。

新增入口时实际核对发布方与页面内容，优先选择持续更新的官方栏目；具体项目或文章按资源目录规则收录。个人已读状态与访问记录不在该文件维护。构建会检查空分组、缺失描述和重复链接；全站搜索中的信息源带有外链标记，并在新窗口打开。

### 外部链接与事实复核

[资源巡检工作流](../.github/workflows/resource-audit.yml) 每周一 02:20 UTC 运行，也可在 Actions 中手动启动。它独立于站点发布，仅生成任务摘要与报告附件，不自动修改资源、创建 Issue 或发送消息。

从 `site/` 目录运行：

```sh
# 只核对资料日期、提取链接，不访问外部网站
npm run resources:audit -- --offline

# 抽查前三条去重后的链接
npm run resources:audit -- --limit 3

# 完整巡检，结果写入指定位置
npm run resources:audit -- --out-dir /tmp/agentic-infra-audit
```

默认报告为 `reports/resource-audit/report.md` 和 `report.json`。脚本从资源 frontmatter、简介和正文，以及 `SOURCES.md`、`notes/*.md`、`resources/*.md` 中收集 HTTP(S) 链接，去除片段后按 URL 去重，保留资源和文档的引用位置；附加文档单独计数，不计入资源事实复核。巡检跟随并记录重定向，限制并发、超时和重试，拒绝本地或私有目标。`--concurrency` 可设为 1–8，`--timeout-ms` 为 1000–30000；完整巡检采用 15 分钟时间预算，未请求的链接明确标记为未巡检。

404、410 归为疑似失效；403、429、DNS 错误、超时和其他异常进入待复核，不自动当作死链。先检查是否存在官方新入口或访问限制，再修改内容。配置错误会使命令失败；在线巡检若没有任何选中链接被确认可达，也会在保存报告后以退出码 2 结束。访问结果、跳转链和事实待办全部保留在报告中，不能将部分抽样或离线报告解读为全部链接通过。

`reviewedAt` 是人工核对整条介绍的日期，`status.checked` 只标记对应状态声明的核验日期。默认超过 90 天进入复核清单，可用 `--max-age-days` 调整周期。缺少 `reviewedAt` 的既有内容列为待建档，只有实际核验后才填写；巡检不会把链接可达当作事实更新，也不会回填日期。

资源详情页的信息栏展示最近完整核验日期；未建档的资源显示“尚未记录”。项目状态的核验日期仍随官方状态依据单独显示。

### 官方信息源候选更新

从 `site/` 运行以下命令：

```sh
# 校验已配置的订阅地址和相关资源标识，不请求网络
npm run updates:discover -- --offline

# 从官方 RSS / Atom 收集最近 14 天的候选
npm run updates:discover

# 只处理指定源，调整时间窗口
npm run updates:discover -- --source qwen-code --days 7
```

配置在 [update-feeds.json](update-feeds.json)，每条必须对照 [信息源](../SOURCES.md) 中的已登记官网及现有资源 ID；没有可靠 RSS / Atom 的入口仍可人工阅读。仅请求已登记的公开 HTTPS 订阅 URL，不跟随重定向，不访问候选文章正文。限制网络超时与响应大小。仅解析标题、链接、发布时间（或更新时间）并拒绝不符合配置来源范围的记录。

报告默认保存至 `reports/update-discovery/report.md`、`report.json`，可用 `--out-dir` 指定其他位置。按规范化 URL 去重，保留来源、明确配置的资源关联和已有资源引用；相同资源的线索合并统计。日期未提供的条目单独标记，超出窗口的记录不进入候选。订阅缺少标题但有可解析的日期与范围内原文链接时，报告使用“订阅缺标题”提示，归档保留空标题。相同链接有正式标题时优先使用，来源后续补齐标题可触发复核。标题与日期都缺失时仍计入无效记录。来源读取失败会显式进入报告。新链接只是未被现有资源引用的线索，既不代表新发布，也不代表适合收录。短期连续运行的时间窗口可能重叠，不能以候选条数计算本周期唯一行业事件。 已发表的行业动态会按原文 URL 标记收录日期，不再计为新链接。

[候选发现工作流](../.github/workflows/update-discovery.yml) 每天 01:17 UTC（北京时间 09:17）调度，也可手动调整 1–90 天窗口。采集任务以只读权限运行，单次报告保存在 Actions 附件 `official-update-review` 中，保留 30 天。独立归档任务只将有变化的 `candidates.json` 提交到 [discovery-data 分支](https://github.com/aweng126/awesome-agentic-infra/tree/discovery-data)。某个来源失败或条目退出订阅窗口时，已采集候选仍然保留。全部来源失败时可查看失败报告，下一次运行从上次成功归档的位置继续。

#### 每日采集与按需编辑

在项目里说“更新一下网站”，当前会话会核对积压候选和受影响的页面，将日常改动集中到一份 PR，检查通过后合并并验收正式页面。想先审稿时说“先给我看”。切换模型或新开会话后沿用同一份手册。[日常网站更新手册](../docs/website-updates.md)

### 行业动态

经过筛选的技术进展保存在 [INDUSTRY.md](../INDUSTRY.md)，使用 `## YYYY-MM-DD` 表示本站核验收录日期；每条采用 `- [标题](官方原文URL) · 原文发布日期 · [主题名称](resources/主题.md) — 摘要及关注点`。主题必须为现有主题、原文为已登记官方来源的 HTTPS 链接且不能重复，原文日期不得晚于收录日期。构建校验格式、日期、来源范围及链接，不读取候选报告、不联网验证原文事实；人工必须对照正文，特别注意 RSS 更新日期与原始发布日期的差异。

需要给读者具体检查方法时，在该条动态下用缩进两格的无序列表写出以下两项，字段与内容使用纯文本。两项一起提供，也可全部省略。已有相关资源链接照常放在同一子列表。

```md
  - **影响范围** 维护会话告警的团队
  - **复测建议** 对同一份失败样本分别运行旧版和新版，核对错误次数与业务结果。
```

`/industry/?practice=1` 会筛出带复测建议的条目。直接定位到动态时，页面会显示该条目的建议。全站搜索也会索引这些说明。部署后可用 `npm --prefix site run verify:live -- industry/` 对照页面内容，详见[正式验收](../docs/website-updates.md)。

独立页面 `/industry/` 展示收录日期及原文日期，首页仅选取最近一期最多三条，搜索可直接定位到稳定条目锚点。源文章标题或更新日期变化不是自动发布依据，行业动态不纳入项目资源统计，也不替代本站更新日志。

### 维护更新日志

页脚中的“更新日志”指向 `/changelog/`，部署后完整路径为 `/awesome-agentic-infra/changelog/`。页面从根目录 [CHANGELOG.md](../CHANGELOG.md) 读取每日要点；首页展示最近三个日期，每天取前两条作为摘要，RSS 每天提供一项更新。

发布内容时同步更新日志：以 `## YYYY-MM-DD` 记录按北京时间确定的实际发布日，日期倒序、同一天一组，标题下直接使用平铺的无序列表。重要资源和内容更新放在前面，每条说明读者能看到的变化，并附相关内容的直达链接。同一天继续发布时直接补充或合并当天列表，同一功能的反复调整只保留最终结果。保留真实发布日期；资源移除时说明原因，并提供仍可访问的相关内容。

资源条目通过主题 Markdown 中的固定锚点定位，格式为 `- <a id="resource-langgraph"></a> [LangGraph](https://...) — 简介`，锚点与名称链接放在同一列表项中。标识以 `resource-` 开头，仅使用小写 ASCII 字母、数字与连字符，在本主题内唯一，更名时保留。根目录日志可写 `[LangGraph](resources/runtime-and-orchestration.md#resource-langgraph)`；从本说明链接同一条目则使用 [LangGraph](../resources/runtime-and-orchestration.md#resource-langgraph)。导览更新可直接链接到对应章节。构建验证会检查生成页面中的内部链接与锚点。

依赖由 `package-lock.json` 固定。Mermaid 的 `lodash-es` 传递依赖通过 `overrides` 固定到 4.18.1，以避开旧版本的已知安全问题；升级 Mermaid 时应同时检查上游依赖并重新运行验证。

## 首次发布

仓库已提供 [GitHub Actions 工作流](../.github/workflows/pages.yml)。首次使用需要在 GitHub 中启用 Pages 的 Actions 发布源：

1. 打开仓库的 [Settings → Pages](https://github.com/aweng126/awesome-agentic-infra/settings/pages)。
2. 在 **Build and deployment → Source** 中选择 **GitHub Actions**。仓库已有工作流，无需再添加 GitHub 建议的模板。
3. 将站点代码推送到 `main`；如果代码已推送，在 **Actions → Build and deploy website → Run workflow** 中选择 `main` 手动运行一次。
4. 等待 **Check and build** 与 **Publish to GitHub Pages** 成功，在部署任务或 Pages 设置中打开站点地址。

当前站点已完成首次部署。保持 **Source → GitHub Actions**；若 **Enforce HTTPS** 可选，建议勾选以统一使用 HTTPS 访问。后续无需重新配置发布模板。

配置发布源需要仓库管理员、维护者或相应的 Pages 管理权限；GitHub 的默认工作流令牌不能代替这次启用操作。参见 [配置 Pages 发布源](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site) 和 [configure-pages 的启用参数](https://github.com/actions/configure-pages/blob/main/action.yml)。

后续每次推送 `main` 都会先验证再自动发布。Pull Request 运行相同的验证与构建，但不发布；只有独立的部署任务拥有 Pages 写权限。验证失败时不会更新线上站点，可在 Actions 的对应任务日志中查看原因。

站点只提供静态文件，无需自建服务器、数据库、额外后台账号或部署密钥。公开仓库可以使用 GitHub Free 提供的 Pages 托管，详见 [GitHub Pages 可用范围](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site#who-can-use-this-feature)。

巡检报告末尾的「未来 30 天复核排期」列出到期日、角色批次、字段、上次核验日和官方入口。2026 年 12 月 26–29 日这一批有 20 条介绍和 4 项独立状态要复核。按日领取同角色资源，检查产品迁移、预览状态、许可证或关键接口，在对应资料中记录准确来源与实际核验日。JSON 报告的 `upcoming` 字段可用于整理分工。

每日候选报告按审阅状态、关联项目（或信息源）和发布渠道归组。首次发现与上次见过的候选分别显示，预发布版本集中排列。报告 JSON 为每条候选提供 `url` 和 `fingerprint`。编辑核对原文后，在 `site/editorial-decisions.json` 记录这两个值、`status`（`follow` 待跟进或 `skip` 已略过）以及 `reason`。正式收录状态取自 INDUSTRY.md。标题或订阅时间变化会重新进入待复核组，由编辑判断正文改动。原址静默修改正文仍依赖人工巡检。

本地在同一输出目录重跑会复用 `candidates.json` 和 `seen.json`。远端任务从数据分支恢复候选及其指纹。

## 移动搜索性能基线

在 `site` 下运行 `npm run build`，再运行 `npm run test:browser -- --measure-search`。隔离 Chrome 使用 375 × 720 CSS 像素视口，按本机 CPU 和回环网络速度运行。五次重新加载均关闭浏览器网络缓存，本地测试服务器对 HTML 和 JSON 使用 gzip。输出每次测量和中位数。字节数取浏览器报告的压缩响应体大小，`openMs` 从点开搜索计时到首个可点击入口进入 DOM，`readyMs` 从同一次点击计时到全文索引可查询。`queryMs` 在索引就绪后派发 `mem0` 输入事件，计时到对应首项进入 DOM。

2026-12-03 在同一台机器上取得以下五次测量中位数。两次构建之间增加了五篇资源正文。

| 构建 | 资源库 HTML（gzip 字节） | 搜索索引（gzip 字节） | 首次打开搜索 | 输入 mem0 |
| --- | ---: | ---: | ---: | ---: |
| `4e34dd3`，71 篇详情 | 45,907 | 92,412 | 25.3 ms | 0.8 ms |
| `31cd95a`，76 篇详情 | 46,138 | 94,551 | 24.3 ms | 0.8 ms |

2026-12-14 在 79 篇详情的两次构建上复测。旧版等待索引下载后才显示链接，因此首次可点击与索引就绪为同一次测量。

| 构建 | 资源库 HTML（gzip 字节） | 搜索索引（gzip 字节） | 首个可点击入口 | 索引就绪 | 输入 mem0 |
| --- | ---: | ---: | ---: | ---: | ---: |
| `c3d2ae6`，打开后列出首批结果 | 48,973 | 214,298 | 38.0 ms | 38.0 ms | 4.1 ms |
| 常用入口、正文高亮和索引预处理 | 49,324 | 214,446 | 10.8 ms | 40.8 ms | 2.6 ms |

打开时先显示导航链接与交互演练，索引请求失败后依然能访问这些入口。按键查询复用本页已经处理过的索引字段。就绪时间包含本地服务器压缩响应的时间，数据只用于同机回归检查。公网延迟、读者设备和 CDN 缓存会影响线上体验。
