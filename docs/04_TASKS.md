# 04 · 任务板

状态：`待开始` / `进行中` / `待验收` / `通过` / `退回`。每张卡一次会话能做完。人类用 `prompts/` 里对应提示词开工。

## M0 立项
| ID | 任务 | 负责 | 状态 | 验收标准 |
|---|---|---|---|---|
| T00 | 建仓库与全部合同文档 | 规划者 | 通过 | 人类读 `01`、`05` 后确认"是我想要的阅读器" |
| T01 | 人类：**F 盘清出 ≥ 5 GB**（真实 ST 在 F 盘，只剩 145 MB）；E 盘保持 ≥ 3 GB | 人类 | 通过（2026-10-01 只读卷容量核对：F 约 37.17 GiB，E 约 6.84 GiB；未访问真实数据） | 资源管理器里 F 盘可用空间 ≥ 5 GB |
| T02 | 人类：在 `E:\st-reader` 目录能启动 `codex`（astra）与 `claude`（可切 Opus 5.5） | 人类 | 待开始 | 两个都能出现输入框 |

## M1 引擎与开发环境（astra）
| ID | 任务 | 负责 | 状态 | 验收标准 |
|---|---|---|---|---|
| T10 | **开发实例**：`dev/start-dev-st.cmd` + `.dev/config.yaml`（`dataRoot: E:\st-reader\.dev\data`，`port: 8100`，`listen: false`，`whitelistMode: true`）；首次运行自动建 `.dev/`、把仓库根以目录联接挂到 `.dev/data/default-user/extensions/st-reader`；`src/core/readonlyGuard.js`（包装 fetch，命中 D02 禁用接口即 throw）。补全 `SETUP_WINDOWS.md` 的"启动开发实例"一节 | astra | 通过 | 人类双击 `dev\start-dev-st.cmd`，浏览器打开 `http://localhost:8100`，扩展列表里有"阅读器 (ST Reader)"且控制台有占位日志 |
| T11 | **合成数据** `dev/fixtures/gen.mjs`（Node 内置模块，无依赖）：生成 ≥3 个角色（其一带作用域正则且加入 `character_allowed_regex`）、1 个群聊、楼层含 3–5 个 swipe 且各带思维链、代码块（≥3 种语言）、原始 HTML、超长楼（≥20k 字）、一份 ≥20 MB 聊天；一套带 `custom_css`（含 `#chat .mes_text` 与 `#chat .mes_text q` 选择器）的主题；≥3 条全局显示类正则（其一使用 `{{char}}`，其一带 minDepth/maxDepth）；开发实例里安装 Ny-font-manager 并登记 LICENSES。**不得复制任何真实聊天** | astra | 通过 | 双击开发实例后能在 ST 里打开这些角色与群聊；正则与主题可见 |
| T12 | **core 第一批**：`chatSource / messageModel / regexPipeline / formatter`；决定 §4.1 策略并写明理由；把 §5 接口写实；`dev/selftest.mjs`（Node 跑纯逻辑：header 解析、swipe/思维链取值、锚点、脱敏文本变换）+ 浏览器端 `stcrSelfTest()`（在开发实例控制台跑正则命中/深度/只跑一次断言） | astra | 通过 | `node dev/selftest.mjs` 全绿；开发实例控制台 `stcrSelfTest()` 全绿；未选中角色 A 时渲染 A 的聊天，A 的作用域正则命中 |
| T13 | **core 第二批**：`cssScope / store / anchor`；主题切换、新增 style 后重跑；store 导出/导入 JSON；锚点重定位含 orphan | astra | 通过 | 控制台演示：切主题后 `#stcr_chat` 内规则更新；导出 JSON 再导入数据一致；改正则后锚点仍能定位或进 orphan |
| T14 | **cardExport**：vendored `modern-screenshot`（登记 LICENSES）；`exportCard(rootEl, opts)` → PNG Blob；名字替换与屏蔽 span 变换函数（纯函数，进 selftest）；验证 Ny-font-manager 的 IndexedDB 字体在 PNG 里生效 | astra | 通过 | 控制台对一个楼层调用后下载出 PNG，字体与主题色正确，屏蔽词被盖住 |

## M2 阅读体验（Opus；T20 可立即开始，T21 起需 T12 交付）
| ID | 任务 | 负责 | 状态 | 验收标准 |
|---|---|---|---|---|
| T20 | **界面设计说明** `docs/02_UI_SPEC.md`：信息架构、三档宽度布局、抽屉、楼层工具条、选中浮层、批注面板、卡片工作台、设置条；线框用文字/ASCII；给出 2 套视觉方向（A/B）供人类选 | Opus | 通过 | 人类选出 A 或 B，并回答"找得到东西" |
| T21 | **阅读器主界面**：入口（魔杖菜单 + 顶栏按钮 + `/reader`）；抽屉四入口；正文分页/滚动；字号/行距/宽度/隐藏用户楼；思维链折叠与全展开；**swipe 切换**；接 §5 接口；ST 类名复用（D10/D12） | Opus | 通过 | 按 F1/F1a/F1b 验收；退出后 ST 主界面无变化 |
| T22 | **划线 / 批注 / 收藏 UI**：选中浮层、多色划线、批注编辑、批注列表与跳转、收藏楼层与收藏 swipe、收藏列表跨聊天；接 T13 | Opus | 通过 | 按 F7/F8 验收；刷新后仍在 |
| T23a | **卡片工作台·本体**（02 §6.1–6.3 + §6.4 第一层）：入口三处（楼层工具条 🖼、选中浮层"卡片"含跨楼选区、批注面板划线条目）；预览所见即所得；四套模板（继承主题 / 纸张 / 深色 / 书摘）；三档尺寸；三种遮盖样式 + "统一长度"开关；**自动名字替换**总开关（{{char}}→char、{{user}}→user、群成员→char1..N）与实时映射列表（只显示"自动"）；永久屏蔽词列表（增删，与 `store.maskWords` 同表）+ 预览里点词临时遮住 / 加入永久；显示名字行 / 包含思维链 / 底部署名开关；书摘模板带"我的想法"（取该选段的批注）；导出 PNG 到下载目录，导出期间禁用按钮，`onWarning` 在工作台展示；严格按 03 §5.9 选段合同（在 `createCardMessage` 副本上裁剪，`replaceNames:false` 导出）；关闭时释放 handle / DOM / Blob URL。**本卡不做**自定义替换规则 UI 与图片导入：右侧"[管理替换规则…]"按钮显示但灰置，提示"下一版"；"小图案"样式只提供六个内置图标 | Opus | 通过 | 按 F2 / F2a 验收（屏蔽词、自动名字、三种遮盖、四模板、跨楼选段、导出 PNG）；导出后 ST 聊天与候选不变 |
| T23b | **替换规则与素材管理**（02 §6.4 第二层 + §6.5 + §1.5 "设为替换词"）："管理替换规则"面板（原词 / 替换为文字或图案 / 作用范围全部或仅某角色 / 区分大小写 / 整词，增删改，走 `store.replaceRules`）；三处添加入口（面板 +、预览点词"总是替换为…"、阅读器选中浮层"屏蔽 ▾ → 设为替换词…"）；映射列表补"我的规则"标签与优先级效果；图案选择条（六个内置图标 + `+ 导入图片`）；素材导入（PNG/JPG/WebP/SVG，≤200 KB×30，走 `store.assets`，改名 / 删除含"N 条规则在用"提示）；书摘模板"封面"可选导入图片；规则与素材随 T22 的备份导出 / 导入 | Opus | 通过 | 在 T23a 通过后开工。按 F2a 验收：自定义规则覆盖自动规则、长词优先、作用范围生效、导入图片能当遮盖图案与替换图案、备份往返后规则与图片仍在 |

