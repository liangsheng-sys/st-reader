# T108 交接：外链连不上时，HTML 小剧场不再显示"没能渲染出来"

## 做了什么
- 社区反馈的小手机 HTML（`feedback/未成功渲染html.txt`）开头会去 jsdelivr 拿一个表情选择器脚本。国内常连不上，阅读器以前要等它下载完才算"渲染好"，等满 15 秒就放弃，显示"这段 HTML 没能渲染出来"。现在网页内容一出来就显示，外链脚本慢慢加载不影响。
- 网页真的被外链卡住、什么都画不出来时（例如开头有个连不上的普通脚本），不再放弃，接着等，工具条右边的小字从"正在渲染…"换成"外链资源还在加载…"。
- 这类模板常用浏览器的本地存储（localStorage）记东西，阅读器的安全小窗不给，脚本一读就中断，导致提示音、逐条出消息的效果没了。现在给它一个只在这一块里、关掉就消失的替身，脚本照常跑；不写盘，碰不到你的 ST。

## core 改动（D52，03 §5.13"T108 增补"）
- `htmlRenderer.js`：`reportHeight` 在内容页解析完（`readyState` 变 `interactive`）时就开始量高度，不等 `DOMContentLoaded`；解析被正文里的同步外链脚本卡在半路时，body 出现 3 秒后先量已出来的部分。（发版前改过一次：最初是"body 一出现就量"，冷启动加"更新了什么"弹窗时界面测试里楼会跳，原因是解析一半就报了偏小的高度。）新增 `provideStorage`，内容页读不到存储时装内存替身；`createSandbox`／`update` 新增可选 `onSlow`，15 秒没高度时已挂载的不拒绝不销毁、只回调一次，未挂载的行为不变。
- 合同只增不改；`readonlyGuard` 与 `audit-readonly` 未动。

## 改动文件
- `src/core/htmlRenderer.js`、`src/core/htmlRendererBrowser.test.js`（新增 I069 存储替身用例）
- `src/ui/htmlBlocks.js`（`onSlow` → "外链资源还在加载…"）
- `docs/03_TECH_SPEC.md`、`docs/04_TASKS.md`（M13 / T108）、`docs/05_DECISIONS.md`（D52）、`docs/06_ISSUES.md`（I069）

## 人类验收步骤
1. 双击开发实例的启动脚本（和以前验收一样，打开 `http://localhost:8100`）。
2. 点顶栏书本图标打开阅读器 → 左上角 ≡ → "按角色" → 纸舟（虚构）→ 聊天"T108-验收-小手机"。
3. 应看到第二楼是一部手机：顶上"方亦楷 · 在线"，三条对方消息（第一条是一张"给力"贴图），底下输入框。这是社区反馈的那段 HTML 原样。
4. 外链卡住的情况在你那里不好造（你的网络能连上 jsdelivr）。我在开发实例里用"能连上但不回话"的假地址模拟过：改之前 15 秒后显示"这段 HTML 没能渲染出来"，改之后 2 秒内出现手机界面。最好等发版后请反馈的那位社区用户再打开那个聊天看一眼。
5. 验收完可以留着这个聊天；发版前跑完整自测时，规划者把 `.dev/data/default-user/chats/STCR_T11_Paper/T108-验收-小手机.jsonl` 删掉就行。

## 只读自查
- rg 写聊天接口名单 → 本次改动没有新增任何命中（只动了沙箱内容页脚本与界面状态小字）。
- `node dev/audit-readonly.mjs` → 静态边界检查通过。
- 本任务是否读写过 F:\Claude\xinllm\SillyTavern\data：否。

## 测试
- `node dev/selftest.mjs`：229 项通过；`node src/ui/ui.test.js`：72 项通过。
- `test-performance --chat-cache --backup --ui-browser`：全部通过（界面主题浏览器 114 项）。
- HTML 浏览器自测：渲染 55 项（含新用例）、高度 18 项全部通过。
- `--core-browser` 完整自测：120 秒超时，HTML 截图一项报"开发字体缺失"。**在未改动的 main 上跑同一条命令，结果一样**（当时 QQPCTray 占着 CPU，新浏览器配置里也没有开发字体），属环境问题，与本次改动无关。

## 发版（0.5.1，人类 2026-12-04 免验收直接发版并授权 Opus 推送）
- 合入 main、升 0.5.1（manifest、SETUP、CHANGELOG），打标签 `v0.5.1`，推送 main 与标签，发 GitHub Release。
- 发版前自测：selftest 229、ui.test 72、HTML 浏览器 55（含高度 18）、缓存 / 备份、界面浏览器 114（升版后连跑两次）全部通过；T30 大文件速度门槛照旧未过（0.5.0 发版那次的记录也是未过，今天加载 1.4–1.7 秒反而更快），`--core-browser` 整套 120 秒超时在未改的 main 上同样出现，均属本机环境。

## 已知问题 / 没做的
- 沙箱里 `document.cookie`、`alert` 之类同样受限，没有替身；这份样本用不到，等有人反馈再说。
- 样本里调用 `triggerSlash` 发消息的按钮，在阅读器里本来就不会做任何事（只读，D02），这是预期行为。

## 给下一个人的话
- 测试时 8100 的阅读器备份会被新浏览器配置恢复（I068），我跑前把 `st-reader-backup*.json` 挪开，跑完按 cmp 还原，已核对一致。
