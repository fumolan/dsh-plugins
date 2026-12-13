/**
 * 家庭学习交换所 — browser half.
 *
 * Registers a left-sidebar entry (`sidebar.panellist`) and the matching main
 * panel (`main`) that it opens. The panel keeps a star ledger for 娃 and 爸爸
 * with manual +1/−1 adjustments and shows today's watch time at 1⭐ = 15
 * minutes under a 2⭐ per-person daily cap.
 *
 * On top of the ledger it now carries:
 * - a 使用说明 card (how the whole loop works),
 * - a knowledge-domain generator (一键生成): the parent first picks one of
 *   eight knowledge domains (语文 / 数学 / 英语 / 科学 / 人文 / 艺术 / 生活 /
 *   思维), then a topic card from that domain's pool — or writes a custom
 *   topic — and the panel opens a fresh DSH session in the kid-quests
 *   workspace with a full game-generation prompt pre-filled. The prompt
 *   always cites the real games listed in games.json (the data behind the
 *   游戏小屋 index.html page) as style/difficulty references and carries the
 *   evaluation protocol; finished games self-publish into games.json and
 *   index.html picks them up within 30 seconds, and
 * - keyboard shortcuts: 1-9 build the first topics of the current domain,
 *   G opens the Game House, ? toggles the help card.
 *
 * The game list itself lives in the standalone 游戏小屋 site — public copy on
 * GitHub Pages (https://fumolan.github.io/kid-quests-www/), LAN copy served by
 * server.py (http://127.0.0.1:8899/, delete/rescan/trash APIs) — so this panel
 * only links there instead of keeping its own duplicate list. The
 * ledger persists every change in this browser's localStorage, so the data
 * stays on this machine and survives sessions and restarts.
 */