## M3 集成与验收
| ID | 任务 | 负责 | 状态 | 验收标准 |
|---|---|---|---|---|
| T30 | **性能与只读审计**：50 MB fixture 打开 < 3 s、翻页流畅、切换聊天内存回落；全仓库 grep 禁用接口为空；`install/link-to-my-st.cmd`（只建目录联接，路径写死为 `F:\Claude\xinllm\SillyTavern\data\default-user\extensions\st-reader`，存在则提示不覆盖）；补全 `SETUP_WINDOWS.md` 安装一节；写 `docs/M3_验收清单.md`（F1–F9 逐条勾选表）；**另含**：修 I018①、按 06 拍板语义实现 I019、≥50 MB 合成文件实测、`unlink-from-my-st.cmd`、修 I013 反复发生、把 `main` 快进到最终提交 | astra | 待验收（人工1–7步已完成；NF2肉眼流畅，打开定量遗留 I020；本轮预取达标，I021 已由 T42 完成） | 人类能看懂清单；性能数据及未达标项如实见 T30 交接 |
| T31 | **交付前只读复查**：只读铁律、无出站请求、许可登记、`.dev` 未入库 | Fable | 通过（报告 `handoff/2026-09-29_fable_to_human_T31.md`；须在 T30 后再复查一次） | 复查报告写 `handoff/` |
| T32 | 人类：双击 `install\link-to-my-st.cmd`，重启 ST，按 `M3_验收清单.md` 逐条验收，结论写 `07_FEEDBACK.md`；退回项由规划者拆新卡 | 人类 | 通过（人工步骤完成；NF2定量遗留另记I020） | 07 有记录 |

## M4 使用反馈修补与发布（v0.1.0）
先 T40（重构目录），其余 astra / Opus 卡按目录分工可并行；T44b 需 T44a 交付。
| ID | 任务 | 负责 | 状态 | 验收标准 |
|---|---|---|---|---|
| T40 | **仓库重构为可直接安装**（D17/D18）：`extension/*` 移到仓库根；更新 `dev/`、`install/`、自测与文档里的路径；`LICENSE`（AGPL-3.0）；每个源文件头加版权行；`manifest.json` 补 `homePage`、`auto_update:true`、`version 0.1.0`；`.gitignore` 加 `docs/*.png`；人类的反馈 txt 移到 `docs/feedback/`；`main` 快进 | astra | 通过（人类 2026-09-30 验收） | `node dev/selftest.mjs` 与 `ui.test.js` 全绿；人类重跑 `install/unlink-from-my-st.cmd` + `link-to-my-st.cmd` 后 ST 里扩展正常 |
| T41 | **core 修补**：①遮盖宽度按原词实际像素宽度（F14④，DOM 适配层测量）；②`ReplaceRule.to` 文字类型加 `background`（#RRGGBB）；③`maskCodeText(text, opts)` 与 `maskHtmlString(html, opts)`：只改文本节点，不碰标签 / 属性 / `<script>` 内容（F10b、F10a 用）；④store bookmarks 新增 `kind:'chat'`（F13）；⑤§5 合同更新；全部进 selftest | astra | 通过（人类 2026-09-30 验收；T42 已完成 I026 UI 测量接线） | selftest 新增项全绿；03 §5 有签名 |
| T42 | **UI 细节**（F14①②③、F15①②③）：Aa 对齐；隐藏思维链开关；替换文字背景色与色块颜色选择器（8 个预设 + 色号输入）；遮盖高度贴行高；I021 独立开关接线 | Opus | 通过（人类 2026-09-30 验收；遮盖高度按意见改为字高） | 人类肉眼；I021 场景：关自动名字仍替换"灯塔→某地" |
| T43 | **抽屉改造**（F12、F13）：按角色页跟随 ST 排序 + 临时切换下拉 + ST 标签筛选 + 搜索框；收藏页改为"收藏的聊天"（聊天列表项与阅读器顶栏加收藏聊天按钮）；楼 / swipe 收藏只留右侧面板 | Opus | 通过（人类 2026-09-30 验收；core 接口见 I030） | 372 角色样本（T11 可生成大量空角色）10 秒内找到；两处收藏不重复 |
| T44a | **HTML 渲染 core**（D15/D16）：`htmlRenderer.js`：识别两类 HTML；生成 `srcdoc`（注入高度上报脚本 + CSP meta）；`sandbox="allow-scripts"`；`allowNetwork` 开关重建 srcdoc；`renderStatic(html, opts)` 生成去脚本同源静态副本供截图；`exportRenderedHtml(html, {width, scale, maskWords, rules, crop})` → PNG Blob；进 selftest（识别、脱敏文本节点、CSP 字符串） | astra | 通过（人类 2026-09-30 验收；Node116/116；UI27/27；专项37/37；浏览器156/156；§5.13/I028/I029） | 默认断网渲染、脱敏 PNG；默认 2 倍、可选 3 倍清晰度；在静态预览任意框选、移动、调四角，支持缩小预览；正式 UI 仍属 T44b |
| T44b | **HTML 渲染 UI**（F10/F10a/F10b）：楼内"渲染 / 原文"切换（默认按设置，默认渲染）、宽度预设、允许外链按钮（含每次确认与提示文案）；卡片工作台"渲染视图"来源 + 裁剪框；代码块"复制脱敏版"按钮；02_UI_SPEC 补 §10 | Opus | 通过（人类 2026-10-01 验收；验收意见补做见交接信；截当前进度见 I032） | 用人类两个提示词生成的样本 HTML（由 T11 fixture 追加 2 楼合成样本，不用真实聊天）验收 |
| T45 | **脱敏阅读模式**（F11/D21）：设置条开关；渲染时套用 `maskText` / 规则；锚点按未脱敏文本；开关状态持久化 | Opus（core 需要什么写 06） | 通过（人类 2026-09-30 验收；core 无需新接口） | 开启后正文脱敏；已有划线不孤立 |
| T46 | **发布材料**（F16）：README.md 发布版（中文为主 + 英文简介；功能 GIF 可选；安装 URL；只读声明；第三方域名披露；参考项目致谢；AGPL 声明）；`CHANGELOG.md`；`docs/发布指南.md`（小白版：GitHub 网页建仓 → `git remote add` → 首次 push 用浏览器登录 → 打 tag v0.1.0 → 发 Release → 社区帖子模板含"公开源码、无信息收集、外链域名披露"） | astra | 通过（人类 2026-10-01“一直到46都做完了”）| 人类读指南能独立完成推送；本卡不实际推送或代替 T47/T48 |
| T47 | **发布前复查**：D02 / NF3 再审（含沙箱 CSP）；许可头；README 披露是否属实 | Fable | 通过（报告 `handoff/2026-10-01_fable_to_human_T47.md`，main 已快进） | 报告写 handoff |
| T48 | 人类：照 `docs/发布指南.md` 推送 GitHub，在真实 ST 里用 URL 重新安装验证，社区发帖 | 人类 | 待开始 | 帖子链接记 07 |
| I032 | **当前画面快照与外链截图 core（D23）**：createSandbox.snapshot() 返回当前静态 HTML；表单值可脱敏、滚动可还原、画布与动态样式可保留；生命周期和消息校验；HTML 截图默认内嵌外链展示资源，失败提示，保留断网；§5 合同、Node/浏览器/PNG 验证与交接 | astra | 待验收（2026-10-01；Node 119/119、UI 30/30、浏览器 172/172；交接见 I032_snapshot；不开始 T46） | 两个游戏结局、表单脱敏、滚动区、外链图片/字体/CSS 的实际 PNG；宿主不变；Opus 可按合同接“截当前画面” |

