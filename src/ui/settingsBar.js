// ST Reader — AGPL-3.0
// 底部设置条（F1、F1a、F7/F8、F15、02 §1.8）。平时只是右下角的 Aa 圆钮。
// T42：两列栅格（左标签右控件），每行控件从同一条竖线起步；思维链"折叠 / 展开 / 隐藏"一组三选一。
// T45 验收后：两种样子可切换——"长条"（底部一条，各项横排、同一条中线对齐，不挡正文，默认）/ "面板"（T42 的两列栅格）。
// 同一套控件，只换 CSS（.stcr-settings--bar）。手机上两种都是底部半屏抽屉。
// ⋯ 里：排版、备份。T70 起自动备份到 ST 服务器；第一行是上次自动备份的时间与大小，第二行手动按钮。
// 自动备份用不了、且有数据 14 天没导出时，Aa 上亮一个小点（只提醒，不弹窗）。

import { h, iconButton } from './dom.js';
import { effectivePrefs, PREF_LIMITS } from './logic.js';
import { getPrefs, setPrefs } from './prefs.js';
import { setTopbarIcon, topbarIconOn } from './topbarIcon.js';

/** 主题当前正文字号（px），用于显示"18"这样的绝对数。 */
export function themeFontSize() {
    const size = parseFloat(getComputedStyle(document.body).fontSize);
    return Number.isFinite(size) ? size : 15;
}

/**
 * @param {{onExport:()=>void, onImport:()=>void, onMirror:()=>void, onRestore:()=>void, onManageRules?:()=>void, versionRow?:{el:HTMLElement, sync:()=>void}}} actions
 * versionRow：⋯ 顶部的版本与更新（T54b）；onMirror / onRestore：立即备份 / 从服务器恢复（T70）；onManageRules：打开屏蔽词与替换规则（T81）
 */