window.__ModuleLoader__.load({
  id: '@fumolan/family-learning-exchange',
  factory(require) {
    const React = require('react');
    const h = React.createElement;

    const NS = 'family-learning-exchange.panel';
    const PANEL_ID = 'family-learning-exchange';
    const STORE_KEY = 'dsh-plugin.family-learning-exchange.v1';
    // 老版本（@dsh-local/view-87f717e5…）的账本数据键：新键为空时迁移一次，
    // 保证从旧 ID 换装到新 ID 后星星账本不丢。
    const LEGACY_STORE_KEY = 'dsh-plugin.view-87f717e5.family-exchange.v1';

    const MINUTES_PER_STAR = 15;
    const DAILY_STAR_CAP = 2;
    const GAMES_URL = 'http://127.0.0.1:8899/';   /* 本地服务 API：家长管理 / 评测数据 */
    const GAMES_SITE_URL = 'https://fumolan.github.io/kid-quests-www/';  /* GitHub Pages 在线版 */
    const GAMES_REPO_URL = 'https://github.com/fumolan/kid-quests-www';
    const GAMES_DIR = '/Users/llb/kid-quests-www';

    // The records the page must start with, before any local edits exist.
    const SEED = { kid: 0, dad: 0, mom: 0 };
    const PLAYER_LABEL_KEYS = { kid: 'playerKid', dad: 'playerDad', mom: 'playerMom' };

    const ZH = {
      panel: '家庭学习交换所',
      title: '家庭学习交换所',
      back: '返回对话',
      helpTitle: '使用说明',
      helpRules: '玩法：娃在「游戏小屋」玩游戏攒星星；爸妈在这页手动记星。',
      helpExchange: '兑换：1⭐ = 15 分钟动画片，每人每天最多 2⭐，到顶会提示。',
      helpGenerate: '新游戏：在「一键生成」里选知识领域和主题（也可以自己写）→ 新会话里提示词已就位，按回车开始生成 → 完成后自动出现在游戏小屋首页。',
      helpEval: '评测：娃玩过几局后，这里自动分析各科目的上限和喜好，并给出「跳一跳够得着」的针对性挑战按钮。',
      helpManage: '管理：游戏小屋右上角「🔧 家长管理」可下架游戏，回收站可恢复。',
      helpKeys: '快捷键：面板内按 1-9 一键生成当前领域的前几个主题，按 G 打开游戏小屋，按 ? 收起/展开本说明。',
      navHelp: '使用说明',
      navLedger: '星星账本',
      navEval: '能力评测',
      navGen: '一键生成',
      navGames: '游戏小屋',
      sideSub: '攒星 · 兑换 · 挑战上限',
      gamesShortcut: '⌨️ 快捷键 G 也可以随时打开游戏小屋。',
      helpHide: '收起说明（?）',
      helpShow: '展开说明（?）',
      rulesTitle: '兑换规则',
      rules: '1⭐ = 15 分钟动画片，每人每日上限 2⭐',
      personKid: '娃 · 3-5岁',
      personDad: '爸爸',
      personMom: '妈妈',
      playerKid: '娃',
      playerDad: '爸爸',
      playerMom: '妈妈',
      helpPlayer: '玩家：游戏小屋首页选「谁在玩」，难度与评测按玩家分开统计；生成时可选给谁做——爸爸/妈妈自动用成人级难度。',
      addStar: '加一星',
      subStar: '减一星',
      todayWatch: '今日可看 {n} 分钟',
      capHit: '已达每日上限（2⭐）',
      recipesTitle: '一键生成新游戏',
      recipesNote: '按社会的知识领域生成：先选领域（徽标 = 游戏库该领域已有几个），再点主题卡片或自己写一个主题。提示词会自动引用游戏库里的同类游戏作风格与难度参考，并自带评测协议；生成完成后游戏自动上架到游戏小屋首页。',
      genDomain: '知识领域',
      domainCount: '已有 {n}',
      domainEmpty: '空白领域',
      domainLatest: '📚 本领域已有 {n} 个游戏，最新《{title}》。生成提示词会自动引用它们作参考。',
      domainFresh: '🌱 该领域还没有游戏，你来开第一个！提示词会告诉生成者放开设计。',
      libOffline: '⚠️ 暂时连不上游戏小屋（server.py 没开？）：提示词将不带库内参考，其他功能不受影响。',
      libReload: '🔄 刷新游戏库',
      topicsTitle: '主题（点卡片即生成，数字为快捷键）',
      topicRandom: '🎲 随机挑一个',
      customLabel: '自己出题：',
      customPlaceholder: '自定义主题，例如：认识人民币·小商店买东西',
      customGen: '✍️ 生成自定义主题',
      genCustomEmpty: '先写一句自定义主题，再点生成～',
      genFor: '给',
      recipesBusy: '⏳ 正在打开生成会话…',
      recipesOk: '✅ 生成会话已就位，提示词已填入输入框 —— 切到对话页按回车，就开始生成《{name}》',
      recipesFail: '❌ 打不开生成会话：{err}',
      evalTitle: '能力评测',
      evalRefresh: '🔄 重新评测',
      evalLoading: '⏳ 正在读取评测数据…',
      evalEmpty: '还没有评测数据：用游戏小屋玩几局后，这里会自动分析娃的上限和喜好（站点需用 server.py 启动）。',
      evalTotal: '累计 {days} 天 · {sessions} 局 · {minutes} 分钟',
      evalSubjects: '各科目表现',
      evalLevel: '最高 第{a} / 共{b} 关',
      evalStall: '⚡上限≈第{n}关',
      evalLikes: '喜好排行',
      evalSuggest: '评测建议',
      evalChallenge: '🎯 生成针对性挑战游戏',
      evalChallengeBusy: '⏳ 正在打开挑战会话…',
      evalChallengeOk: '✅ 挑战会话已就位，提示词已填好 —— 按回车开始生成《{name}》',
      gamesTitle: '游戏小屋',
      gamesOnline: '☁️ 在线版',
      gamesSource: '源码',
      gamesNote: '游戏列表由游戏小屋统一管理：添加、下架、回收站恢复都在那里操作。',
      gamesOpen: '🎮 打开游戏小屋（G）',
    };

    const EN = {
      panel: 'Family learning exchange',
      title: 'Family learning exchange',
      back: 'Back to conversation',
      helpTitle: 'How it works',
      helpRules: 'Loop: the kid earns stars by playing games in the Game House; parents adjust stars on this page.',
      helpExchange: 'Exchange: 1⭐ = 15 minutes of cartoons, at most 2⭐ per person per day.',
      helpGenerate: 'New games: pick a knowledge domain and a topic in “Game slots” (or write your own) → the new session opens with the prompt pre-filled → press Enter to start generating → the game appears in the Game House when done.',
      helpEval: 'Assessment: after a few play sessions this panel analyses the kid’s ceiling and preferences per subject and offers a “stretch but reachable” challenge button.',
      helpManage: 'Manage: use 🔧 Parent mode in the Game House to remove games; the trash can restore them.',
      helpKeys: 'Shortcuts: press 1-9 inside this panel to build one of the first topics of the current domain, G opens the Game House, ? toggles this help.',
      navHelp: 'Help',
      navLedger: 'Star ledger',
      navEval: 'Assessment',
      navGen: 'Game slots',
      navGames: 'Game House',
      sideSub: 'Earn · exchange · push the ceiling',
      gamesShortcut: '⌨️ Shortcut G opens the Game House anytime.',
      helpHide: 'Hide help (?)',
      helpShow: 'Show help (?)',
      rulesTitle: 'Exchange rules',
      rules: '1⭐ = 15 minutes of cartoons, at most 2⭐ per person per day',
      personKid: 'Kid · 3-5 yrs',
      personDad: 'Dad',
      personMom: 'Mom',
      playerKid: 'Kid',
      playerDad: 'Dad',
      playerMom: 'Mom',
      helpPlayer: 'Players: pick “who is playing” on the Game House page; assessment tracks each player separately, and generation can target dad/mom with adult-level difficulty.',
      addStar: 'Add one star',
      subStar: 'Remove one star',
      todayWatch: 'Watch time today: {n} min',
      capHit: 'Daily cap reached (2⭐)',
      recipesTitle: 'One-click game slots',
      recipesNote: 'Generate by society’s knowledge domains: pick a domain (the badge counts games already in the library), then click a topic card or write your own. The prompt automatically cites similar library games as style references and carries the evaluation protocol; finished games self-publish to the Game House.',
      genDomain: 'Knowledge domain',
      domainCount: '{n} games',
      domainEmpty: 'empty',
      domainLatest: '📚 {n} games in this domain, latest “{title}”. The prompt will cite them as references.',
      domainFresh: '🌱 No games in this domain yet — you get to open it! The prompt tells the builder to design freely.',
      libOffline: '⚠️ Cannot reach the Game House right now (is server.py running?): prompts will skip library references; everything else still works.',
      libReload: '🔄 Refresh library',
      topicsTitle: 'Topics (click a card to build; numbers are shortcuts)',
      topicRandom: '🎲 Pick one at random',
      customLabel: 'Set your own:',
      customPlaceholder: 'Custom topic, e.g. Money: pay at the little shop',
      customGen: '✍️ Build custom topic',
      genCustomEmpty: 'Write a custom topic first, then build.',
      genFor: 'For ',
      recipesBusy: '⏳ Opening the generator session…',
      recipesOk: '✅ Generator session is ready with the prompt pre-filled — switch to the conversation and press Enter to build “{name}”',
      recipesFail: '❌ Could not open a generator session: {err}',
      evalTitle: 'Ability assessment',
      evalRefresh: '🔄 Refresh assessment',
      evalLoading: '⏳ Loading assessment data…',
      evalEmpty: 'No assessment data yet: play a few rounds in the Game House and the kid’s ceilings and preferences show up here (site must run on server.py).',
      evalTotal: '{days} days · {sessions} rounds · {minutes} min in total',
      evalSubjects: 'Per-subject performance',
      evalLevel: 'Best level {a} / {b}',
      evalStall: '⚡ceiling ≈ level {n}',
      evalLikes: 'Favourites',
      evalSuggest: 'Suggestion',
      evalChallenge: '🎯 Generate a targeted challenge',
      evalChallengeBusy: '⏳ Opening the challenge session…',
      evalChallengeOk: '✅ Challenge session is ready with the prompt pre-filled — press Enter to build “{name}”',
      gamesTitle: 'Game House',
      gamesNote: 'The game list is managed in the Game House: add, remove, and restore from trash there.',
      gamesOpen: '🎮 Open the Game House (G)',
      gamesOnline: '☁️ Online',
      gamesSource: 'source',
    };

    const CSS = `
.v87fx-page { box-sizing: border-box; height: 100%; display: flex; overflow: hidden; color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-base); }
.v87fx-side { box-sizing: border-box; flex: none; width: 212px; display: flex; flex-direction: column; gap: 6px; padding: 18px 12px 14px; border-right: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-1); overflow: hidden; }
.v87fx-side-title { margin: 0 6px 2px; font-size: 15px; line-height: 22px; font-weight: 700; }
.v87fx-side-sub { margin: 0 6px 10px; font-size: 11px; line-height: 16px; color: var(--dsw-alias-label-secondary); }
.v87fx-nav { display: flex; flex-direction: column; gap: 4px; }
.v87fx-navitem { display: flex; align-items: center; gap: 10px; width: 100%; padding: 9px 12px; border-radius: 10px; border: 1px solid transparent; background: transparent; color: var(--dsw-alias-label-secondary); font-size: 13px; font-weight: 600; text-align: left; cursor: pointer; font-family: inherit; }
.v87fx-navitem:hover { color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-layer-2); }
.v87fx-navitem.is-active { color: var(--dsw-alias-brand-primary); background: var(--dsw-alias-bg-layer-2); border-color: var(--dsw-alias-border-l1); box-shadow: inset 3px 0 0 var(--dsw-alias-brand-primary); }
.v87fx-nav-emoji { font-size: 16px; line-height: 1; flex: none; }
.v87fx-side-spacer { flex: 1 1 auto; min-height: 10px; }
.v87fx-side-status { margin: 0 6px 6px; font-size: 11px; line-height: 16px; color: var(--dsw-alias-label-secondary); }
.v87fx-side-status.is-error { color: var(--dsw-alias-state-error-primary); }
.v87fx-back { flex: none; height: 32px; width: 100%; padding: 0 12px; border-radius: 8px; border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-secondary); font-size: 13px; cursor: pointer; }
.v87fx-back:hover { color: var(--dsw-alias-label-primary); border-color: var(--dsw-alias-border-l2); }
.v87fx-main { box-sizing: border-box; flex: 1 1 auto; min-width: 0; overflow-y: auto; overflow-x: hidden; }
.v87fx-inner { box-sizing: border-box; max-width: 720px; margin: 0 auto; padding: 24px clamp(18px, 3vw, 40px) 48px; display: flex; flex-direction: column; gap: 18px; }
.v87fx-mhead { margin: 0 0 6px; font-size: 20px; line-height: 28px; font-weight: 700; }
.v87fx-mhead .v87fx-nav-emoji { margin-right: 8px; }
.v87fx-back:focus-visible, .v87fx-step:focus-visible, .v87fx-open:focus-visible, .v87fx-recipe:focus-visible, .v87fx-help-toggle:focus-visible, .v87fx-navitem:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
.v87fx-card { box-sizing: border-box; background: var(--dsw-alias-bg-layer-1); border: 1px solid var(--dsw-alias-border-l1); border-radius: 12px; padding: 16px; }
.v87fx-card-title { margin: 0 0 12px; font-size: 13px; font-weight: 600; color: var(--dsw-alias-label-secondary); }
.v87fx-rules { margin: 0; font-size: 14px; line-height: 22px; }
.v87fx-people { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 12px; }
.v87fx-person { display: flex; flex-direction: column; gap: 12px; }
.v87fx-person-name { margin: 0; font-size: 14px; font-weight: 600; }
.v87fx-star-row { display: flex; align-items: center; gap: 16px; }
.v87fx-step { box-sizing: border-box; flex: none; width: 32px; height: 32px; border-radius: 8px; border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); font-size: 18px; line-height: 1; cursor: pointer; padding: 0; }
.v87fx-step:hover:not(:disabled) { border-color: var(--dsw-alias-border-l2); }
.v87fx-step:disabled { opacity: 0.4; cursor: default; }
.v87fx-stars { display: inline-flex; align-items: baseline; gap: 6px; min-width: 72px; justify-content: center; }
.v87fx-star-glyph { font-size: 20px; }
.v87fx-star-count { font-size: 28px; line-height: 32px; font-weight: 700; font-variant-numeric: tabular-nums; }
.v87fx-today { margin: 0; display: flex; align-items: center; gap: 10px; flex-wrap: wrap; font-size: 13px; color: var(--dsw-alias-label-secondary); }
.v87fx-cap { color: var(--dsw-alias-state-warn-primary); font-size: 12px; }
.v87fx-note { margin: 0 0 12px; font-size: 13px; line-height: 20px; color: var(--dsw-alias-label-secondary); }
.v87fx-open { display: inline-block; height: 32px; line-height: 32px; padding: 0 14px; border-radius: 8px; background: var(--dsw-alias-brand-primary); color: var(--dsw-alias-bg-base); font-size: 13px; font-weight: 600; text-decoration: none; }
.v87fx-open:hover { text-decoration: none; filter: brightness(1.08); }
.v87fx-link { color: var(--dsw-alias-brand-primary); font-weight: 600; text-decoration: none; }
.v87fx-link:hover { text-decoration: underline; }
.v87fx-help-toggle { margin: 0; align-self: flex-start; height: 28px; padding: 0 10px; border-radius: 8px; border: 1px solid var(--dsw-alias-border-l1); background: transparent; color: var(--dsw-alias-label-secondary); font-size: 12px; cursor: pointer; font-family: inherit; }
.v87fx-help-toggle:hover { color: var(--dsw-alias-label-primary); border-color: var(--dsw-alias-border-l2); }
.v87fx-help { margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 8px; font-size: 13px; line-height: 20px; }
.v87fx-help b { font-weight: 600; }
.v87fx-kbd { display: inline-block; min-width: 18px; text-align: center; padding: 1px 6px; border-radius: 6px; border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-secondary); font-size: 11px; font-family: inherit; }
.v87fx-recipes { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 10px; }
.v87fx-recipe { display: flex; flex-direction: column; gap: 6px; text-align: left; padding: 12px; border-radius: 12px; border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-primary); cursor: pointer; font-family: inherit; font-size: 13px; }
.v87fx-recipe:hover { border-color: var(--dsw-alias-brand-primary); }
.v87fx-recipe:disabled { opacity: 0.55; cursor: default; }
.v87fx-recipe-top { display: flex; align-items: center; gap: 8px; font-size: 14px; font-weight: 600; }
.v87fx-recipe-emoji { font-size: 20px; line-height: 1; }
.v87fx-recipe-name { flex: 1 1 auto; min-width: 0; }
.v87fx-recipe-blurb { color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 18px; }
.v87fx-status { margin: 12px 0 0; font-size: 13px; line-height: 20px; }
.v87fx-status.is-error { color: var(--dsw-alias-state-error-primary); }
.v87fx-eval-overview { margin: 0 0 10px; font-size: 13px; color: var(--dsw-alias-label-secondary); }
.v87fx-subject { display: flex; flex-direction: column; gap: 4px; padding: 8px 0; border-top: 1px solid var(--dsw-alias-border-l1); }
.v87fx-subject-head { display: flex; align-items: baseline; gap: 8px; font-size: 13px; }
.v87fx-subject-name { font-weight: 600; }
.v87fx-subject-meta { color: var(--dsw-alias-label-secondary); font-size: 12px; }
.v87fx-stall { color: var(--dsw-alias-state-warn-primary); font-size: 12px; margin-left: auto; }
.v87fx-bar { height: 6px; border-radius: 999px; background: var(--dsw-alias-bg-layer-2); overflow: hidden; }
.v87fx-bar i { display: block; height: 100%; background: var(--dsw-alias-brand-primary); border-radius: 999px; }
.v87fx-likes { margin: 0; font-size: 13px; line-height: 20px; }
.v87fx-suggest { margin: 0 0 10px; font-size: 13px; line-height: 20px; }
.v87fx-eval-status { margin: 10px 0 0; font-size: 13px; line-height: 20px; }
.v87fx-eval-status.is-error { color: var(--dsw-alias-state-error-primary); }
.v87fx-tabs { display: flex; gap: 6px; flex-wrap: wrap; margin: 0 0 12px; }
.v87fx-tab { height: 26px; padding: 0 14px; border-radius: 999px; border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-layer-2); color: var(--dsw-alias-label-secondary); font-size: 12px; font-weight: 600; cursor: pointer; font-family: inherit; }
.v87fx-tab:hover { border-color: var(--dsw-alias-border-l2); }
.v87fx-tab.is-active { border-color: var(--dsw-alias-brand-primary); color: var(--dsw-alias-brand-primary); background: var(--dsw-alias-bg-base); }
.v87fx-tab:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
.v87fx-genrow { display: flex; gap: 8px; align-items: center; margin: 10px 0 0; flex-wrap: wrap; }
.v87fx-domains { display: flex; flex-wrap: wrap; gap: 6px; margin: 8px 0 0; }
.v87fx-domain { height: auto; padding: 6px 12px; display: inline-flex; align-items: center; gap: 6px; }
.v87fx-domain-emoji { font-size: 14px; line-height: 1; }
.v87fx-domain-count { font-size: 11px; font-weight: 700; padding: 1px 8px; border-radius: 999px; background: var(--dsw-alias-bg-base); border: 1px solid var(--dsw-alias-border-l1); color: var(--dsw-alias-label-secondary); font-variant-numeric: tabular-nums; }
.v87fx-domain-count.is-empty { color: var(--dsw-alias-state-warn-primary); border-color: currentColor; }
.v87fx-libhint { margin: 8px 0 0; font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-secondary); }
.v87fx-libhint.is-error { color: var(--dsw-alias-state-warn-primary); }
.v87fx-quickrow { margin: 12px 0 2px; }
.v87fx-random-btn { flex: none; cursor: pointer; height: 32px; padding: 0 14px; border-radius: 8px; border: 1px dashed var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary); font-size: 13px; font-weight: 600; font-family: inherit; }
.v87fx-random-btn:hover:not(:disabled) { border-style: solid; border-color: var(--dsw-alias-brand-primary); color: var(--dsw-alias-brand-primary); }
.v87fx-random-btn:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
.v87fx-random-btn:disabled { opacity: 0.5; cursor: default; }
.v87fx-custom { flex: 1 1 240px; min-width: 0; height: 32px; padding: 0 12px; border-radius: 8px; border: 1px solid var(--dsw-alias-border-l1); background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary); font-size: 13px; font-family: inherit; box-sizing: border-box; }
.v87fx-custom:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 1px; }
.v87fx-custom-btn { flex: none; border: none; cursor: pointer; height: 32px; padding: 0 14px; border-radius: 8px; background: var(--dsw-alias-brand-primary); color: var(--dsw-alias-bg-base); font-size: 13px; font-weight: 600; font-family: inherit; }
.v87fx-custom-btn:hover:not(:disabled) { filter: brightness(1.08); }
.v87fx-custom-btn:disabled { opacity: 0.5; cursor: default; }
@media (pointer: coarse) { .v87fx-tab, .v87fx-navitem { padding-top: 10px; padding-bottom: 10px; } }
@media (max-width: 640px) {
  .v87fx-page { flex-direction: column; }
  .v87fx-side { width: auto; flex: none; flex-direction: row; align-items: center; gap: 8px; padding: 10px 12px; border-right: none; border-bottom: 1px solid var(--dsw-alias-border-l1); overflow-x: auto; overflow-y: hidden; }
  .v87fx-side-title, .v87fx-side-sub, .v87fx-side-spacer, .v87fx-side-status { display: none; }
  .v87fx-nav { flex-direction: row; }
  .v87fx-navitem { width: auto; white-space: nowrap; }
  .v87fx-navitem.is-active { box-shadow: none; }
  .v87fx-back { width: auto; margin-left: auto; }
  .v87fx-inner { padding-top: 16px; }
}
`;

    // ---------- ledger persistence (localStorage only; nothing leaves the machine) ----------

    function clampBalance(value) {
      const n = Math.floor(Number(value));
      return Number.isFinite(n) && n > 0 ? n : 0;
    }

    function loadState() {
      let raw = null;
      try {
        raw = window.localStorage.getItem(STORE_KEY);
        if ((raw == null || raw === '') && window.localStorage.getItem(LEGACY_STORE_KEY)) {
          raw = window.localStorage.getItem(LEGACY_STORE_KEY); // one-time carry-over from the pre-rename install
        }
      } catch { /* storage unavailable: run on the seed */ }
      if (typeof raw !== 'string' || raw === '') return SEED;
      try {
        const parsed = JSON.parse(raw);
        return {
          kid: clampBalance(parsed && parsed.kid),
          dad: clampBalance(parsed && parsed.dad),
          mom: clampBalance(parsed && parsed.mom),
        };
      } catch {
        return SEED;
      }
    }

    function saveState(state) {
      try { window.localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch { /* keep the in-session view */ }
    }

    // ---------- prompt slots (提示词槽位) ----------

    /** 按玩家返回难度要求：娃=幼儿设计；爸爸/妈妈=成人级设计。 */
    function playerRequirements(player) {
      if (player === 'kid') return [
        '2. 玩家是 3-5 岁幼儿：中文界面、超大按钮和大字号，适配平板横屏；全程只需要点选，不需要打字；',
        '3. 每一步都用浏览器自带语音朗读（speechSynthesis，lang=zh-CN），点击题目可以重听；',
        '4. 闯关制，答对放星星/彩带庆祝并语音表扬，答错温和鼓励后重试；难度平缓，多鼓励；',
      ];
      return [
        '2. 玩家是成人（爸爸/妈妈）：界面清晰现代、信息密度可以高一些，无需幼儿化风格，但仍要规则一目了然、单手可点；',
        '3. 难度对标成人水平：多步推理、限时决策（每题倒计时）、更多干扰项、更大题量；答错扣分并展示正确答案；',
        '4. 用 localStorage 记录个人最佳成绩并在结算页展示"本局 vs 最佳"；音效保留，语音只做结算总结，不要幼儿化夸张表扬；节奏紧凑、关卡间无废步骤；',
      ];
    }

    const PLAYER_ZH_NAMES = { kid: '娃', dad: '爸爸', mom: '妈妈' };
    function t_player(player) { return PLAYER_ZH_NAMES[player] || '娃'; }

    /** 生成提示词：主题与玩法来自所选知识领域，参考游戏来自真实游戏库。 */
    function gamePrompt(domain, topic, idea, player, library) {
      const subject = (topic && topic.subject) || domain.subject;
      const refs = domainReferenceGames(library, domain.subject, null, 2);
      const refBlock = refs.length
        ? refs.map((g) => '- ' + g.file + '《' + g.title + '》（' + g.subject + '）')
        : ['（游戏库里这个领域还没有游戏：放心大胆设计，你就是这个领域的第一个开拓者。）'];
      return [
        '请做一个单文件网页小游戏，保存到当前目录 ./（全部用相对路径，不要写绝对路径）。动笔前先把游戏库同步到最新：在当前目录执行 git pull；如果当前目录还不是这个仓库，先 git clone https://github.com/fumolan/kid-quests-www . 再操作。',
        '',
        '玩家：' + t_player(player) + (player === 'kid' ? '（3-5 岁幼儿）' : '（成人）'),
        '知识领域：' + domain.name + '（games.json 里 subject 记作「' + subject + '」）',
        '主题：《' + topic.name + '》',
        '玩法：' + idea,
        '',
        '游戏库同类参考（动笔前先读，保持一致的代码风格、配色和难度曲线；玩法必须原创，不得与参考重复）：',
      ].concat(refBlock, [
        '',
        '硬性要求：',
        '1. 单个 .html 文件，命名格式 2026-MM-DD-<英文短横线名>.html（用今天的真实日期），不依赖任何外部资源，双击就能玩；',
      ], playerRequirements(player), [
        '5. 评测协议（必须遵守，评测系统靠它自动采集数据）：页面顶部放 <div class="round-tag" id="roundTag">第 X 关 / 共 Y 关</div> 并随进度实时更新；星星用 .stars-line 容器显示 ⭐；结束画面用 .end-msg（配 .end-emoji）；',
        '6. 完成后把新条目按现有格式（file/title/emoji/subject:"' + subject + '"/date/desc/status:"untested"）追加到 ./games.json 的 games 数组末尾，并把 updated 改成当前时间；游戏小屋首页 index.html 每 30 秒自动刷新清单，保存后新卡片自动出现，不需要改 index.html；',
        '7. 最后自查：在浏览器里跑一遍完整流程确认没有 JS 报错，然后简单告诉我玩法和试玩入口；',
        '8. 发布：git add -A && git commit -m "新增游戏" && git push，推送后 GitHub Pages 约 1 分钟内自动上线 https://fumolan.github.io/kid-quests-www/ ，本地 http://127.0.0.1:8899/ 也会同步出现。',
      ]).join('\n');
    }

    /** 评测建议 → 动态挑战提示词：难度卡在该玩家上限附近，"跳一跳够得着"。 */
    function challengePrompt(s, player, library) {
      const isKid = player !== 'dad' && player !== 'mom';
      const best = Math.max(1, Number(s.bestLevel) || 1);
      const total = Math.max(best + 1, Number(s.totalLevels) || best + 4);
      const reviewEnd = Math.max(1, best - 2);
      const ramp = isKid ? [
        '难度设计（重点）：',
        '- 共 12 关；第 1-' + reviewEnd + ' 关复习现有难度，建立信心；',
        '- 第 ' + (reviewEnd + 1) + '-' + best + ' 关维持当前水平；',
        '- 第 ' + (best + 1) + ' 关起每关难度递增约 10-15%（按科目合理设计：更多干扰项 / 更短反应时间 / 更抽象的例子），第 12 关略超当前上限，失败不惩罚、特别鼓励。',
      ] : [
        '难度设计（重点）：',
        '- 共 16 关，整体直接对标成人水平，并在此前表现基础上逐关加难；',
        '- 第 1-' + Math.max(1, best - 3) + ' 关以成人中上难度热身（多步推理、限时）；',
        '- 之后每关难度递增约 15%（更复杂的模式 / 更短的倒计时 / 更隐蔽的干扰项），最后 2 关明显高于此前水平；失败可重试但要计分。',
      ];
      const refs = domainReferenceGames(library, s.subject, s.game, 1);
      const readList = (s.game
        ? s.game + '《' + (s.title || s.game) + '》（玩家玩过的原游戏，作为难度基准）'
        : '2026-12-08-logic-pattern.html《思维闯关·找规律篇》')
        + (refs.length ? '、' + refs.map((g) => g.file + '《' + g.title + '》').join('、') : '');
      return [
        '请做一个单文件网页小游戏，保存到当前目录 ./（全部用相对路径，不要写绝对路径）。动笔前先把游戏库同步到最新：在当前目录执行 git pull；如果当前目录还不是这个仓库，先 git clone https://github.com/fumolan/kid-quests-www . 再操作。',
        '',
        '玩家：' + t_player(player) + (isKid ? '（3-5 岁幼儿）' : '（成人）'),
        '主题：《' + s.subject + (isKid ? '进阶挑战》' : '成人级挑战》') + '—— 针对该玩家当前水平的"跳一跳够得着"挑战。',
        '该玩家当前水平：在《' + (s.title || s.game) + '》（' + s.subject + '）里最高玩到第 ' + best + ' 关（共 ' + total + ' 关），并在这个难度附近停滞。',
        '',
      ].concat(ramp, [
        '',
        '硬性要求：',
        '1. 单个 .html 文件，命名 2026-MM-DD-<英文短横线名>-challenge.html（用今天的真实日期），无外部依赖，双击即玩；',
      ], playerRequirements(player), [
        '5. 评测协议（必须遵守，评测系统靠它自动采集数据）：顶部放 <div class="round-tag" id="roundTag">第 X 关 / 共 Y 关</div> 并随进度实时更新；星星用 .stars-line 容器显示 ⭐；结束画面用 .end-msg（配 .end-emoji）；',
        '6. 动笔前先读同目录的 ' + readList + '，保持一致的风格，并在此基础上设计进阶难度；',
        '7. 完成后把新条目按现有格式（file/title/emoji/subject:"' + s.subject + '"/date/desc/status:"untested"）追加到 ./games.json 的 games 数组末尾，并把 updated 改成当前时间；游戏小屋首页 index.html 每 30 秒自动刷新，不需要改它；',
        '8. 最后自查：在浏览器里跑一遍完整流程确认没有 JS 报错，然后简单告诉我玩法和试玩入口；',
        '9. 发布：git add -A && git commit -m "新增挑战游戏" && git push，推送后 GitHub Pages 约 1 分钟内自动上线 https://fumolan.github.io/kid-quests-www/ ，本地 http://127.0.0.1:8899/ 也会同步出现。',
      ]).join('\n');
    }

    // ---------- 知识领域（社会的不同领域，由家长挑选） ----------

    const DOMAINS = [
      {
        key: 'chinese', emoji: '📖', name: '语文·汉字', subject: '语文·汉字',
        aliases: ['识字阅读', '语文·拼音'],
        blurb: '拼音、识字、成语、古诗',
        topics: [
          { key: 'vowel', emoji: '🗣️', name: '拼音·韵母闯关', idea: '复习韵母 a o e i u ü：前一半关卡听韵母发音，从 3 个超大字母卡片里选对的；后一半朗读一个字（如"妈""波""土"），选出这个字的韵母。' },
          { key: 'pictograph', emoji: '🗿', name: '象形字配对', idea: '展示甲骨文风格的象形字（山、月、水、火、木、人、口、日），每关先看象形字猜意思并听讲解，再从 3 个现代汉字里选出对应的一个；配对成功展示"古字→今字"演变卡。' },
          { key: 'chengyu', emoji: '🐉', name: '成语看图猜猜', idea: '每关展示一幅小场景图（如 守株待兔、画蛇添足、亡羊补牢），朗读情景描述，从 4 个成语卡片里选出对应成语；答对展示成语含义和例句。' },
          { key: 'poem', emoji: '📜', name: '古诗补句闯关', idea: '每关朗读一句五言古诗（《静夜思》《悯农》《咏鹅》《登鹳雀楼》）并展示上句，从 3 个候选下句里选对的；答对后播放整首诗朗读。' },
          { key: 'radical', emoji: '🧱', name: '偏旁部首拼字', idea: '给出一个大部件卡（如 氵、木、口）和 3 个小部件，让玩家点选正确组合拼出新字（沐/板/如），拼对后朗读字音并展示词语例子。' },
        ],
      },
      {
        key: 'math', emoji: '🔢', name: '数学思维', subject: '数学思维',
        aliases: ['数学·难度阶梯'],
        blurb: '数感、运算、钟表、钱币',
        topics: [
          { key: 'compare', emoji: '⚖️', name: '哪个多', idea: '每关左右各摆一堆星星或小球（1-10 个），语音提问"哪一边更多？"，点选多的一边；答对两边数量朗读出来强化数感，数量逐渐接近、难度渐增。' },
          { key: 'clock', emoji: '🕐', name: '认识钟表', idea: '每关显示一个超大模拟钟面（先整点、后半点、再到五分钟刻度），从 4 个数字时间卡里选对的；答对后模拟钟动画走到对应时间。' },
          { key: 'money', emoji: '💰', name: '认识人民币', idea: '小商店场景：展示商品价格牌，从钱币卡片（1元/5元/10元/20元）里点选正确组合付款；先"刚好等于"再到"找零"，答对商品飞进购物车。' },
          { key: 'shape', emoji: '🔺', name: '图形拼拼乐', idea: '认识圆形、三角形、正方形、长方形、五角星：先听名称选图形，再看生活中的物品插画选形状归类，最后用形状拼出一艘小火箭。' },
          { key: 'addition', emoji: '➕', name: '二十以内加减法', idea: '每关一道二十以内加法或减法题（先加后减、先不进位再进位），从 4 个答案里点选；连对 3 题升一级并放星星庆祝，错了动画演示摆小棒数数。' },
        ],
      },
      {
        key: 'english', emoji: '🔤', name: '英语', subject: '英语',
        aliases: ['英语听力', '英语字母', '英语拼写', '字母/键盘'],
        blurb: '字母、单词、句型',
        topics: [
          { key: 'fruit', emoji: '🍎', name: '水果单词', idea: '先认识 6 种水果（apple、banana、grape、orange、watermelon、strawberry）：每关朗读一个英文单词，从 3 张水果大图里选出对应的一个；答对后用中英双语表扬并展示单词卡。' },
          { key: 'color', emoji: '🌈', name: '颜色单词', idea: '认识 red、yellow、blue、green、purple、orange：每关朗读颜色单词，从 3 个大色块里点对的；后半段升级为"把同色物品送回颜色小屋"。' },
          { key: 'sentence', emoji: '🦒', name: '动物·短句型', idea: '在动物单词基础上加句型 "I see a cat."：每关朗读完整句子，从 3 张动物图里选对的，答对后整句高亮朗读一遍，建立"听到整句→指认事物"的反应。' },
          { key: 'case-match', emoji: '🅰️', name: '大小写配对', idea: '每关出现一个大写字母和 3 个小写字母，点选配对的小写；答对后两个字母一起跳进对应单词卡（Aa → Apple）并朗读。' },
          { key: 'number-word', emoji: '1️⃣', name: '数字英文 one~ten', idea: '每关朗读一个英文数字（one 到 ten），从 3 张"数字+对应数量小圆点"的卡片里选对的；答对拍手数数庆祝。' },
        ],
      },
      {
        key: 'science', emoji: '🔬', name: '科学·自然', subject: '科学·自然',
        aliases: [],
        blurb: '动植物、天气、太空、身体',
        topics: [
          { key: 'weather', emoji: '🌤️', name: '天气小侦探', idea: '每关展示一种天气场景（晴/雨/雪/大风/雷暴），先听天气特点讲解，再帮小人从衣物道具里选出合适的装备（雨伞、墨镜、围巾…）；选完展示"这种天气该注意什么"。' },
          { key: 'habitat', emoji: '🐘', name: '动物找家', idea: '屏幕上是大海、草原、森林、极地四个家园场景，逐个出现动物（鱼、狮子、熊猫、企鹅…），听动物名字后点选把它送回正确的家园；答对展示该动物的家在哪里。' },
          { key: 'plant', emoji: '🌱', name: '植物生长排序', idea: '把"种子→发芽→长叶→开花→结果"五张生长卡打乱，每关让玩家按顺序点选下一张；全部排对后播放整株植物长大的动画并讲解阳光和水的作用。' },
          { key: 'seasons', emoji: '🍂', name: '四季轮转', idea: '每关给出一个季节特征（燕子回来、下雪、荷叶开花、落叶），从春夏秋冬四季大图里选出对应季节；后半段反向问"夏天有什么特征"，从 3 个图标里选。' },
          { key: 'space', emoji: '🚀', name: '太空启蒙·太阳系', idea: '认识太阳和八大行星：每关听行星名字和特点（水星离太阳最近、地球有生命…），按距离顺序把行星卡摆到轨道上；摆对一颗点亮一颗，最后展示完整的太阳系动画。' },
          { key: 'body', emoji: '🫀', name: '身体小百科', idea: '认识五官和身体部位的功能：每关语音提问"用什么听声音？"，从身体部位大图里点选；后半段升级为保护身体的好习惯判断题（挖耳朵对不对）。' },
        ],
      },
      {
        key: 'society', emoji: '🌏', name: '社会·人文', subject: '社会·人文',
        aliases: [],
        blurb: '职业、节日、地理、历史',
        topics: [
          { key: 'jobs', emoji: '👩‍🚒', name: '职业猜猜看', idea: '每关朗读一段职业描述（"我开着红色大车去灭火"），从 4 个职业卡通头像里选出对应的（消防员、医生、厨师、司机）；答对展示该职业的典型工具。' },
          { key: 'festival', emoji: '🏮', name: '传统节日配对', idea: '把节日（春节、端午、中秋、元宵）和它们的标志物（饺子、粽子、月饼、花灯）配对：先听节日故事片段，再把美食卡点进正确的节日小屋；答对朗读一句节日祝福。' },
          { key: 'traffic', emoji: '🚦', name: '交通安全小卫士', idea: '路口场景判断题：红灯能不能过马路？过马路走哪里？每关展示一张情景图，点"对/错"两个大按钮；答错动画演示正确做法并朗读安全口诀。' },
          { key: 'china-map', emoji: '🗺️', name: '中国地理·区块拼图', idea: '把中国地图分成大区块（东北、华北、华南…），每关听区块名和特色（"这里有大熊猫的家"），点选对应的地图区块；逐关点亮整只"大公鸡"地图。' },
          { key: 'history', emoji: '🏺', name: '历史小剧场', idea: '选 6 个历史场景（钻木取火、仓颉造字、造纸术、郑和下西洋…），每关先播放 2 句情景剧朗读，再从 4 张图画卡里选出对应的事物；答对收集"文明卡片"。' },
        ],
      },
      {
        key: 'art', emoji: '🎨', name: '艺术·音乐', subject: '艺术·音乐',
        aliases: [],
        blurb: '颜色、乐器、节奏、名画',
        topics: [
          { key: 'mix-color', emoji: '🧪', name: '颜色混合实验室', idea: '每关给两种颜料桶（红+黄、蓝+红…），让玩家先猜混合结果，从 3 个颜色大圆里点选；选对后播放两桶颜料倒在一起变成新颜色的动画，并朗读"红加黄变成橙"。' },
          { key: 'instrument', emoji: '🎻', name: '乐器听音辨认', idea: '每关播放一段乐器音色（用 WebAudio 合成钢琴、鼓、小提琴、三角铁的近似音色），从 4 张乐器卡里选出声音的主人；答对乐器卡跳动演奏一小段旋律。' },
          { key: 'rhythm', emoji: '🥁', name: '节奏拍拍拍', idea: '先播放一段简单节奏（咚咚-哒），玩家跟着用大鼓面点出相同节奏，系统判断节奏点是否合拍；连对升级节奏长度。' },
          { key: 'art-puzzle', emoji: '🖼️', name: '名画拼图', idea: '把几幅公版名画（如梵高星空、莫奈睡莲）切块成 3×3 拼图，每关打乱后玩家点选两块交换复原；复原后展示完整画作和一句话介绍。' },
          { key: 'pitch', emoji: '🎵', name: '音阶高低听辨', idea: '每关播放两个音（do/re/mi…），判断第二个比第一个"高还是低"，点上行箭头或下行箭头；答对播放一段上行音阶奖励。' },
        ],
      },
      {
        key: 'life', emoji: '🧺', name: '生活·健康', subject: '生活·健康',
        aliases: ['常识·生活'],
        blurb: '收纳、健康习惯、情绪、安全',
        topics: [
          { key: 'sort', emoji: '🧺', name: '分类收纳', idea: '屏幕下方摆"食物 / 玩具 / 衣服"三个大筐，上方逐个出现物品大图（🍎⚽👕🍰🧸🥕👗🍌🚗🧦），朗读物品名，点选正确的筐把它收进去；分错时温和纠正并演示正确答案。' },
          { key: 'plate', emoji: '🥗', name: '健康餐盘', idea: '每关从食材柜里给餐盘挑食物，目标搭配"主食+蔬菜+蛋白质"：点选食材放进餐盘，搭配合理时餐盘亮灯并语音讲解营养，全是零食时餐盘摇头提醒。' },
          { key: 'emotion', emoji: '😊', name: '情绪小怪兽', idea: '每关展示一个表情脸谱（开心、生气、难过、害怕、惊讶），先听"这个小怪兽现在感觉如何"，从情绪卡片里选出对应的；答对给一句"这时候可以怎么做"的安抚建议。' },
          { key: 'hygiene', emoji: '🧼', name: '好习惯养成', idea: '生活好习惯判断题：饭前洗手、躺着看书、多喝水、长时间看平板…每关展示一张情景图，点"好习惯/坏习惯"两个大按钮；答错讲解为什么并演示正确做法。' },
          { key: 'emergency', emoji: '🚨', name: '紧急情况会求助', idea: '情景判断：着火了、有人受伤、走丢了…每关朗读情景，从号码卡（110/119/120）里选出该打的电话；后半段演练"接通后要说清楚什么"，选择正确的回答卡。' },
        ],
      },
      {
        key: 'logic', emoji: '🧩', name: '思维·推理', subject: '思维·推理',
        aliases: [],
        blurb: '记忆、规律、迷宫、推理',
        topics: [
          { key: 'memory', emoji: '🃏', name: '记忆翻牌配对', idea: '翻牌记忆游戏：卡片背面朝下，翻开两张相同的动物 emoji 卡即配对成功并朗读动物名称，全部配对后放彩带庆祝。做 3 个难度：4 对、6 对、8 对，通关一档解锁下一档。' },
          { key: 'pattern', emoji: '🔮', name: '找规律·进阶', idea: '图形序列规律：每关展示一排按规律排列的图形（颜色、形状、数量三种维度），最后缺一块，从 4 个候选里补上；后半段规律变成双重交替（形状+颜色同时循环）。' },
          { key: 'maze-code', emoji: '🤖', name: '迷宫编程·指挥小机器人', idea: '网格迷宫里有个小机器人：底部给"上/下/左/右"指令块，玩家按顺序点选指令组成路线，点"运行"后机器人逐步执行走到终点；关卡逐渐加入障碍和必须绕行的墙，像编程一样先想后跑。' },
          { key: 'sudoku', emoji: '🔢', name: '四宫格迷你数独', idea: '4×4 迷你数独：每关挖空若干格，从候选数字里点选填入，实时检查行列不重复；填满即通关，难度从挖 4 格到挖 8 格。' },
          { key: 'detective', emoji: '🕵️', name: '推理小侦探', idea: '每关一个小案件（谁吃了蛋糕？），先播放 2-3 条线索证词（"小明说：不是我""桌上只有小红的指纹"），再从角色卡里点选推理出的答案；答对展示完整推理链动画。' },
        ],
      },
    ];

    function domainByKey(key) {
      return DOMAINS.find((d) => d.key === key) || DOMAINS[0];
    }

    /** 游戏库里属于某领域的全部游戏，按日期从新到旧。 */
    function domainGames(library, domain) {
      const subjects = [domain.subject].concat(domain.aliases || []);
      return ((library && library.games) || [])
        .filter((g) => subjects.indexOf(g.subject) >= 0)
        .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
    }

    /** 同领域里最新的几个游戏：生成提示词的"风格/难度参考"，永远来自真实游戏库。 */
    function domainReferenceGames(library, subject, excludeFile, limit) {
      const domain = DOMAINS.find((d) => d.subject === subject || (d.aliases || []).indexOf(subject) >= 0);
      const pool = domain
        ? domainGames(library, domain)
        : ((library && library.games) || []).filter((g) => g.subject === subject);
      return pool.filter((g) => g.file !== excludeFile).slice(0, limit || 2);
    }

    /** 游戏小屋清单（index.html 卡片的数据源）：展示各领域覆盖，供提示词引用真实文件。 */
    function useLibrary() {
      const [lib, setLib] = React.useState(null);
      const [offline, setOffline] = React.useState(false);
      const [loading, setLoading] = React.useState(false);
      const load = React.useCallback(() => {
        setLoading(true);
        fetch(GAMES_URL + 'api/games', { cache: 'no-store' })
          .then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
          .then((j) => { setLib(j && Array.isArray(j.games) ? j : null); setOffline(false); })
          .catch(() => setOffline(true))
          .finally(() => setLoading(false));
      }, []);
      React.useEffect(() => { load(); }, [load]);
      return { lib, offline, loading, reload: load };
    }

    // ---------- components ----------

    /** Sidebar glyph for the panel row: two swap arrows around a star, colored by the row. */
    function PanelIcon({ size }) {
      return h('svg', {
        viewBox: '0 0 24 24', width: size, height: size,
        'aria-hidden': true, focusable: false,
        style: { display: 'block' },
      },
        h('path', { d: 'M20.3 11.2A8.4 8.4 0 0 0 6.6 5.9', fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round' }),
        h('path', { d: 'M6.4 2.9v3.2h3.2', fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round' }),
        h('path', { d: 'M3.7 12.8a8.4 8.4 0 0 0 13.7 5.3', fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round' }),
        h('path', { d: 'M17.6 21.1v-3.2h-3.2', fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round' }),
        h('path', { d: 'M12 8 13 10.6 15.8 10.8 13.6 12.5 14.4 15.2 12 13.7 9.7 15.2 10.4 12.5 8.2 10.8 11 10.6 Z', fill: 'currentColor' }),
      );
    }

    /** One person's ledger card: manual ±1 star, the balance, and today's capped watch time. */
    function LedgerCard({ t, name, balance, onAdd, onSub }) {
      const capped = balance >= DAILY_STAR_CAP;
      const minutes = Math.min(balance, DAILY_STAR_CAP) * MINUTES_PER_STAR;
      return h('section', { className: 'v87fx-card v87fx-person' },
        h('h3', { className: 'v87fx-person-name' }, name),
        h('div', { className: 'v87fx-star-row' },
          h('button', { className: 'v87fx-step', type: 'button', onClick: onSub, disabled: balance <= 0, 'aria-label': t('subStar') }, '−'),
          h('span', { className: 'v87fx-stars' },
            h('span', { className: 'v87fx-star-glyph', 'aria-hidden': true }, '⭐'),
            h('span', { className: 'v87fx-star-count' }, String(balance)),
          ),
          h('button', { className: 'v87fx-step', type: 'button', onClick: onAdd, 'aria-label': t('addStar') }, '+'),
        ),
        h('p', { className: 'v87fx-today' },
          h('span', null, t('todayWatch', { n: minutes })),
          capped ? h('span', { className: 'v87fx-cap' }, t('capHit', { cap: DAILY_STAR_CAP })) : null,
        ),
      );
    }

    /** 能力评测卡片：读取游戏小屋的画像数据，展示上限/喜好，并给出生成针对性挑战的入口。 */
    function EvalCard({ t, generate }) {
      const [data, setData] = React.useState(null);
      const [error, setError] = React.useState(null);
      const [loading, setLoading] = React.useState(true);
      const [challenge, setChallenge] = React.useState(null);
      const [evalPlayer, setEvalPlayer] = React.useState('kid');
      const { lib } = useLibrary();

      const load = React.useCallback(() => {
        setLoading(true);
        setError(null);
        fetch(GAMES_URL + 'api/profile?player=' + evalPlayer, { cache: 'no-store' })
          .then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
          .then((j) => { setData(j); })
          .catch((err) => setError(err && err.message ? err.message : String(err)))
          .finally(() => setLoading(false));
      }, []);

      React.useEffect(() => { load(); }, [load, evalPlayer]);

      const suggestion = data && data.suggestion;
      const runnable = suggestion && suggestion.subject;
      const runChallenge = React.useCallback(() => {
        if (!runnable) return;
        setChallenge({ ok: null, text: t('evalChallengeBusy') });
        Promise.resolve()
          .then(() => generate(challengePrompt(suggestion, evalPlayer, lib)))
          .then(() => setChallenge({ ok: true, text: t('evalChallengeOk', { name: suggestion.subject + (evalPlayer === 'kid' ? '进阶挑战' : '成人级挑战') }) }))
          .catch((err) => setChallenge({ ok: false, text: t('recipesFail', { err: err && err.message ? err.message : String(err) }) }));
      }, [evalPlayer, generate, lib, runnable, suggestion, t]);

      const hasData = data && data.sessions > 0;
      return h('section', { className: 'v87fx-card v87fx-eval' },
        h('h3', { className: 'v87fx-card-title' }, t('evalTitle')),
        h('div', { className: 'v87fx-tabs' },
          ['kid', 'dad', 'mom'].map((p) => h('button', {
            className: 'v87fx-tab' + (evalPlayer === p ? ' is-active' : ''),
            type: 'button', key: p, onClick: () => setEvalPlayer(p),
          }, t(PLAYER_LABEL_KEYS[p]))),
        ),
        loading && !data
          ? h('p', { className: 'v87fx-eval-overview' }, t('evalLoading'))
          : (error && !hasData)
            ? h('p', { className: 'v87fx-eval-overview' }, t('evalEmpty'))
            : [
                h('p', { className: 'v87fx-eval-overview', key: 'total' },
                  t('evalTotal', { days: data.days, sessions: data.sessions, minutes: data.minutes })),
                h('h4', { className: 'v87fx-subject-name', key: 'sh', style: { margin: '0 0 6px', fontSize: '13px' } }, t('evalSubjects')),
                h('div', { key: 'subjects' },
                  (data.subjects || []).map((s) => h('div', { className: 'v87fx-subject', key: s.subject },
                    h('div', { className: 'v87fx-subject-head' },
                      h('span', { className: 'v87fx-subject-name' }, s.subject),
                      h('span', { className: 'v87fx-subject-meta' },
                        s.sessions + '局 · ' + s.minutes + '分钟' +
                        (s.totalLevels ? ' · ' + t('evalLevel', { a: s.ceiling, b: s.totalLevels }) : '')),
                      s.stalled ? h('span', { className: 'v87fx-stall' }, t('evalStall', { n: s.ceiling })) : null,
                    ),
                    h('div', { className: 'v87fx-bar', 'aria-hidden': true },
                      h('i', { style: { width: Math.round((s.ratio || 0) * 100) + '%' } })),
                  )),
                ),
                h('p', { className: 'v87fx-likes', key: 'likes' },
                  h('b', null, t('evalLikes') + '：'),
                  (data.likes || []).map((l) => l.title + '（' + l.minutes + '分钟）').join('、') || '—'),
                h('h4', { className: 'v87fx-subject-name', key: 'sg', style: { margin: '12px 0 6px', fontSize: '13px' } }, t('evalSuggest')),
                h('p', { className: 'v87fx-suggest' }, (suggestion && suggestion.text) || '—'),
                h('button', {
                  className: 'v87fx-mini', type: 'button', key: 'btn',
                  disabled: !runnable, onClick: runChallenge,
                }, runnable ? t('evalChallenge') : t('evalRefresh')),
                challenge ? h('p', { className: 'v87fx-eval-status' + (challenge.ok === false ? ' is-error' : '') }, challenge.text) : null,
                h('button', { className: 'v87fx-help-toggle', type: 'button', key: 'refresh', style: { marginTop: '10px' }, onClick: load }, t('evalRefresh')),
              ],
      );
    }

    /** The whole panel: help, rules, ledgers, prompt slots, and the Game House link. */
    function ExchangePage({ t, onBack, generate }) {
      const [state, setState] = React.useState(loadState);
      const [showHelp, setShowHelp] = React.useState(true);
      const [status, setStatus] = React.useState(null);
      const [busy, setBusy] = React.useState(false);
      const [section, setSection] = React.useState('ledger');

      // Persist every committed ledger state; the panel's visibility is
      // irrelevant to the record, and storage never sees discarded renders.
      React.useEffect(() => { saveState(state); }, [state]);

      const mutate = (updater) => setState((prev) => updater(prev));

      const addStar = (who) => mutate((prev) => ({ ...prev, [who]: prev[who] + 1 }));
      const subStar = (who) => mutate((prev) => ({ ...prev, [who]: Math.max(0, prev[who] - 1) }));

      const openGames = React.useCallback(() => { window.open(GAMES_SITE_URL, '_blank', 'noopener'); }, []);

      const [genPlayer, setGenPlayer] = React.useState('kid');
      const [domainKey, setDomainKey] = React.useState(DOMAINS[0].key);
      const [customText, setCustomText] = React.useState('');
      const { lib, offline, reload: reloadLibrary } = useLibrary();
      const genDomain = domainByKey(domainKey);

      // 切到生成页时顺手刷新游戏库，保证领域徽标和提示词引用都是最新的。
      React.useEffect(() => { if (section === 'gen') reloadLibrary(); }, [section, reloadLibrary]);

      const runGenerate = React.useCallback((prompt, name) => {
        if (busy) return;
        setBusy(true);
        setStatus({ ok: null, text: t('recipesBusy') });
        Promise.resolve()
          .then(() => generate(prompt))
          .then(() => setStatus({ ok: true, text: t('recipesOk', { name }) }))
          .catch((err) => setStatus({ ok: false, text: t('recipesFail', { err: err && err.message ? err.message : String(err) }) }))
          .finally(() => setBusy(false));
      }, [busy, generate, t]);

      const runTopic = React.useCallback((topic) => {
        runGenerate(gamePrompt(genDomain, topic, topic.idea, genPlayer, lib), topic.name);
      }, [runGenerate, genDomain, genPlayer, lib]);

      const runRandom = React.useCallback(() => {
        const pool = genDomain.topics;
        runTopic(pool[Math.floor(Math.random() * pool.length)]);
      }, [runTopic, genDomain]);

      const runCustom = React.useCallback(() => {
        const text = customText.trim();
        if (!text) { setStatus({ ok: false, text: t('genCustomEmpty') }); return; }
        const idea = text + '（家长自定义主题：具体玩法、关卡节奏和视觉呈现由你来设计，要具体、好玩、难度合适）';
        runGenerate(gamePrompt(genDomain, { name: text, subject: genDomain.subject }, idea, genPlayer, lib), text);
      }, [customText, genDomain, genPlayer, lib, runGenerate, t]);

      // Keyboard shortcuts, active while this panel is on screen.
      React.useEffect(() => {
        const onKey = (event) => {
          if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
          const el = document.activeElement;
          if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable)) return;
          const key = event.key.toLowerCase();
          const digit = Number(event.key);
          if (String(digit) === event.key && digit >= 1 && digit <= genDomain.topics.length) {
            event.preventDefault();
            runTopic(genDomain.topics[digit - 1]);
          } else if (key === 'g') {
            event.preventDefault();
            openGames();
          } else if (event.key === '?') {
            event.preventDefault();
            setShowHelp((prev) => !prev);
          }
        };
          window.addEventListener('keydown', onKey);
          return () => window.removeEventListener('keydown', onKey);
      }, [runTopic, openGames, genDomain]);

      const helpItems = [t('helpRules'), t('helpExchange'), t('helpGenerate'), t('helpEval'), t('helpPlayer'), t('helpManage'), t('helpKeys')];
      const SECTIONS = [
        { id: 'help', emoji: '📖', label: 'navHelp' },
        { id: 'ledger', emoji: '⭐', label: 'navLedger' },
        { id: 'eval', emoji: '📊', label: 'navEval' },
        { id: 'gen', emoji: '🎯', label: 'navGen' },
        { id: 'games', emoji: '🎮', label: 'navGames' },
      ];
      const current = SECTIONS.find((s) => s.id === section) || SECTIONS[0];
      const secStyle = (id) => (section === id ? undefined : { display: 'none' });

      return h('div', { className: 'v87fx-page' },
        // Component-owned stylesheet: React removes it when the panel unmounts.
        h('style', null, CSS),
        h('aside', { className: 'v87fx-side' },
          h('h2', { className: 'v87fx-side-title' }, t('title')),
          h('p', { className: 'v87fx-side-sub' }, t('sideSub')),
          h('nav', { className: 'v87fx-nav' },
            SECTIONS.map((s) => h('button', {
              className: 'v87fx-navitem' + (section === s.id ? ' is-active' : ''),
              type: 'button', key: s.id, onClick: () => setSection(s.id),
              'aria-current': section === s.id ? 'true' : undefined,
            },
              h('span', { className: 'v87fx-nav-emoji', 'aria-hidden': true }, s.emoji),
              t(s.label),
            ))),
          h('div', { className: 'v87fx-side-spacer' }),
          status ? h('p', { className: 'v87fx-side-status' + (status.ok === false ? ' is-error' : '') }, status.text) : null,
          h('button', { className: 'v87fx-back', type: 'button', onClick: onBack }, t('back')),
          ),
        h('main', { className: 'v87fx-main' },
          h('div', { className: 'v87fx-inner' },
            h('h2', { className: 'v87fx-mhead' },
              h('span', { className: 'v87fx-nav-emoji', 'aria-hidden': true }, current.emoji),
              t(current.label)),
          h('section', { className: 'v87fx-card v87fx-help-card', style: secStyle('help') },
            h('h3', { className: 'v87fx-card-title' }, t('helpTitle')),
            showHelp
              ? [
                  h('ul', { className: 'v87fx-help', key: 'list' },
                    helpItems.map((item, i) => h('li', { key: String(i) }, item)),
                  ),
                  h('button', { className: 'v87fx-help-toggle', type: 'button', key: 'toggle', onClick: () => setShowHelp(false), style: { marginTop: '10px' } }, t('helpHide')),
                ]
              : h('button', { className: 'v87fx-help-toggle', type: 'button', onClick: () => setShowHelp(true) }, t('helpShow')),
          ),
          h('section', { className: 'v87fx-card', style: secStyle('ledger') },
            h('h3', { className: 'v87fx-card-title' }, t('rulesTitle')),
            h('p', { className: 'v87fx-rules' }, t('rules')),
          ),
          h('div', { className: 'v87fx-people', style: secStyle('ledger') },
            h(LedgerCard, { t, name: t('personKid'), balance: state.kid, onAdd: () => addStar('kid'), onSub: () => subStar('kid') }),
            h(LedgerCard, { t, name: t('personDad'), balance: state.dad, onAdd: () => addStar('dad'), onSub: () => subStar('dad') }),
            h(LedgerCard, { t, name: t('personMom'), balance: state.mom, onAdd: () => addStar('mom'), onSub: () => subStar('mom') }),
          ),
          h('div', { style: secStyle('eval') },
            h(EvalCard, { t, generate }),
          ),
          h('section', { className: 'v87fx-card v87fx-generator', style: secStyle('gen') },
            h('h3', { className: 'v87fx-card-title' }, t('recipesTitle')),
            h('p', { className: 'v87fx-note' }, t('recipesNote')),
            h('div', { className: 'v87fx-tabs' },
              ['kid', 'dad', 'mom'].map((p) => h('button', {
                className: 'v87fx-tab' + (genPlayer === p ? ' is-active' : ''),
                type: 'button', key: p, onClick: () => setGenPlayer(p),
              }, t('genFor') + t(PLAYER_LABEL_KEYS[p]))),
            ),
            h('div', { className: 'v87fx-genrow', style: { margin: '14px 0 0' } },
              h('h4', { className: 'v87fx-subject-name', style: { margin: 0, fontSize: '13px' } }, t('genDomain')),
              h('button', { className: 'v87fx-help-toggle', type: 'button', onClick: reloadLibrary }, t('libReload')),
            ),
            h('div', { className: 'v87fx-domains' },
              DOMAINS.map((d) => {
                const n = domainGames(lib, d).length;
                return h('button', {
                  className: 'v87fx-tab v87fx-domain' + (genDomain.key === d.key ? ' is-active' : ''),
                  type: 'button', key: d.key, onClick: () => setDomainKey(d.key),
                },
                  h('span', { className: 'v87fx-domain-emoji', 'aria-hidden': true }, d.emoji),
                  h('span', null, d.name),
                  h('span', { className: 'v87fx-domain-count' + (n ? '' : ' is-empty') }, n ? t('domainCount', { n }) : t('domainEmpty')),
                );
              }),
            ),
            // 「随机挑一个」和「自己出题」是最高频的两个入口：放在领域选择
            // 正下方、主题卡片之前，打开分区不用滚动就能点到。
            h('div', { className: 'v87fx-genrow v87fx-quickrow' },
              h('button', { className: 'v87fx-random-btn', type: 'button', onClick: runRandom, disabled: busy }, t('topicRandom')),
              h('span', { className: 'v87fx-recipe-blurb', style: { flex: 'none' } }, t('customLabel')),
              h('input', {
                className: 'v87fx-custom', type: 'text', value: customText,
                placeholder: t('customPlaceholder'),
                onChange: (e) => setCustomText(e.target.value),
                onKeyDown: (e) => { if (e.key === 'Enter') runCustom(); },
              }),
              h('button', { className: 'v87fx-custom-btn', type: 'button', onClick: runCustom, disabled: busy }, t('customGen')),
            ),
            h('p', { className: 'v87fx-libhint' + (offline ? ' is-error' : '') },
              offline
                ? t('libOffline')
                : (domainGames(lib, genDomain)[0]
                  ? t('domainLatest', { n: domainGames(lib, genDomain).length, title: domainGames(lib, genDomain)[0].title })
                  : t('domainFresh'))),
            h('h4', { className: 'v87fx-subject-name', style: { margin: '14px 0 8px', fontSize: '13px' } },
              t('topicsTitle') + ' —— ' + genDomain.name + '：' + genDomain.blurb),
            h('div', { className: 'v87fx-recipes' },
              genDomain.topics.map((topic, i) => h('button', {
                className: 'v87fx-recipe', type: 'button', key: topic.key,
                disabled: busy,
                onClick: () => runTopic(topic),
              },
                h('span', { className: 'v87fx-recipe-top' },
                  h('span', { className: 'v87fx-recipe-emoji', 'aria-hidden': true }, topic.emoji),
                  h('span', { className: 'v87fx-recipe-name' }, topic.name),
                  i < 9 ? h('kbd', { className: 'v87fx-kbd' }, String(i + 1)) : null,
                ),
                h('span', { className: 'v87fx-recipe-blurb' }, topic.idea),
              )),
            ),
            status ? h('p', { className: 'v87fx-status' + (status.ok === false ? ' is-error' : '') }, status.text) : null,
          ),
          h('section', { className: 'v87fx-card v87fx-games', style: secStyle('games') },
            h('h3', { className: 'v87fx-card-title' }, t('gamesTitle')),
            h('p', { className: 'v87fx-note' }, t('gamesNote')),
            h('a', { className: 'v87fx-open', href: GAMES_SITE_URL, target: '_blank', rel: 'noreferrer noopener' }, t('gamesOpen')),
            h('p', { className: 'v87fx-note', style: { margin: '10px 0 0' } },
              t('gamesOnline') + ' ',
              h('a', { className: 'v87fx-link', href: GAMES_SITE_URL, target: '_blank', rel: 'noreferrer noopener' }, 'fumolan.github.io/kid-quests-www'),
              ' · ' + t('gamesSource') + ' ',
              h('a', { className: 'v87fx-link', href: GAMES_REPO_URL, target: '_blank', rel: 'noreferrer noopener' }, 'github.com/fumolan/kid-quests-www'),
            ),
            h('p', { className: 'v87fx-note', style: { margin: '12px 0 0' } }, t('gamesShortcut')),
          ),
        ),
        ),
      );
    }

    return {
      inject: ['slots', 'locale', 'layout', 'uiWorkspace', 'workspaces'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, { zh: ZH, en: EN }), 'exchange: dictionaries');
        const t = ctx.locale.bind(NS);

        /** Idempotently point a workspace at the games folder, then open a new
         *  session there with the slot's prompt pre-filled in the input box. */
        const generate = (prompt) => Promise.resolve(ctx.workspaces.create({ path: GAMES_DIR }))
          .then((workspace) => {
            const workspaceId = workspace && (workspace.id || workspace.workspaceId);
            ctx.uiWorkspace.startSession(workspaceId, { prompt });
          });

        ctx.effect(() => ctx.slots.inject('main', () => ctx.slots.register(
          { name: 'main', key: PANEL_ID, locale: NS },
          () => h(ExchangePage, { t, onBack: () => ctx.layout.selectPanel(null), generate }),
        )), 'exchange: main panel');

        ctx.effect(() => ctx.slots.inject('sidebar.panellist', () => ctx.slots.register(
          { name: 'sidebar.panellist', id: PANEL_ID, order: 30, locale: NS, label: () => t('panel') },
          PanelIcon,
        )), 'exchange: sidebar entry');

        // On unload, leave the centre column only if THIS panel is on screen;
        // never reset another panel's or the conversation's selection.
        ctx.effect(() => () => {
          try {
            const info = ctx.layout.panelInfo.getSnapshot();
            if (info && info.activePanelId === PANEL_ID) ctx.layout.selectPanel(null);
          } catch { /* layout service already gone */ }
        }, 'exchange: leave panel on unload');
      },
    };
  },
});