## M5 二次安装反馈修补（v0.2.0）
原文 `docs/feedback/2026-10-01_二次安装问题反馈.txt` 与四张截图（截图不入库）。T50/T52/T55 Opus，T51/T53/T54a astra，可并行；T54b 需 T54a。
| ID | 任务 | 负责 | 状态 | 验收标准 |
|---|---|---|---|---|
| T50 | **正文居中 bug**（反馈 1）：在开发实例用 ST 自带五套主题（Azure / Cappuccino / Celestial Macaron / Dark Lite / Dark V 1.0）与"气泡 / 文档 / 默认"三种 chat_display 逐一复现；查明是 cssScope 克隆了哪条规则、还是 `.stcr-mes--system` 误判、还是宿主 `text-align` 继承；修复并加浏览器回归断言（每套主题下 `.mes_text` 的 computed textAlign 为 start/left）。若根因在 core，写 06 交给 astra 并先在 UI 兜底 | Opus | 通过（人类 2026-10-02“已全部验收”） | 五套主题 × 三种显示模式下正文左对齐；人类在真实 ST 复查 |
| T51 | **裸 HTML 边界 + 透明背景**（D26）：`detectHtmlBlocks` 裸 HTML 只返回标签区间，前后散文留给正文；返回多段时逐段独立渲染；交互 iframe `background: transparent`，`allowtransparency`；selftest 覆盖"一行散文 + 大段 HTML + 一行散文" | astra | 通过（人类 2026-10-01 验收 core；UI 接线仍留给 Opus，见 I038） | fixture 新增该样本；开发演示散文在 iframe 外、按格式化器排版；正式阅读器仍需 Opus 接线 |
| I041 | **交互 HTML 高度抖动**（Opus T52 反馈；人类 2026-10-02 指派）：修复折叠外边距导致的高度循环；三种宽度稳定、交互可增高/缩短、内部滚动区保持，附浏览器回归 | astra | 通过（人类 2026-10-02“已通过，请继续T54a”） | 1366 / 1024 窗口下纸月样本高度稳定、无根滚动溢出；两层隔离与宿主只读保持 |
| T52 | **宽度与伸出**（D27，反馈 2）：①"跟随 ST"宽度改为读取宿主 `#sheld` 实际宽度（ResizeObserver 跟随）；②HTML 块在正文内时去掉白色外框；③预设宽度 > 正文宽度：伸到视口可用宽度（左右各留 16px），仍不够则 `transform: scale()` 等比缩到可用宽度并保持高度自适应，不再横向裁切；分页模式同样处理 | Opus | 通过（人类 2026-10-02“已全部验收”） | 桌面 1200 在 1366 宽窗口下完整可见；跟随正文时与 ST 聊天栏等宽（误差 ≤ 2px） |
| T53 | **重开提速**（D24；校验时机按 D28 修订）：内存 LRU（3 个 / 150 MB）缓存原始数组与页；预取当前聊天第一页；命中先显示、后台 search 校验，60 秒内复用结果；变化只通知，不自动替换正文 | astra | 通过（T57 按 D28 整合，人类 2026-10-02 验收）（T57 已整合并处理 I040；首屏 <300 ms 实测通过；原 T53 功能已交付；T59 抽屉重展开及横幅接线见 I042） | 缓存命中首屏渲染完成 <300 ms，后台校验另记；显式重新加载才取新正文 |
| T54a | **版本与更新 core**（D25）：`updateService.js`：`getVersion()`（读 manifest）、`checkUpdate()`（POST `/api/extensions/version` {extensionName:'st-reader', global}）、`runUpdate()`（POST `/api/extensions/update`）、`getChangelog()`（fetch 同源扩展目录 `CHANGELOG.md`，解析为版本段落）、`store.settings` 记 `lastSeenVersion`；全局 / 用户目录两种安装位置都要处理；D02 清单不变，README 披露补"检查更新由 ST 访问 github.com" | astra | 待验收（Node 145、UI 30、完整浏览器 210；开发联接零 Git；交接见 T54a） | 开发实例里（联接安装，无 git 远端）按钮显示"开发目录，不可更新"而不报错；selftest 覆盖 changelog 解析 |
| T54b | **版本与更新 UI**：Aa → 更多设置顶部显示"ST Reader v0.2.0"、"检查更新"按钮（有新版 → "立即更新" → 完成后提示刷新）；更新后首次打开阅读器弹"本次更新"面板（CHANGELOG 对应版本段）；可关闭"更新提醒" | Opus | 通过（人类 2026-10-02 验收） | 人类在真实 ST 点检查更新能看到结果 |
| T55 | **使用说明**（反馈 5）：写 `docs/使用说明.md`（面向用户、自然语言、按"读 / 记 / 分享 / HTML / 设置与备份 / 常见问题"组织，≤ 2500 字，不出现任务 ID 和内部术语）；阅读器 Aa → 更多设置加"使用说明"按钮，在阅读器内以面板渲染该文件（同源 fetch + ST 的 showdown + DOMPurify），README 也链接它 | Opus | 通过（人类 2026-10-02“已全部验收”） | 人类读完能自己找到每个功能 |
| T56 | 社区帖子：规划者已写草稿 `docs/社区帖子_v0.1.0.md`，人类改成自己的口气后发 | 人类 | 待验收 | 人类满意 |
| T57 | **整合与 0.2.0**：①把 `task/T53-memory-cache` 合入 main（冲突以 main 为准，I047）；②按 D28 改 T53 校验时机，首屏 < 300 ms 进浏览器自测；③manifest 0.2.0；④CHANGELOG 0.2.0 补重开提速与 D29 静音两行；⑤README 安装节 + 使用说明常见问题 + SETUP §3 写 D30；⑥README 只读节加 D29 那句话；⑦自测全绿后快进 main，停下等 Fable 复查 | astra | 通过（人类 2026-10-02 验收）（已整合 T53、实施 D28、升版并补 D29/D30 文档；最终自测与提交见 T57 交接） | Node / 浏览器 / UI 自测全绿；缓存命中首屏 < 300 ms；文档三处有 D30 |
| T58 | 人类：按发布指南第 9 节推送与发 Release | 人类 | 待开始 | GitHub 有 v0.2.0 |
| T59 | **M5 收尾 UI**：①I042 抽屉每次 `open()` 调 `prefetchCurrentChat().catch(()=>{})`；②D28 横幅"此聊天有新内容，点击重新加载"；③D29 约束③：静音恢复加 `try/finally`、`pagehide`、根节点移除兜底，且只选 `#chat .mes style`；④D30 两份并存提示（core 能区分则接，否则写 06） | Opus | 通过（人类 2026-10-02 验收）（task/T59-m5-wrapup；④ core 分不出两份安装，略过并记 I048） | 在 T57 合并后的 main 上开工；抽屉重开能看到预取请求；fixture 改动后横幅出现；异常后宿主样式恢复 |
| T60 | 人类：按使用说明"两份安装"一节，双击 `install/unlink-from-my-st.cmd` 去掉联接，只保留 URL 安装；重启 ST 确认阅读器只出现一次 | 人类 | 通过（2026-10-02 人类运行 unlink 显示“联接不存在”，联接早已清理） | 扩展列表只有一个"阅读器 (ST Reader)" |
| T61 | 发布前复查 0.2.0（T47 清单 + D28 / D29 / D30 落实核对） | Fable | 通过（报告 `handoff/2026-10-02_fable_to_human_T61.md`，发布提交见该信） | 报告写 handoff |

