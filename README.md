# 自定义 DSH 插件合仓

自定义 DSH 插件源码仓库：每个插件一个子目录，由 `plugin_manager` 的 install_bundle 以本地目录方式安装到 profile。

## 插件列表

| 目录 | 说明 | 版本 |
| --- | --- | --- |
| dsh-ide-workbench | JetBrains 风格 IDE 工作台：Project / Commit / Terminal / Git 四窗围绕内置编辑器，聊天文件链接、@ 引用、变更列表、单词级 diff。源自 [LiangshouX/dsh-ide-workbench](https://github.com/LiangshouX/dsh-ide-workbench) v0.8.0（MIT），含 connection.admit API 适配补丁 | 0.8.0 |
| family-learning-exchange | 家庭学习交换所：娃/爸爸/妈妈三份星星账本 + 按知识领域一键生成游戏 + 分玩家能力评测，游戏由 8899 游戏小屋统一管理 | 1.1.0 |
| dsh-researcher-mode | 研究者模式：深度研究 agent 预设（preset-research）+ research_search 多角度并行搜索工具，产出带引用的研究报告 | 1.1.0 |

## 安装

把对应插件子目录以本地目录方式交给 `plugin_manager` 的 install_bundle 安装到 profile 即可。
