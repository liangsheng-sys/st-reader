# T109 交接：用 http 地址打开酒馆时，网页小剧场和划线也能用

## 做了什么
- 社区用户更新到 0.5.1 后仍是"这段 HTML 没能渲染出来"。真正原因和 0.5.1 修的"外链太慢"不是一回事：浏览器只在 **https 或本机地址**（localhost、127.0.0.1）的网页里提供两样东西（生成随机编号、算哈希），阅读器建 HTML 小窗和划线都用到它们。很多人用 `http://192.168.x.x:8000` 或 `http://服务器IP:8000` 打开酒馆，那里这两样都没有，于是每一块 HTML 一建就失败，划线、批注也会出错。
- 现在没有它们时改用阅读器自己带的替代，结果完全一样；以前的划线照样对得上。
- "这段 HTML 没能渲染出来"下面多一行原因；"复制诊断信息"里多两行：网址是不是安全连接、最近一次 HTML 失败的原因。下次再有人报，截图或诊断就能直接看出是哪一种。

## core 改动（D52，03 §5.13"T109 增补"）
- 新建 `src/core/secureFallbacks.js`：`randomId()`、`sha256()`、`sha256Bytes()`。
- `htmlRenderer`、`store`、`backupService`、`cardContent` 的随机编号，`anchor.hashRawText` 的哈希，改用上面两个。签名、存储格式不变。

## 改动文件
- core：`secureFallbacks.js`（新）、`htmlRenderer.js`、`store.js`、`backupService.js`、`cardContent.js`、`anchor.js`、`htmlRenderer.test.js`
- ui：`htmlBlocks.js`、`diagnostics.js`、`reader.js`、`ui.test.js`、`style.css`
- 文档：03、04（T109）、06（I070）、使用说明（HTML 一节一句、诊断一句）、CHANGELOG、manifest、SETUP（0.5.2）

## 怎么确认的
- 开发实例 8100 上让浏览器用 `http://stcr.test:8100` 打开（指向本机，但浏览器认为它不安全，和 http://IP 一样）：
  - 0.5.1：社区那段小手机 HTML 显示"这段 HTML 没能渲染出来"——复现了用户看到的。
  - 改后：正常显示手机界面；同一页面里算的划线哈希和标准结果逐字节一致。
- 自测：selftest 231、ui.test 72、HTML 浏览器 57（含两条新用例）、界面浏览器 114、缓存与备份全部通过。持久化与卡片导出浏览器测试只有 Ny 字体三项没过，是测试浏览器里没装开发字体（以前就这样），其余全过。

## 人类验收步骤
1. 发版后请那位社区用户在酒馆里更新阅读器，按 Ctrl+F5 刷新。
2. 打开那个聊天，应看到手机界面。
3. 如果还不行：请对方截图（失败提示下面那行"原因：…"），或者 Aa → ⋯ → 诊断 → 复制诊断信息，发过来。

## 只读自查
- 没有新增任何写聊天的接口调用；`node dev/audit-readonly.mjs` 静态边界检查通过。
- 本任务是否读写过 F:\Claude\xinllm\SillyTavern\data：否。

## 已知问题 / 没做的
- http 页面里浏览器还收走了"一键复制"的新接口；阅读器早就有旧办法兜底，没改。
- 不确定那位用户一定是 http 地址：如果对方是 https，下面那行原因会说明是什么，再按原因修。