## M6 0.2.1 修补
| ID | 任务 | 负责 | 状态 | 验收标准 |
|---|---|---|---|---|
| T62 | **隐藏楼误判为系统楼**（I050）：系统楼样式判定改为 `isNarrator || (isSystem && 名字为 System/空 && 无 swipes)`；其余 `is_system` 楼按普通楼渲染（头像、工具条、swipe、收藏、划线可用），名字旁加淡色小标签“已隐藏”；“隐藏用户楼”折叠对隐藏的用户楼同样生效；cardPieces/cardStudio 同步；fixture 星灯聊天第 1–3 楼加 `is_system:true`；浏览器回归；manifest 0.2.1；CHANGELOG 0.2.1 | Opus | 通过（人类 2026-10-03“已通过”，含验收后补充的“隐藏 ST 已隐藏的楼”开关） | 人类真实 ST 里被隐藏过的楼左对齐、能切 swipe；真正的旁白楼仍居中小字 |
| T63 | 复查 + 推送 0.2.1 | Fable / 人类 | Fable 复查通过（`handoff/2026-10-03_fable_to_human_T63.md`）；人类推送待做 | 同 T61 流程 |


## M7 信任与正确性修补（v0.3.0）
原文 `docs/feedback/v0.2.1真实使用反馈.txt`（截图不入库）。astra 缺席，core 由 Opus 按 D32 接管。顺序 T70 → T71 → T72 → T73，每卡一个分支、从上一卡合入后的 main 开工；T74 复查发布。提示词 `prompts/opus_T70-T73.md`。
| ID | 任务 | 负责 | 状态 | 验收标准 |
|---|---|---|---|---|
| T70 | **自动备份到 ST 服务器 + 轻量设置上服务器**（D33、I053）：core 新增 `backupService.js`：`scheduleMirror()`（3 s 防抖；阅读器关闭、`pagehide` 立即）、`mirrorNow()`、`restoreFromServer()`、`getMirrorStatus()`；store 每次 `mutate` 后触发；文件 `st-reader-backup.json` + 每日首写另存 `st-reader-backup-YYYYMMDD.json` 只留 7 份（多余用 `/api/files/delete` 删自己的文件）；`extension_settings['st-reader']` 存 `{rev, mirroredAt, bytes, lastSeenVersion, updateNotice}` 走 `saveSettingsDebounced`；启动比对 rev 并按 D33 合并；UI：Aa → 更多设置"备份"行显示上次时间与大小、"立即备份 / 从服务器恢复"；更新提醒改读 `extension_settings`；文档面板层级修正；README 只读与隐私段、使用说明"设置与备份"改写；03 §5.16 写合同；selftest 覆盖合并规则与 rev 比对；浏览器回归在 8100 真写 `.dev` 用户目录 | Opus | 通过 | 开发实例改一条批注后 3 秒内 `.dev/data/default-user/user/files/st-reader-backup.json` 更新；清站点数据再开阅读器批注自动回来并有提示；日备份不超 7 份；`audit-readonly` 仍通过；更新面板只弹一次 |
| T71 | **缓存校验事件驱动**（D34、I055）：`chatSource` 去掉 60 s 复用；当前聊天用 `getContext().chat` 实时比对并直接冷读；`index.js` 挂载时只读订阅 D34 列出的 `eventSource` 事件 → `invalidateChat(chatKey)`；非当前聊天每次后台校验；顶栏"重新读取"按钮；03 §5.14 改写；`chatCache.test.js` 更新 60 秒断言、补事件作废与实时比对；README 隐私段"60 秒"一句删掉 | Opus | 通过 | 在 ST 发一条新消息后立刻打开阅读器直接看到新楼、无横幅；改非当前聊天的 fixture 后打开出现横幅；"重新读取"可用；Node / 浏览器回归全绿 |
| T72 | **显示失败兜底 + 裸 HTML 边界**（I051、D35）：①`reader.js` 渲染抛错时显示转义原文（保留换行）、名字旁小标签"原样显示"、⋯菜单加"复制错误信息"（版本、楼号、错误栈，不含正文）并 `console.error`；②`htmlRenderer.detectHtmlBlocks` 按 D35 改，`htmlRenderer.test.js` 补"散文 + div 盒 + `<selection>` + details"；③fixture 新增一楼模仿社区结构（散文、三个 `<details><summary>`、带 inline style 渐变胶囊的 div 盒、含 `<style>` 的状态栏、一个 `<selection>` 自定义标签），正常渲染不得失败；④该样本五主题下过 `testTextAlignBrowser` | Opus | 通过 | 新样本：散文按正文排版、details 可折叠、div 盒进沙箱、`<selection>` 内文字按正文显示；用测试注入让格式化抛错时看到原文而不是"显示失败" |
| T73 | **卡片导出保留美化**（I052）：用 fixture 的正则美化楼（含楼内 `<style>`、`background-image` 为 data: 与 https 外链、`<char>` 标题）复现预览与 PNG 的差异；修 `cardSnapshot` / `cardExport`：楼内 `<style>` 克隆进快照并前缀到卡片根、`background-*` 全部 longhand 复制、外链图片按 D23 内嵌、失败逐项提示不整块丢；工作台状态栏加"预览与导出不一致？"提示 | Opus | 通过 | 预览与导出 PNG 肉眼一致；外链图片拿不到时 PNG 上有占位并有提示 |
| T75 | **显示修补**（I057–I059，人类 2026-10-21 要求 T73 后接着做，排在 T74 发布复查之前）：①裸 HTML 改在**正则之后**的正文上识别（`renderMessage` 增 `displayText`），正则改写 / 产出的 HTML 盒子与整页都按显示结果进沙箱；②楼内 `<style>` 不再因 `@keyframes` / `@font-face` / 反斜杠整段删除，改用浏览器 CSS 解析逐条清洗：保留 `@keyframes`（改名防撞 ST 动画）、去掉 `@font-face` / `@import` 与危险声明 | Opus | 待验收 | 正则把 div 换成 section 时只有盒子进沙箱、散文在外；正则产出的整页 HTML 进沙箱；带动画与 `content:"005"` 图标的状态栏有样式、会动 |
| T74 | 复查 + 0.3.0（manifest 0.3.0、CHANGELOG、README 隐私与 TT 一句、使用说明"备份"一节） | Fable / 人类 | Fable 复查通过（`handoff/2026-10-21_fable_to_human_T74.md`，含 T75）；人类推送待做 | 同 T61 流程 |