export function createSettingsBar({ onExport, onImport, onMirror = () => {}, onRestore = () => {}, onManageRules = () => {}, onSideSettings = () => {}, onDiagnostics = () => {}, versionRow = null }) {
    const fab = h('button', { type: 'button', class: 'stcr-btn stcr-fab', title: '阅读设置', 'aria-label': '阅读设置', 'aria-expanded': 'false', text: 'Aa' });
    const modeSeg = h('div', { class: 'stcr-seg', role: 'group', 'aria-label': '阅读模式' },
        h('button', { type: 'button', class: 'stcr-btn stcr-seg-btn', 'data-mode': 'scroll', text: '滚动' }),
        h('button', { type: 'button', class: 'stcr-btn stcr-seg-btn', 'data-mode': 'paged', text: '分页' }));
    const fontValue = h('button', { type: 'button', class: 'stcr-btn stcr-num', title: '点这里恢复主题字号' });
    const font = h('div', { class: 'stcr-set-item' }, h('span', { class: 'stcr-set-label', text: '字号' }),
        h('div', { class: 'stcr-set-ctl stcr-set-stepper' },
            iconButton('fa-minus', '字号减小', { 'data-font': '-1' }), fontValue, iconButton('fa-plus', '字号增大', { 'data-font': '1' })));
    const lineRange = h('input', { type: 'range', min: PREF_LIMITS.lineHeight.min, max: PREF_LIMITS.lineHeight.max, step: '0.1', 'aria-label': '行距' });
    const lineValue = h('button', { type: 'button', class: 'stcr-btn stcr-num', title: '点这里恢复主题行距' });
    const widthRange = h('input', { type: 'range', min: PREF_LIMITS.width.min, max: PREF_LIMITS.width.max, step: '10', 'aria-label': '正文宽度' });
    const widthValue = h('span', { class: 'stcr-num stcr-width-num' });
    // T96 / D42：正文宽度三选一；滑块只在"自定义"时出现
    const widthSeg = h('div', { class: 'stcr-seg', role: 'group', 'aria-label': '正文宽度' },
        h('button', { type: 'button', class: 'stcr-btn stcr-seg-btn', 'data-width-mode': 'host', text: '跟随酒馆', title: '和 ST 聊天栏一样宽（书页排版是 680）' }),
        h('button', { type: 'button', class: 'stcr-btn stcr-seg-btn', 'data-width-mode': 'full', text: '铺满', title: '撑满左右两个面板之间，两边留一点页边距' }),
        h('button', { type: 'button', class: 'stcr-btn stcr-seg-btn', 'data-width-mode': 'custom', text: '自定义', title: '用滑块自己定' }));
    const widthCustom = h('span', { class: 'stcr-width-custom' }, widthRange, widthValue);
    // T96 / D42：阅读器自己的主题。只换阅读器里的颜色和楼层样子，不改字体，不碰 ST
    const themeSeg = h('div', { class: 'stcr-seg', role: 'group', 'aria-label': '阅读器主题' },
        h('button', { type: 'button', class: 'stcr-btn stcr-seg-btn', 'data-theme-pick': 'host', text: '跟随酒馆', title: '颜色、聊天框都和 ST 主题一样' }),
        h('button', { type: 'button', class: 'stcr-btn stcr-seg-btn', 'data-theme-pick': 'paper', text: '纸张', title: '暖白纸色，去掉聊天框，像读书' }),
        h('button', { type: 'button', class: 'stcr-btn stcr-seg-btn', 'data-theme-pick': 'night', text: '夜读', title: '深色纸面，去掉聊天框，晚上看不刺眼' }));
    const hideUser = switchInput('隐藏用户楼');
    const hideStHidden = switchInput('隐藏 ST 已隐藏的楼');
    hideStHidden.el.title = '在 ST 里点过小眼睛（不发给模型）的楼，用户楼和角色楼都收成一行，点开能看';
    const redact = switchInput('脱敏显示');
    redact.el.title = '正文按屏蔽词与替换规则显示（只改阅读器里看到的，不改聊天）；划线照常可用';
    // T80：HTML 块上方的工具条平时藏起来（鼠标移到块上淡入；触屏点块右上角）；楼层胶囊放正文哪一侧
    const htmlBar = switchInput('隐藏 HTML 工具条');
    htmlBar.el.title = 'HTML 块上方那条"渲染 / 原文 / 宽度 / 截图"平时不显示；鼠标移到块上会淡入，触屏点块右上角的小圆点';
    const sideSeg = h('span', { class: 'stcr-follow-side', title: '写着楼名的那枚小胶囊（上一楼 / 下一楼）放在正文哪一边' },
        h('span', { class: 'stcr-set-switch-label', text: '楼层胶囊' }),
        h('span', { class: 'stcr-seg', role: 'group', 'aria-label': '楼层胶囊位置' },
            h('button', { type: 'button', class: 'stcr-btn stcr-seg-btn', 'data-side': 'left', text: '左' }),
            h('button', { type: 'button', class: 'stcr-btn stcr-seg-btn', 'data-side': 'right', text: '右' })));
    // T80 验收后：胶囊一直展开（上一楼 / 下一楼常驻）
    const followOpen = switchInput('胶囊默认展开');
    followOpen.el.title = '楼层胶囊的 ↑ ⤒ ↓ 和收藏一直显示，不用先把鼠标移上去';
    // T81/D38：全局的自动名字。脱敏显示、复制脱敏版代码跟它走；分享卡片和 HTML 截图打开时从它起步，窗口里还能临时关
    const autoNames = switchInput('自动名字');
    autoNames.el.title = '自动名字（角色名、你的名字换成 char / user）：脱敏显示、复制脱敏版代码、分享卡片、HTML 截图都按这个起步';
    autoNames.el.append(h('span', { class: 'stcr-set-hint stcr-set-switch-hint', text: '角色名、你的名字换成 char / user' }));
    const rulesBtn = h('button', { type: 'button', class: 'stcr-btn stcr-text-btn stcr-set-rules', onclick: () => onManageRules(),
        title: '屏蔽词和"某个词总是换成什么"的规则；脱敏显示、分享卡片、HTML 截图共用这一张表' },
        h('i', { class: 'fa-solid fa-list-check', 'aria-hidden': 'true' }), ' 管理屏蔽词与替换规则…');
    // T105：番外。三种识别办法与"这个聊天不分番外"都在弹出的对话框里（sideStory.js）
    const sideBtn = h('button', { type: 'button', class: 'stcr-btn stcr-text-btn stcr-set-side', onclick: () => onSideSettings(),
        title: '有些聊天夹着小剧场、番外、if 线：告诉阅读器怎么认出来，就能分开读（顶栏出现"正文 / 番外 / 全部"）' },
        h('i', { class: 'fa-solid fa-masks-theater', 'aria-hidden': 'true' }), ' 番外设置…');
    // 思维链三选一（F15②）：全部折叠 / 全部展开 / 整行隐藏（连"思考了 x 秒"和楼层工具条的 🧠 一起藏）
    const reasoningSeg = h('div', { class: 'stcr-seg', role: 'group', 'aria-label': '思维链' },
        h('button', { type: 'button', class: 'stcr-btn stcr-seg-btn', 'data-reasoning': 'fold', text: '折叠', title: '只显示"思考了 x 秒"一行，点开看' }),
        h('button', { type: 'button', class: 'stcr-btn stcr-seg-btn', 'data-reasoning': 'open', text: '展开', title: '全部展开' }),
        h('button', { type: 'button', class: 'stcr-btn stcr-seg-btn', 'data-reasoning': 'hide', text: '隐藏', title: '整行不显示，读得更沉浸' }));
    // HTML 楼层（T44b）：默认渲染还是看原文；外链默认允许（人类定），这里整体关掉
    const htmlSeg = h('div', { class: 'stcr-seg', role: 'group', 'aria-label': 'HTML 楼层' },
        h('button', { type: 'button', class: 'stcr-btn stcr-seg-btn', 'data-html-mode': 'render', text: '渲染', title: '模型写的网页 / 小游戏直接显示出来' }),
        h('button', { type: 'button', class: 'stcr-btn stcr-seg-btn', 'data-html-mode': 'source', text: '原文', title: '默认只看代码' }));
    const htmlNet = switchInput('允许外链');
    htmlNet.el.title = '让 HTML 能加载网上的字体、图片等。地址来自模型写的代码，阅读器自己不访问任何网站。关掉后所有 HTML 都断网';
    const dirSeg = h('div', { class: 'stcr-seg', role: 'group', 'aria-label': '排版' },
        h('button', { type: 'button', class: 'stcr-btn stcr-seg-btn', 'data-dir': 'b', text: '原样' }),
        h('button', { type: 'button', class: 'stcr-btn stcr-seg-btn', 'data-dir': 'a', text: '书页' }));
    const lastExport = h('span', { class: 'stcr-set-hint stcr-last-export' });
    const mirrorLine = h('span', { class: 'stcr-set-hint stcr-mirror-status', role: 'status' });
    const mirrorBtn = h('button', { type: 'button', class: 'stcr-btn stcr-text-btn stcr-mirror-now', onclick: () => onMirror(),
        title: '马上把批注、收藏、规则和设置写到你 ST 的 data/<用户>/user/files/（平时改完 3 秒会自动写）' },
        h('i', { class: 'fa-solid fa-cloud-arrow-up', 'aria-hidden': 'true' }), ' 立即备份');
    const restoreBtn = h('button', { type: 'button', class: 'stcr-btn stcr-text-btn stcr-mirror-restore', onclick: () => onRestore(),
        title: '把 ST 服务器上那份合并回来：缺的补上，同一条以较新的为准，不删你现有的' },
        h('i', { class: 'fa-solid fa-clock-rotate-left', 'aria-hidden': 'true' }), ' 从服务器恢复');
    // T90：最近一次打开聊天的分段耗时；复制出来只有数字，发给作者排查"打开慢"
    const diagLine = h('span', { class: 'stcr-set-hint stcr-diag-line' });
    const diagBtn = h('button', { type: 'button', class: 'stcr-btn stcr-text-btn stcr-diag-copy', onclick: () => onDiagnostics(),
        title: '把最近一次打开聊天各步花了多久复制下来（只有数字，没有聊天内容、名字和文件名）' },
        h('i', { class: 'fa-solid fa-stethoscope', 'aria-hidden': 'true' }), ' 复制诊断信息');
    // T92 / D44：ST 顶栏的书本图标（存 ST 设置；ST "扩展"面板里也有同一个开关）
    const topbarIcon = switchInput('在 ST 顶栏显示阅读器图标');
    topbarIcon.el.title = '关掉后顶栏不再有书本图标；仍可从魔杖菜单「阅读器」或输入 /reader 打开';
    topbarIcon.input.addEventListener('change', () => setTopbarIcon(topbarIcon.input.checked));
    // T99：T80 之前的键位。开着时 [ ] 换鼠标所在楼的候选，, . 上一楼 / 下一楼
    const legacyKeys = switchInput('[ ] 换候选（旧习惯）');
    legacyKeys.el.title = '开着：[ ] 换鼠标所在那一楼的候选，, . 上一楼 / 下一楼（早期版本的键位）。关着：[ ] 上一楼 / 下一楼，, . 换候选';
    legacyKeys.input.addEventListener('change', () => setPrefs({ legacyBrackets: legacyKeys.input.checked }));
    // T99：T95 确认框里勾过"不再提示"的人，在这里重新打开（同一个偏好键 openInStConfirm）
    const openConfirm = switchInput('在酒馆里打开前先确认');
    openConfirm.el.title = '按 O 或顶栏 ↗ 时，先弹一个确认框说明酒馆会切到这个聊天。确认框里勾过"不再提示"的，在这里重新打开';
    openConfirm.input.addEventListener('change', () => setPrefs({ openInStConfirm: openConfirm.input.checked }));
    const more = h('div', { class: 'stcr-set-more', hidden: true },
        versionRow?.el ?? null,
        h('div', { class: 'stcr-set-item stcr-set-topbar' }, h('span', { class: 'stcr-set-label', text: '显示' }),
            h('div', { class: 'stcr-set-ctl' }, topbarIcon.el, h('span', { class: 'stcr-set-hint', text: '隐藏后可从魔杖菜单「阅读器」或 /reader 打开' }), legacyKeys.el)),
        h('div', { class: 'stcr-set-item stcr-set-confirm' }, h('span', { class: 'stcr-set-label', text: '回酒馆' }),
            h('div', { class: 'stcr-set-ctl' }, openConfirm.el)),
        h('div', { class: 'stcr-set-item' }, h('span', { class: 'stcr-set-label', text: 'HTML' }),
            h('div', { class: 'stcr-set-ctl' }, htmlSeg, htmlNet.el)),
        h('div', { class: 'stcr-set-item' }, h('span', { class: 'stcr-set-label', text: '排版' }),
            h('div', { class: 'stcr-set-ctl' }, dirSeg, h('span', { class: 'stcr-set-hint', text: '原样 = 和 ST 一样；书页 = 压平聊天框、像读小说' }))),
        h('div', { class: 'stcr-set-item stcr-set-backup' }, h('span', { class: 'stcr-set-label', text: '备份' }),
            h('div', { class: 'stcr-set-ctl stcr-backup-ctl' },
                h('div', { class: 'stcr-backup-line' }, mirrorLine),
                h('div', { class: 'stcr-backup-line' },
                    mirrorBtn, restoreBtn,
                    h('span', { class: 'stcr-backup-sep', 'aria-hidden': 'true' }),
                    h('button', { type: 'button', class: 'stcr-btn stcr-text-btn', onclick: () => onExport(), title: '另存一份 JSON 文件到浏览器的下载文件夹' },
                        h('i', { class: 'fa-solid fa-file-export', 'aria-hidden': 'true' }), ' 导出 JSON'),
                    h('button', { type: 'button', class: 'stcr-btn stcr-text-btn', onclick: () => onImport(), title: '从导出过的 JSON 文件合并回来' },
                        h('i', { class: 'fa-solid fa-file-import', 'aria-hidden': 'true' }), ' 导入 JSON'),
                    lastExport))),
        h('div', { class: 'stcr-set-item stcr-set-diag' }, h('span', { class: 'stcr-set-label', text: '诊断' }),
            h('div', { class: 'stcr-set-ctl' }, diagLine, diagBtn)));
    const moreBtn = iconButton('fa-ellipsis', '更多设置', { class: 'stcr-set-more-btn', 'aria-expanded': 'false' });
    const layoutBtn = iconButton('fa-table-cells-large', '换成面板样式', { class: 'stcr-set-layout-btn' });
    const row = (label, ...controls) => h('div', { class: 'stcr-set-item' }, h('span', { class: 'stcr-set-label', text: label }), h('div', { class: 'stcr-set-ctl' }, ...controls));
    const redactRow = row('脱敏', redact.el, autoNames.el, rulesBtn);
    redactRow.classList.add('stcr-set-redact');
    const panel = h('div', { class: 'stcr-settings', role: 'dialog', 'aria-label': '阅读设置', hidden: true },
        h('div', { class: 'stcr-settings-grid' },
            row('主题', themeSeg),
            row('翻页', modeSeg),
            font,
            row('行距', lineRange, lineValue),
            row('宽度', widthSeg, widthCustom),
            row('思维链', reasoningSeg),
            row('番外', sideBtn),
            row('显示', hideUser.el, hideStHidden.el, htmlBar.el, sideSeg, followOpen.el),
            redactRow),
        more,
        h('div', { class: 'stcr-set-foot' }, layoutBtn, moreBtn,
            h('button', { type: 'button', class: 'stcr-btn stcr-text-btn stcr-set-done', text: '完成' })));

    modeSeg.addEventListener('click', event => {
        const mode = event.target.closest('[data-mode]')?.dataset.mode;
        if (mode) setPrefs({ mode });
    });
    dirSeg.addEventListener('click', event => {
        const direction = event.target.closest('[data-dir]')?.dataset.dir;
        if (direction) setPrefs({ direction });
    });
    font.addEventListener('click', event => {
        const step = event.target.closest('[data-font]')?.dataset.font;
        if (step) setPrefs({ fontDelta: getPrefs().fontDelta + Number(step) });
    });
    fontValue.addEventListener('click', () => setPrefs({ fontDelta: 0 }));
    lineRange.addEventListener('input', () => setPrefs({ lineHeight: Number(lineRange.value) }));
    lineValue.addEventListener('click', event => { event.preventDefault(); setPrefs({ lineHeight: null }); });
    widthRange.addEventListener('input', () => setPrefs({ width: Number(widthRange.value), widthMode: 'custom' }));
    widthSeg.addEventListener('click', event => {
        const mode = event.target.closest('[data-width-mode]')?.dataset.widthMode;
        if (!mode) return;
        // 第一次点"自定义"：从现在看到的宽度起步，不跳
        if (mode === 'custom' && getPrefs().width === null) setPrefs({ widthMode: mode, width: Number(widthRange.value) });
        else setPrefs({ widthMode: mode });
    });
    themeSeg.addEventListener('click', event => {
        const theme = event.target.closest('[data-theme-pick]')?.dataset.themePick;
        if (theme) setPrefs({ theme });
    });
    hideUser.input.addEventListener('change', () => setPrefs({ hideUser: hideUser.input.checked }));
    hideStHidden.input.addEventListener('change', () => setPrefs({ hideStHidden: hideStHidden.input.checked }));
    htmlSeg.addEventListener('click', event => {
        const mode = event.target.closest('[data-html-mode]')?.dataset.htmlMode;
        if (mode) setPrefs({ htmlMode: mode });
    });
    htmlNet.input.addEventListener('change', () => setPrefs({ htmlNetwork: htmlNet.input.checked }));
    redact.input.addEventListener('change', () => setPrefs({ redact: redact.input.checked }));
    htmlBar.input.addEventListener('change', () => setPrefs({ htmlBarHidden: htmlBar.input.checked }));
    followOpen.input.addEventListener('change', () => setPrefs({ followOpen: followOpen.input.checked }));
    sideSeg.addEventListener('click', event => {
        const side = event.target.closest('[data-side]')?.dataset.side;
        if (side) setPrefs({ followSide: side });
    });
    autoNames.input.addEventListener('change', () => setPrefs({ autoNames: autoNames.input.checked }));
    reasoningSeg.addEventListener('click', event => {
        const mode = event.target.closest('[data-reasoning]')?.dataset.reasoning;
        if (mode === 'hide') setPrefs({ hideReasoning: true });
        else if (mode) setPrefs({ hideReasoning: false, expandAllReasoning: mode === 'open' });
    });
    moreBtn.addEventListener('click', () => {
        more.hidden = !more.hidden;
        moreBtn.setAttribute('aria-expanded', String(!more.hidden));
    });
    layoutBtn.addEventListener('click', () => { setPrefs({ aaLayout: getPrefs().aaLayout === 'bar' ? 'panel' : 'bar' }); sync(); });
    fab.addEventListener('click', () => (panel.hidden ? open() : close()));
    panel.querySelector('.stcr-set-done').addEventListener('click', () => close());

    function sync() {
        const prefs = getPrefs();
        const shown = effectivePrefs(prefs);
        const bar = prefs.aaLayout === 'bar';
        panel.classList.toggle('stcr-settings--bar', bar);
        const layoutTitle = bar ? '换成面板样式（两列）' : '换成长条样式（底部一行）';
        layoutBtn.title = layoutTitle;
        layoutBtn.setAttribute('aria-label', layoutTitle);
        layoutBtn.firstElementChild.className = `fa-solid ${bar ? 'fa-table-cells-large' : 'fa-grip-lines'}`;
        for (const button of modeSeg.children) button.classList.toggle('stcr-on', button.dataset.mode === shown.mode);
        for (const button of dirSeg.children) button.classList.toggle('stcr-on', button.dataset.dir === prefs.direction);
        fontValue.textContent = String(Math.round(themeFontSize() + prefs.fontDelta));
        lineRange.value = String(prefs.lineHeight ?? (prefs.theme === 'host' ? 1.6 : 1.8));
        lineValue.textContent = prefs.lineHeight === null ? '主题' : prefs.lineHeight.toFixed(1);
        for (const button of themeSeg.children) button.classList.toggle('stcr-on', button.dataset.themePick === prefs.theme);
        for (const button of widthSeg.children) button.classList.toggle('stcr-on', button.dataset.widthMode === shown.widthMode);
        widthCustom.hidden = shown.widthMode !== 'custom';
        if (shown.widthMode === 'custom') { widthRange.value = String(shown.width); widthValue.textContent = String(shown.width); }
        else widthRange.value = String(document.querySelector('#stcr_root .stcr-scroll > #stcr_chat')?.getBoundingClientRect().width ?? 800);
        hideUser.input.checked = prefs.hideUser;
        hideStHidden.input.checked = prefs.hideStHidden;
        for (const button of htmlSeg.children) button.classList.toggle('stcr-on', button.dataset.htmlMode === prefs.htmlMode);
        htmlNet.input.checked = prefs.htmlNetwork;
        redact.input.checked = prefs.redact;
        htmlBar.input.checked = prefs.htmlBarHidden;
        followOpen.input.checked = prefs.followOpen;
        for (const button of sideSeg.querySelectorAll('[data-side]')) button.classList.toggle('stcr-on', button.dataset.side === prefs.followSide);
        autoNames.input.checked = prefs.autoNames;
        legacyKeys.input.checked = prefs.legacyBrackets;
        openConfirm.input.checked = prefs.openInStConfirm;
        const reasoning = prefs.hideReasoning ? 'hide' : prefs.expandAllReasoning ? 'open' : 'fold';
        for (const button of reasoningSeg.children) button.classList.toggle('stcr-on', button.dataset.reasoning === reasoning);
        versionRow?.sync();
    }
    /** 手动导出状态：{text:'上次导出：3 天前', remind:boolean}；remind 由调用方结合自动备份算好 */
    function setBackupStatus({ text, remind }) {
        lastExport.textContent = text;
        lastExport.classList.toggle('stcr-warn', remind);
        fab.classList.toggle('stcr-fab--remind', remind);
        fab.title = remind ? '阅读设置（自动备份没成功，也有一阵子没导出了）' : '阅读设置';
    }
    /** 自动备份那一行：{text, warn}（logic.mirrorStatusText）；busy 时两个按钮先禁用 */
    function setMirrorStatus({ text, warn }, busy = false) {
        mirrorLine.textContent = text;
        mirrorLine.classList.toggle('stcr-warn', warn);
        mirrorBtn.disabled = restoreBtn.disabled = busy;
    }
    function openMore() {
        open();
        more.hidden = false;
        moreBtn.setAttribute('aria-expanded', 'true');
    }
    function open() {
        sync();
        topbarIcon.input.checked = topbarIconOn(); // ST 扩展面板那边可能改过
        panel.hidden = false;
        fab.setAttribute('aria-expanded', 'true');
    }
    function close() {
        panel.hidden = true;
        more.hidden = true;
        moreBtn.setAttribute('aria-expanded', 'false');
        fab.setAttribute('aria-expanded', 'false');
    }
    /** 诊断那一行的短文字（diagnostics.diagnosticsLine） */
    function setDiagnostics(text) { diagLine.textContent = text; }
    /** I071：复制不了时把诊断全文摆在按钮下面（只读、可长按选中，也方便截图）。 */
    function showDiagnosticsText(text) {
        // 摆在"诊断"那一项后面单独占一整行（桌面横条里每项是定高一行，放在项里面会压到别的项上）
        const item = diagBtn.closest('.stcr-set-diag');
        let box = item.parentElement.querySelector(':scope > .stcr-diag-text');
        if (!box) {
            box = h('textarea', { class: 'stcr-diag-text', readonly: true, rows: 12, 'aria-label': '诊断信息全文' });
            item.after(box);
        }
        box.value = text;
        box.focus({ preventScroll: true });
        box.select();
        box.scrollIntoView({ block: 'nearest' });
    }
    return { fab, panel, sync, open, openMore, close, setBackupStatus, setMirrorStatus, setDiagnostics, showDiagnosticsText, isOpen: () => !panel.hidden };
}

function switchInput(label) {
    const input = h('input', { type: 'checkbox', role: 'switch', class: 'stcr-switch-input' });
    const el = h('label', { class: 'stcr-switch stcr-set-switch' }, input, h('span', { class: 'stcr-switch-track', 'aria-hidden': 'true' }), h('span', { class: 'stcr-set-switch-label', text: label }));
    return { el, input };
}
