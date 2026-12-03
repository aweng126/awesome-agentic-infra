# 行业动态

从官方项目、工程博客与研究资料中筛选值得关注的 Agent 基础设施进展。日期分为原文发布日期和本站核验收录日期；文章中的产品声明与观点不等同于本站的独立测评。候选信息源的更新日期不直接作为原文发布日期。

## 2026-12-03

- [LangChain 提出 Agent Lake：将运行追踪与业务结果关联](https://www.langchain.com/blog/the-agent-lake) · 2026-11-24 · [可观测性与评估](resources/observability-and-evaluation.md) — LangSmith 团队提出将面向 Agent 追踪数据的存储与分析能力组合起来，同时保留用户反馈、人工标注等结果信息。值得关注的是追踪记录与结果评价的区别，以及数据留存、隐私边界和人工复核对评价质量的影响；这是厂商提出的平台设计观点，不是统一行业标准或独立性能对比。
- [MCP 两周年回顾：开放治理、协议演进与社区生态](https://blog.modelcontextprotocol.io/posts/mcp-turns-two/) · 2026-11-24 · [工具与协议](resources/tools-and-protocols.md) — MCP 维护者回顾项目从开源发布、治理机制建设到加入 Agentic AI Foundation 的进程，以及此后协议和扩展的演进。对基础设施选型而言，协议版本、扩展的成熟度及实际客户端支持仍需分别核对，不能把社区进展等同于所有实现已支持。
- [Amazon SageMaker AI 推理端点新增运行指标观测](https://aws.amazon.com/blogs/machine-learning/amazon-sagemaker-ai-now-detects-latency-drift-idle-gpus-and-missed-optimizations-on-your-inference-endpoints/) · 2026-11-19 · [推理与模型服务](resources/inference-and-model-serving.md) — AWS 官方介绍面向使用 vLLM 服务容器及 GPU 实例的 SageMaker AI 推理端点提供默认启用、可退出的运行指标监测，关注延迟趋势、GPU 使用率和配置变化。官方说明其依据运行指标而非请求与响应正文；实际适用范围以服务配置和官方文档为准，不等同于 Agent 应用的完整任务质量评价。