## M8 阅读打磨（v0.3.1）
提示词 `prompts/opus_T80-T83.md`。顺序 T80 → T81 → T82 → T83。
| ID | 任务 | 负责 | 状态 | 验收标准 |
|---|---|---|---|---|
| T80 | **导航与悬浮件**（反馈 2、6、8；I054、D37）：①跟随条重做：默认收成右缘一枚细长胶囊（楼名 + 候选序号），悬停 / 点按展开为整条（上一楼 ↑、下一楼 ↓、回到本楼开头、候选切换、收藏星）；≥1000px 停在正文列右侧空白处不压字，<1000px 贴右缘；"左 / 右"偏好记入 prefs；②键盘 `[` `]` 上下楼；③Aa → 显示新增"隐藏 HTML 工具条"（悬停 HTML 块时淡入）；④手机竖屏顶栏：标题 `min-width:0` 省略、✕ `flex-shrink:0` 固定右上、`padding-top: env(safe-area-inset-top)`；390×844 无头浏览器断言 ✕ 完全在视口内且可点；⑤README 当前边界加 TT 一句 | Opus | 已验收 | 1366 宽窗口下跟随条不与正文重叠；上下楼一键到位；手机档 ✕ 可点 |
| T81 | **脱敏统一**（D36、D38；反馈 3、5、10）：①Aa 脱敏区"自动名字"全局开关，四处跟随；②Aa 脱敏区"管理屏蔽词与替换规则…"按钮打开 `createRulesManager`；③规则编辑支持"更多原词"（`aliases`），列表一行显示 `灯塔、灯台 → 某地`；store 校验、导出 / 导入、`textTransforms` 长词优先含 aliases；旧 JSON 导入不受影响 | Opus | 已验收 | 开脱敏显示后角色名显示为 char；复制脱敏版代码里名字已换；一条规则两个原词都被替换；Aa 里一键到规则管理 |
| T82 | **滚动性能**（I020；反馈 1）：Performance 录 10 秒连续滚轮，定位 `ensureWindow` / `isShown` / `getBoundingClientRect` 的布局抖动；改 IntersectionObserver 哨兵 + 缓存楼高 + `content-visibility:auto` + passive 监听 + 进度条节流；`dev/test-performance.cmd` 新增"连续滚动 10 秒长帧（>50 ms）≤ 2、翻屏 P95 < 60 ms"并全绿 | Opus | 已验收（人类 2026-10-27；交接见 `docs/handoff/2026-10-27_opus_to_human_T82.md`） | 4000 楼样本滚轮阅读不卡顿；性能脚本通过且 I020 可关 |
| T83 | **内联 SVG**（反馈 12）：正文格式化器放行 `<svg>` 及常用子标签（仍禁 `href / xlink:href`、脚本、外部 `use`）；沙箱与卡片导出中 SVG 可见；fixture 加一楼含内联 SVG 图标与渐变 | Opus | 待验收（2026-10-27，交接见 `docs/handoff/2026-10-27_opus_to_human_T83.md`） | 样本楼 SVG 在正文、卡片 PNG 里都可见 |
| T84 | 复查 + 0.3.1 | Fable / 人类 | 通过；v0.3.1 已推送并打标签 | 同 T61 流程 |

## M9 速度与小修（v0.3.2）
原文 `docs/feedback/v0.3.1真实使用反馈.txt`（2026-10-31）。astra 仍缺席，core 由 Opus 按 D32 接管。顺序 T90 → T91 → T92，每卡一个分支、从上一卡合入后的 main 开工；T93 复查发布。提示词 `prompts/opus_T90-T92.md`。
| ID | 任务 | 负责 | 状态 | 验收标准 |
|---|---|---|---|---|
| T90 | **打开速度**（I060、I061、D39；反馈 4）：①`store` 为"瞬时状态"键提供不触发 `onChange` 镜像、不递增 rev 的写法（§5 只增），`prefs.js` 的进度 / 候选记忆改走它；关闭阅读器与 `pagehide` 时若有积压最多补写一次；`backupService.test.js` 断言"连续写进度 10 次不触发 mirror"；②Aa → 更多设置新增"诊断"行：最近一次打开的分段耗时（读 ST 文件 / 解析 / 建首批 / 首屏排版 / 沙箱数 / 楼数 / 文件大小 / 缓存命中 / 备份大小与上次镜像耗时 / 浏览器与版本），"复制诊断信息"按钮，不含任何正文；③新样本 `STCR-96-重楼-240楼`（每楼：散文 + 带 `<style>` 与三个 `<details>` 的状态栏盒 + 一张小 data: 图 + 命中一条显示正则，末楼带进度），`dev/generate-fixtures.cmd` 能生成；④在该样本上 Performance 定位热点（候选见 I061），修到：冷开（不含 ST 读文件）≤ 2 s、命中缓存重开 ≤ 300 ms、沙箱只为视口一屏内的楼创建、空闲预建不阻塞首屏；⑤`dev/test-performance.cmd` 新增 `--heavy` 跑这三条阈值并全绿；⑥使用说明"常见问题"加"打开很慢怎么办：复制诊断信息发给作者" | Opus | 通过（人类 2026-11-08"opus已经做完了"；交接 `handoff/2026-11-08_opus_to_human_T90.md`） | 开发实例：重楼样本从点击到能滚动 ≤ 2 s，重开几乎立刻；读 30 秒后 `.dev/.../user/files/st-reader-backup.json` 的修改时间不变；Aa → ⋯ → 诊断能复制出一段数字 |
| T91 | **抽屉列表缓存**（D41；反馈 3）：`chatSource` 五个列表函数加会话内内存缓存与"先给缓存、后台重拉、有差异再通知"的读法（§5 只增，例如 `options.onUpdate` 或新增 `watchList`）；`watchHostChatEvents` 命中时按 D41 作废对应列表（核对 ST `event_types` 里角色 / 群组增删改的事件名，只读订阅）；`drawer.js`：再次打开阅读器不出现骨架条、保持上次的页签 / 展开的角色 / 滚动位置，列表有变化时原地刷新不跳动；加"刷新"图标按钮；`chatCache.test.js` 或新文件覆盖缓存命中 / 作废 / 差异通知；README 隐私段"同一次页面会话内"那一段补一句列表缓存 | Opus | 通过（人类 2026-11-08；交接 `handoff/2026-11-08_opus_to_human_T91.md`） | 第二次打开抽屉立刻出现内容；在 ST 发一条消息后再开抽屉，"最近"里那一条排到最前；刷新页面后第一次仍是骨架条 |
| T92 | **收藏备注 + 顶栏图标开关**（D44；反馈 1、社区 1）：①`store.js` 校验 `kind:'chat'` 收藏的可选 `note`（≤ 500 字，去首尾空白，空串等于删除），导出 / 导入 / 合并测试；`chatFavorites.js` 加 `setFavoriteNote(chatKey, note)`；抽屉"收藏"页每行标题下灰字显示备注（一行省略，悬停全文），行尾铅笔打开小输入框（回车保存、Esc 取消），过滤框匹配备注；顶栏 ☆ 已收藏时点击弹"编辑备注 / 取消收藏"两项小菜单（避免误取消），未收藏时点击直接收藏；②`hostSettings` 白名单加 `topbarIcon`（布尔，默认 true）；`mount.js` 按它决定是否挂顶栏图标并支持运行时增删；Aa → 更多设置 → 显示加开关"在 ST 顶栏显示阅读器图标"；ST "扩展"面板加阅读器小块（`renderExtensionTemplateAsync`），只有这一个开关和一句"隐藏后可从魔杖菜单「阅读器」或 /reader 打开"；③使用说明"怎么打开"与"记"各加一句 | Opus | 通过（人类 2026-11-08；交接 `handoff/2026-11-08_opus_to_human_T92.md`） | 收藏页给一个聊天写备注，刷新后仍在，备份 JSON 里能看到；过滤框输入备注里的词能筛出它；关掉图标开关后顶栏图标消失、`/reader` 仍能打开、刷新后仍隐藏 |
| T93 | 复查 + 0.3.2（manifest、CHANGELOG、README 隐私段列表缓存一句、使用说明） | Fable / 人类 | Fable 复查通过（`handoff/2026-11-08_fable_to_human_T93.md`）；发布提交在 `task/T93-release-0.3.2`，人类推送待做 | 同 T61 流程 |

