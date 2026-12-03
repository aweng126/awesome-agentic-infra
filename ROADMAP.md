# 项目维护路线图

以中文 Agent 基础设施知识库为长期目标，保持 Markdown 为内容来源、Astro 静态站点和 GitHub Pages 发布。按独立主题逐批推进，每批验证通过后保存 Git 提交，保留可回溯的中间版本。

## 第一阶段：内容可信度与维护基础

- [x] 资源详情页展示整条介绍的最近核验日期，缺失时明确显示尚未记录。
- [x] 将资源导览、信息源及主题文件中的外链纳入巡检，保持事实复核只针对资源条目。
- [ ] 分主题复核现有 72 条资源，优先处理缺少核验记录及变化较快的产品；仅在对照一手来源后记录日期。
  - 2026-12-03：完成 5 条论文资源复核（MemGPT、PagedAttention、AgentBench、τ-bench、DeltaBox），核验记录覆盖 27/72 条。后续继续分主题处理缺失记录及到期记录。
  - 2026-12-03：完成记忆与上下文主题剩余 4 个项目的复核（Graphiti、Letta Code、LlamaIndex OSS、Mem0），该主题 5 条资源均有核验记录，全库覆盖 31/72 条。
  - 2026-12-03：完成沙箱与执行环境主题 8 个项目的复核，与已核验的 DeltaBox 论文共同形成该主题完整基线；全库核验记录覆盖 39/74 条。
  - 2026-12-03：复核运行时与编排主题的 AutoGen、Microsoft Agent Framework、LangGraph、Temporal，确认归档、Harness 与编排能力变化；全库覆盖 45/76 条。
  - 2026-12-03：复核 AgentScope、Cloudflare Agents、Google ADK、VeADK、Paperclip，运行时与编排主题现有资源均具备核验记录；全库覆盖 50/76 条。
  - 2026-12-03：复核 Langfuse、OpenLLMetry、Phoenix，配合先前核验的论文和规范，可观测性与评估主题形成完整基线；全库覆盖 53/76 条。
  - 2026-12-03：复核 Composio 与 Playwright MCP，工具与协议主题四条资源均有核验记录；全库覆盖 55/76 条。
  - 2026-12-03：复核 AWS、Google Cloud 与 Microsoft Foundry 三个托管运行平台，更新平台版本、持久化与协议说明；全库覆盖 58/76 条。
  - 2026-12-03：复核阿里云 AgentCore、AgentRun、腾讯云 Agent Runtime 与火山引擎 AgentKit Runtime 四个国内平台；全库覆盖 62/76 条。
  - 2026-12-03：复核 Agent Sandbox、Google AX、KEDA、Ray Serve 及 Ray 官方 Agent 教程，部署与调度主题 14 条均有核验记录；全库覆盖 67/76 条。
  - 2026-12-03：复核 Dynamo、LiteLLM、SGLang、vLLM，推理与模型服务主题全部 5 条具备核验记录；全库覆盖 71/76 条。
- [ ] 根据官方来源补充近期值得收录的新资源，并同步索引和更新日志。
  - 2026-12-03：补充 OpenAI Agents API 与 Claude Managed Agents 两个托管 Harness 运行服务，后者含新近提供的完整服务自托管方式；资源总数 74，核验记录覆盖 33/74。
  - 2026-12-03：补充 Cloudflare Sandboxes（Sandbox SDK 1.0）及 AWS Lambda MicroVMs，扩展沙箱托管服务覆盖；资源总数 76，核验记录覆盖 41/76。

## 第二阶段：专题知识与选型

- [ ] 扩展 Sandbox、Memory & Context、Managed Runtime、Observability & Evaluation 等专题全景。
- [ ] 补充技术概念、典型架构与资源之间的关系。
- [ ] 完善具有官方依据的能力与交付元数据，逐步支持同类方案对比、筛选及详情页相关推荐。

## 第三阶段：持续发现与更新

- [ ] 收集官方博客、RSS、发布日志的候选更新，按资源去重并形成待复核清单。
- [ ] 发布经过筛选和核验的定期行业动态，记录重要资源变更。
- [ ] 将候选资料、核验、索引同步、测试和发布衔接为可复用流程，保留审核环节。

## 第四阶段：使用体验与工程效率

- [ ] 优化搜索索引按需加载、全文检索和排序。
- [ ] 完善交互式地图、阅读导航、移动端与无障碍体验。
- [ ] 评估图表加载、构建成本、页面性能及 SEO，补充必要的浏览器端测试。
- [ ] 按实际使用需求探索收藏、选型清单和分享能力。

每批提交前至少检查相关内容及索引一致性；涉及站点行为时运行 `npm --prefix site run check`、`npm --prefix site test` 和 `npm --prefix site run build`。涉及外部事实的更新以实际核验结果为准，未核验的内容保留待办。更新日志仅记录读者可感知的变化。
