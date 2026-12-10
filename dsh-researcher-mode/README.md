# @local/researcher-mode

研究者模式（Researcher mode）— a DeepSeek Harness bundle that adds a **研究者** agent preset for deep research: continuous multi-angle exploration, cross-checked conclusions, and creative synthesis, delivered as a cited research report.

English | 简体中文说明见下。

## What it adds

- **`preset-research`** — a new agent preset ("研究者") in the new-session preset selector. Its composition: researcher persona, `research_search`, web search/fetch, filesystem read/write, todo, goal tools, ask-user, present, compaction, and subagent/workflow delegation. No shell tools: the mode is research-focused by design.
- **`research_search`** — a preset-scoped tool that runs 1–8 genuinely different search angles in one parallel call and returns each angle's sources grouped separately, deduplicated across angles (a source is listed once, under the first angle that found it). It rides the host `ctx.web` seam, so it uses whichever search provider the deployment configured.
- **Researcher persona** — an exploration loop (plan → diverge → read → generate follow-up questions → verify → converge), a creativity brief (labeled hypotheses, cross-domain analogies, second-order effects), and output discipline (markdown-link citations, confidence labels, notes in `research/notes.md`, final report in `research/report-<topic>.md`).
- **Preset guide** — the declaration publishes `guide` copy (`intro`, `explanation`, `usage`), so the preset's Settings card offers 模式说明 (mode details) and 如何使用 (usage examples), rendered in the same reader the shipped presets use.

## Use it

1. Install the bundle (**Plugins** > the bundle, or `install_bundle` with this directory).
2. Start a new session and select the **研究者** preset.
3. Describe the topic. For a long study, give it a goal (`/goal`) so exploration continues across rounds.

## Notes and limits

- The preset keeps the tool catalog of the session that selects it; research tools exist only inside researcher sessions.
- Search availability follows the deployment's web search provider and credentials, like `web_search`.
- Removing the bundle removes the preset and its tools; sessions started under other presets are unaffected.

---

中文：安装本 bundle 后，新会话的预设选择器中会出现「研究者」预设。它包含探索型人格（计划→发散→深读→追问→校验→收敛 的循环）、`research_search` 多角度并行搜索工具（每个角度的结果单独分组、跨角度去重）、网页搜索/阅读、文件读写（研究笔记与报告）、todo/goal、压缩与子代理委派。没有 shell 工具，专注研究场景。预设声明还发布了 `guide` 文案，设置页的「研究者」卡片会像内置模式一样提供「模式说明」与「如何使用」。长课题建议配合 `/goal` 使用，让探索跨轮持续推进。