## M10 续写、主题与导出（v0.4.0）
顺序 T95 → T96 → T97，从 0.3.2 发布提交开工；T98 复查发布。提示词 `prompts/opus_T95-T97.md`。
| ID | 任务 | 负责 | 状态 | 验收标准 |
|---|---|---|---|---|
| T95 | **在酒馆里打开**（D40；反馈 2）：①顶栏新按钮（`fa-arrow-up-right-from-square`，"在酒馆里打开这个聊天"）+ 快捷键 `O`（输入框聚焦时不抢；02 §4 与使用说明登记）；②流程：ST 正在生成 / 存盘 → 提示并不动；首次弹 ST `callGenericPopup` 确认（文案说明 ST 会像平常打开聊天一样记录，可勾"不再提示"，存 prefs）；若就是 ST 当前聊天 → 只关阅读器并滚到正在读的楼；否则关阅读器 → 单聊 `selectCharacterById`（按 avatar 找下标）后 `openCharacterChat(文件名)`，群聊用 `getContext()` 上对应的群组打开函数（先核实名字，没有就提示"群聊暂不支持"并记 06）→ 等 `CHAT_CHANGED`（10 s 超时）→ `#chat .mes[mesid]` 存在则 `scrollIntoView`，否则提示"酒馆只加载了最后一部分楼层"；阅读器候选与 ST 不同时提示"酒馆显示的是它自己当前的候选"；③`audit-readonly` 名单不动、`readonlyGuard` 不动；核对 `openCharacterChat` 期望的文件名有无 `.jsonl`；④README"只读与隐私"加一段、01 NF5 加例外一句、使用说明"读"加一条；⑤浏览器回归在 8100 做（ST 会改写样本角色卡的 `chat` 指针，测后重生成样本或从 `.tmp/<task>-keep/` 还原，fixture 哈希自测才能过） | Opus | 通过（人类 2026-11-09"继续"；含抽屉 ↗ 补充；交接 `handoff/2026-11-09_opus_to_human_T95.md`） | 阅读器里读到第 N 楼按 `O` → 回到 ST，当前聊天已切到这个聊天并停在第 N 楼附近；ST 的候选序号没变；选一个 ST 正在生成的时刻按 `O` 只出提示 |
| T96 | **阅读器主题与铺满**（D42；反馈 5）：①prefs 加 `theme: host / paper / night`、`widthMode: host / full / custom`；Aa → 显示加"主题"三段与"正文宽度"三段（自定义时显示现有滑块）；②`style.css` 在 `#stcr_root[data-theme="paper"]` 与 `[data-theme="night"]` 内覆盖 ST 主题变量与阅读器外框变量，配色取 `cardStudio` 纸张 / 深色模板同一组值；楼层去气泡底色与边框、名字行弱化、默认行距 1.8、楼间距加大；抽屉 / 面板 / 浮层同步换肤；不改字体；③"铺满"：正文列 `max-width:none`，左右留 24–40 px 页边距，HTML 块"跟随正文"随之变宽；④五个 ST 主题 × 三个阅读器主题 × 两种宽度在 8100 截图核对（含正则美化楼、HTML 楼、系统楼、划线四色对比度）；`uiBrowser.test.js` 断言切回 host 时正文计算样式与改前一致；⑤02 §2 / §9 记录 | Opus | 通过（人类 2026-11-09"继续"；交接 `handoff/2026-11-09_opus_to_human_T96.md`） | 切到"纸张"后整个阅读器变暖白纸色、正则美化与状态栏仍在；开"铺满"后正文撑满两侧面板之间；切回"跟随酒馆"和原来一模一样；刷新后设置保持 |
| T97 | **导出为文档**（D43；社区 2、I056）：①core 新建 `documentExport.js`：`exportDocument(handle, options, {onProgress, signal}) → {filename, mimeType, blob}`；文字从显示 DOM 取（块级换行、`<br>` 换行、列表加"· "、去 `<style>` / 脚本 / 图片），按选项剔除 HTML 块、`<details>`、表格、代码块；TXT 版式：`名字：`（或 `user：` / `char：`）一行、正文、楼间空行、可选 `第 N 楼 · 时间` 小标题；HTML 版式：单文件、内联纸张样式（与 T96 同源）、思维链与折叠块用 `<details>`、无脚本、`<meta charset>`、图片只内嵌 data: 与同源可读的（复用 D23 的内嵌工具），其余留 `[图片]`；脱敏复用 `redact.js` / `cardTransforms` 的规则与自动名字；文件名 `角色名 - 聊天名.txt/.html`（脱敏开时名字也换）；Node 测试覆盖文字提取与剔除规则，浏览器测试在纸舟与重楼样本上导出并断言不含 `*`、`#`、竖线表格符与 `<script`；4000 楼样本分批生成有进度与取消、内存回落；②UI：顶栏 ⋯ 加"导出为文档…"对话框，选项见 D43，记住上次选择；③README"能做什么"一句、使用说明"分享"一节、03 §5 合同 | Opus | 通过（人类 2026-11-09"合并吧"；含"导出原始聊天（.jsonl）"补充；交接 `handoff/2026-11-09_opus_to_human_T97.md`） | 纸舟聊天导出 TXT 用记事本打开：每楼"名字："起头、没有 Markdown 符号、状态栏没了；勾上思维链导出 HTML，断网用浏览器打开能展开"思考过程"；开脱敏后名字变 user / char |
| T98 | 复查 + 0.4.0 | Fable / 人类 | Fable 复查通过（`handoff/2026-11-09_fable_to_human_T98.md`）；发布提交在 `task/T98-release-0.4.0`，人类推送待做 | 同 T61 流程 |

## M11 兼容与导出修补（v0.4.1）
原文 `docs/feedback/v0.4.0真实使用反馈.txt`（2026-11-16）。astra 回归（D45），core 归 astra。顺序 T100 → T101（astra）→ T99（Opus，⑤ 要等 T101 合入 main）→ T102 复查发布。提示词 `prompts/astra_T100-T101.md`、`prompts/opus_T99.md`。
| ID | 任务 | 负责 | 状态 | 验收标准 |
|---|---|---|---|---|
| T100 | **主题变量克隆放行**（D46、I063）：`cssScope.scopeDeclarationValue` 对资源属性里的 `var()` 改为"解析得到且全部定义安全才保留"：收集同一轮所有样式表里该自定义属性的定义（含 `:root`／`html`／`body`／`#chat` 规则与 `#chat` 行内 style，兜底 `getComputedStyle`），递归 ≤ 4 层、含回退值，逐个过现有地址检查；任一失败或 `attr()` 仍丢弃。`selftest` 加三组：`:root{--a:#fff} #chat .mes_text q{background:var(--a)}` 保留；`--b:url(https://evil.example/x.png)` 丢弃；`--c:var(--a)` 两层解析保留。浏览器自测：把絮语字幕条那一组规则（只取 `q` 相关五条，变量用假值）注入 8100 的 `#custom-style`，断言阅读器里 `q` 的 `background-color` 与宿主一致。03 §5.7 样式合同补一段 | astra | 通过 | 人类在真实 ST 用絮语主题、阅读器"跟随酒馆"：对白字幕条和 ST 里一样有反色条底；`node dev/selftest.mjs` 与 `dev/test-release.cmd` 全绿 |
| T101 | **导出包含酒馆隐藏楼（core）**（D47、I064）：`include` 新增 `stHidden`（默认 true）；"系统楼"判定（`isNarrator`，或 `isSystem` 且名字 System／空且无候选）搬进 core（`messageModel.js` 导出 `isSystemLikeFloor` 与 `isStHiddenFloor`），`exportDocument` 按新判定跳楼，`stats` 加 `skippedHidden` 与 `skippedSystem`；`documentText.test.js` 覆盖四种组合；03 §5.22 只增；`DOC_INCLUDE_DEFAULTS` 加键。UI 对话框不动（T99 ⑤ 接） | astra | 通过 | 用 fixture 星灯聊天（1–3 楼 `is_system:true`）导出"整个聊天"：默认包含那三楼；`include.hidden` 仍默认 false 时旁白楼不出现 |
| T99 | **小开关与导航合集**：①Aa → ⋯ 加"在酒馆里打开前先确认"开关（读写 T95 的 prefs 键 `openInStConfirm`，把勾过的"不再提示"重新打开）；②Aa → ⋯ → 显示加"`[` `]` 换候选（旧习惯）"开关，默认关；开着时 `[` `]` 换候选、`,` `.` 上下楼，02 §4 与使用说明写明；③导航（人类反馈 2）：胶囊展开列里"回到这一楼开头"旁加"到这一楼结尾"（`fa-arrows-down-to-line`）；底部进度条两端加"第一楼"／"最后一楼"两枚小按钮（Home／End 已有，提示里写键名），手机档也放得下；④诊断信息加一行"宿主：SillyTavern／TauriTavern"（`window.__TAURI__` 或 UA 含 Tauri 即 TT）与 ST 版本号（`getContext()` 里能拿到就写）；⑤导出对话框按 D47 拆成"酒馆里隐藏过的楼"（默认勾）与"系统提示与旁白"两项，范围／勾选变化时实时显示"将导出 N 楼（跳过 M 楼）"，完成提示写跳过数——此项要等 T101 合入 main 后做 | Opus | 通过 | 勾过"不再提示"后能在 Aa → ⋯ 里重新打开，再按 O 又弹确认；开"旧习惯"后 `[` `]` 换候选；胶囊里点"到结尾"滚到本楼末行；底栏两端能跳首末楼；诊断里有"宿主"一行；导出对话框默认勾"酒馆里隐藏过的楼"且显示楼数 |
| T102 | 复查 + 0.4.1（manifest、CHANGELOG、README 兼容一句、使用说明导出一节） | Fable / 人类 | Fable 复查通过（`handoff/2026-11-17_fable_to_human_T102.md`）；发布提交在 `task/T102-release-0.4.1`，人类推送待做 | 同 T61 流程 |

## M12 番外与卡片模板（v0.5.0）
从 0.4.1 发布提交开工。astra：T103；Opus：T104（不依赖 astra，可先做）→ T105（等 T103 合入 main）；T106 复查发布。提示词 `prompts/astra_T103.md`、`prompts/opus_T104-T105.md`。
| ID | 任务 | 负责 | 状态 | 验收标准 |
|---|---|---|---|---|
| T103 | **番外识别引擎**（D48）。开工前先顺手把 I066 的 ①（相对地址重定基址）、②（`-webkit-box-reflect` 进清单）、④（变量检查按名缓存）与 03 §5.22 那行旧描述修掉，同一分支、单独一个提交：core 新建 `sideStory.js`（纯函数，Node 可测）：`normalizeSideStoryRules(raw)`（三类规则的校验与默认值，坏值回默认）、`classifySideStory(handle, rules, {swipeOf?})` → `{floors: Set<楼号>, segments: Map<楼号, [{start,end,swipe}]>}`（关键词法：用户楼命中 → 该楼与其后到下一用户楼前的楼整楼；隐藏法：`isStHiddenFloor`；标签法：在 `renderMessage(...).displayText` 上找开始／结束标记或正则，返回 UTF-16 区间，可先用原文粗筛）；片段在排好版 DOM 里的定位复用 `htmlBlockLocate` 的做法，给出 `locateSegments(root, displayText, ranges)` → `Range[]`；推荐两个视图都渲染整楼、只隐藏另一部分，锚点不受影响，`renderMessage` 若仍需新参数以**新增**方式定义；`exportDocument` 的 `options` 加 `view: 'all' / 'main' / 'side'` 与 `sideStory: rules`，`stats` 加 `skippedByView`；fixture 新增一个聊天（≥ 40 楼）：三段 `<小剧场>…</小剧场>`、一段 `<details><summary>番外</summary>…</details>`、两处"请暂停正文，写一个小剧场"用户楼 + 回复、五楼 `is_system:true` 的隐藏楼；`selftest` 覆盖三法与导出两视图；03 §5.23 写合同；规则存储键名写进 §5.23（建议 `stcr:ui:sidestory:rules:v1`、每聊天开关 `stcr:ui:sidestory:chat:v1`） | astra | 通过（人类 2026-11-20；`handoff/2026-11-17_astra_to_human_T103.md`，含 I066 小修） | Node 自测全绿；fixture 上 `classifySideStory` 结果与人工数的一致；导出"只正文"TXT 里没有任何小剧场文字、"只番外"TXT 里只有小剧场且带楼号 |
| T104 | **卡片模板升级与自制模板**（D49、F22）：①工作台右栏重排为"模板 / 配色 / 排版 / 页眉页脚 / 遮盖"五组可折叠区，默认只展开模板与遮盖；②新控件：页眉（图标选 Font Awesome 内置几枚、标题、日期开关）、按语、页脚（署名已有 + 日期、字数开关）、字号档（小／中／大）、行距、字距、对齐、内边距、圆角、配色（≥ 16 组预设 + 自定义两色与角度，字色按底色自动取深／浅并保证 4.5:1）、纹理（无／格纹／点阵／横线，纯 CSS）、字体族（跟随正文／系统衬线／无衬线／楷体）；③四套内置模板改为"预设 = 一组选项值"，外观与现在一致（T73 的像素对照继续通过）；④"另存为模板"、重命名、删除、设为默认；模板行内置四套之后显示自制的；⑤模板 JSON 导出（文件 + 复制文本）／导入（文件 + 粘贴），`css` 字段经 T75 清洗器逐条处理并强制前缀到该模板卡片根，不合法整份拒绝并提示原因；⑥存储 `stcr:ui:card:templates:v1`（≤ 30 个、每个 ≤ 20 KB），随备份；`ui.test.js` 覆盖校验、导入拒绝、前缀；浏览器自测导出 PNG 与预览一致；02 §6.2 改为"内置四套 + 自制"；使用说明"分享"一节更新。参考项目要点见 `research/参考项目对比.md` 末节，人类原话"灵活学习" | Opus | 通过（人类 2026-11-20；`handoff/2026-11-17_opus_to_human_T104.md`，含 D50 七套主题与 D51） | 调一套配色与页眉另存为模板，刷新仍在、导出 PNG 与预览一致；导出 JSON 粘贴到另一个浏览器导入后一样；含 `url(https://…)` 的 CSS 被拒绝并说明 |
| T105 | **番外视图 UI**（D48、F21）：①Aa → 新增"番外"区：三种规则各一行开关 + 编辑（标签：开始／结束或正则；关键词：标签式多词），"这个聊天不分番外"开关；②顶栏在当前聊天有番外时出现三段切换"正文／番外／全部"（没有命中时不显示），快捷键 `V` 轮换（02 §4 登记）；③正文视图：片段级折叠条"番外 · 约 N 字 · 去番外看"（点击切到番外视图并滚到那条），整楼级复用 `foldRuns` 折叠条"— 番外 · N 楼 —"；④番外视图：每条前标"第 N 楼"（片段加"候选 2/5"），点它回正文视图那一楼；划线、收藏、卡片选段在两个视图都可用，锚点不变；⑤两视图阅读进度分开记（瞬时键）；⑥导出对话框范围加"只正文／只番外"（用 T103 的 `view`）；⑦抽屉列表行若该聊天有番外显示一个小标记（可选）；浏览器自测用 T103 的 fixture；使用说明加"番外"一节 | Opus | 通过（人类 2026-11-20；`handoff/2026-11-18_opus_to_human_T105.md`，含 Opus 复查修正） | 在 fixture 上：正文视图看不到小剧场，番外视图只有小剧场且标楼号，点楼号回到正文那一楼；切视图后划线仍在；导出"只番外"得到的 TXT 只有小剧场 |
| T106 | 复查 + 0.5.0（manifest、CHANGELOG、README"能做什么"加番外与模板、使用说明） | Fable / 人类 | Fable 复查通过（`handoff/2026-11-20_fable_to_human_T106.md`，T104+T105 已合入 main）；发布分支 `task/T106-release-0.5.0` 已升版；更新日志与文字按 D51 交 Opus（`prompts/opus_T106-text.md`）后由人类推送 | 同 T61 流程 |

## M13 社区反馈修补
原文 `docs/feedback/未成功渲染html.txt`（2026-12-04）。人类授权 Opus 接手 core（D52）。
| ID | 任务 | 负责 | 状态 | 验收标准 |
|---|---|---|---|---|
| T108 | **外链慢时 HTML 小剧场不再渲染失败**（I069）：①`htmlRenderer.reportHeight` 在内容页解析完（`interactive`）时就开始量高度，不等 `DOMContentLoaded`（解析卡在半路时 body 出现 3 秒后先量）；②`createSandbox` 15 秒未量到高度时，未挂载仍拒绝并销毁，已挂载则保留、继续等，回调新增可选项 `onSlow`；③内容页读不到 `localStorage`／`sessionStorage` 时换成只在内存的替身；④UI 状态小字在 `onSlow` 后显示"外链资源还在加载…"；03 §5.13 只增 | Opus（D52） | 通过（人类 2026-12-04 免验收直接发版 0.5.1；交接信 `handoff/2026-12-04_opus_to_human_T108.md`） | 社区样本在外链 CDN 卡住时 2 秒内显示手机界面；HTML 浏览器自测含 I069 存储替身一项全绿 |
| T109 | **http 地址下 HTML 小剧场与划线可用**（I070）：①core 新建 `secureFallbacks.js`：`randomId()`（无 `randomUUID` 时用 `getRandomValues` 生成同格式 v4）、`sha256()`（无 `crypto.subtle` 时用纯 JS，结果逐字节相同）；`htmlRenderer`、`store`、`backupService`、`cardContent`、`anchor` 改用它们；②"这段 HTML 没能渲染出来"下面一行写原因；③诊断信息加"连接：安全／不安全"与"HTML 渲染：最近一次失败原因"；④使用说明 HTML 一节加一句、诊断一句同步 | Opus（D52） | 通过（人类 2026-12-04 授权直接发版 0.5.2；交接信 `handoff/2026-12-04_opus_to_human_T109.md`） | `http://stcr.test:8100`（isSecureContext=false）打开社区样本能渲染；该页面算出的划线哈希与 Node 一致 |
| T110 | **iPhone 兼容**（I071）：①`secureFallbacks.timeoutSignal`（没有 `AbortSignal.timeout` 时用 AbortController + setTimeout，Node 里 unref）、`errorDetail`；备份 / 更新请求改用它；备份状态多 `detail`（浏览器原话），诊断"备份"行带出；②诊断复制在点击同一拍里完成（版本号打开阅读器时先取好）；`copyText` 的文本框留在视口内、可编辑、`setSelectionRange`；复制不了时在"诊断"下面整行显示全文（只读、已选中）；③沙箱外壳与内容页启动即报到（`stcr:html-stage`），CSP 拦截只报指令名与 inline／协议名；`handle.state()` 给 `{stage, mode, fellBack, csp}`；内容页 5 秒没报到就改单层（同 token、同 ready；断网时宿主先去外链）；`onSlow(state)`；界面按卡住的步骤写"外链资源还在加载…"或"这块网页没能启动"；诊断加"HTML 卡住"与"HTML 单层小窗"两行；④使用说明诊断一句；03 §5.13 只增 | Opus（D52） | 通过（人类 2026-12-04 授权直接发版 0.5.3；HTML 一条待 iPhone 用户诊断确认；交接信 `handoff/2026-12-04_opus_to_human_T110.md`） | `http://stcr.test:8100` 去掉 `AbortSignal.timeout` 后备份、版本号正常；两条复制路都失败时诊断全文出现在按钮下面；`stallInner` 模拟内层装不上时 5 秒后改单层并正常显示 |
