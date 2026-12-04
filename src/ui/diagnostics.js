// ST Reader — AGPL-3.0
// T90（I061）：最近一次打开聊天的分段耗时。只在内存，只有数字：楼数、字节、毫秒、次数。
// 不记任何正文、名字、文件名（复制出去发给作者也不泄露聊天）。Aa → ⋯ → 诊断 显示并复制；首屏后 console.info 一行。

let last = null;

/** 记下一次打开。fields 只收数字 / 布尔 / 固定枚举（summary）；别的一概丢掉。 */
export function recordOpen(fields) {
    const clean = {};
    for (const [key, value] of Object.entries(fields)) {
        if (typeof value === 'number' && Number.isFinite(value)) clean[key] = Math.round(value);
        else if (typeof value === 'boolean') clean[key] = value;
        else if (key === 'summary' && ['listed', 'deferred', 'request'].includes(value)) clean[key] = value;
        else if (key === 'fileSize' && typeof value === 'string' && /^[\d.,]+\s*[a-zA-Z]{0,3}$/.test(value.trim())) clean[key] = value.trim();
    }
    last = { at: new Date(), ...clean };
    return last;
}
/** 补摘要等后来的数字（同样只收数字）。 */
export function patchOpen(fields) {
    if (!last) return;
    for (const [key, value] of Object.entries(fields)) {
        if (typeof value === 'number' && Number.isFinite(value)) last[key] = Math.round(value);
        else if (key === 'fileSize' && typeof value === 'string' && /^[\d.,]+\s*[a-zA-Z]{0,3}$/.test(value.trim())) last[key] = value.trim();
    }
}
export const lastOpen = () => last;

let htmlFailure = null;
/** I070：最近一次 HTML 块没渲染出来的原因。只记程序给的错误类型和说明（不含正文），截到 120 字。返回这句说明。 */
export function recordHtmlFailure(error) {
    const kind = error?.name && error.name !== 'Error' ? `${error.name}: ` : '';
    htmlFailure = { at: new Date(), why: `${kind}${String(error?.message ?? error ?? '未知')}`.replace(/\s+/g, ' ').trim().slice(0, 120) };
    return htmlFailure.why;
}
export const lastHtmlFailure = () => htmlFailure;

// I071：15 秒还没出来的那一块卡在哪一步（沙箱 handle.state()），以及本页有几块改用了单层小窗
const STAGE_TEXT = { created: '外壳没启动', shell: '外壳启动了、内容没启动', content: '内容启动了、还没量到高度', height: '已显示' };
let htmlStall = null, singleCount = 0;
export function recordHtmlStall(state = {}) {
    htmlStall = { at: new Date(), stage: STAGE_TEXT[state.stage] ?? '未知', single: state.mode === 'single',
        csp: Array.isArray(state.csp) ? state.csp.map(item => String(item).slice(0, 60)).slice(-3) : [] };
}
export function recordHtmlSingle() { singleCount++; }

const ms = value => (Number.isFinite(value) ? `${value} ms` : '—');
const pad = n => String(n).padStart(2, '0');
const SUMMARY = { listed: '跳过（抽屉刚列过）', deferred: '首屏后补查', request: '打开前查' };

/** 一行短的：Aa 里"诊断"那一行显示。 */
export function diagnosticsLine(open = last) {
    if (!open) return '还没打开过聊天';
    return `上次打开 ${open.totalMs !== undefined ? `${(open.totalMs / 1000).toFixed(open.totalMs < 10000 ? 2 : 1)} 秒` : '—'} · ${open.floors ?? '?'} 楼${open.cacheHit ? ' · 缓存' : ''}`;
}

/**
 * 宿主那一行（T99，I065）：分辨截图来自原版酒馆还是 TauriTavern。
 * tauri：`window.__TAURI__` 存在；ua 含 Tauri 也算。versionText：ST 页面上已经显示的版本文字（#version_display，
 * 形如"SillyTavern 1.14.0 'release' (abc123)"），只取版本号；不为此发请求，拿不到写"未知"。
 * @param {{tauri?:boolean, ua?:string, versionText?:string|null}} env
 */
export function hostLine({ tauri = false, ua = '', versionText = '' } = {}) {
    const isTauri = !!tauri || /tauri/i.test(String(ua ?? ''));
    const version = /(\d+\.\d+(?:\.\d+)?(?:-[\w.]+)?)/.exec(String(versionText ?? ''))?.[1] ?? null;
    if (isTauri) return `宿主：TauriTavern${version ? `（酒馆 ${version}）` : ''}`;
    return `宿主：SillyTavern ${version ?? '未知'}`;
}

/** 复制给作者的纯文本。env：{version, host, ua, width, height, dpr, backupBytes, mirrorMs, mirrorState}；host 为 hostLine() 的结果。 */
export function diagnosticsText(open = last, env = {}) {
    const lines = ['ST Reader 诊断信息（只有数字，不含聊天正文、名字和文件名）',
        `阅读器版本：${env.version ?? '未知'}`, env.host ?? hostLine(), `浏览器：${env.ua ?? '未知'}`,
        `窗口：${env.width ?? '?'}×${env.height ?? '?'}（缩放 ${env.dpr ?? 1}）`,
        // I070：http://IP 打开 ST 时浏览器会收走一些功能，排查"别人能用、我这不行"先看这一行
        `连接：${env.secure === true ? '安全（https 或本机地址）' : env.secure === false ? '不安全（http 地址，浏览器会限制部分功能）' : '未知'}`];
    const failure = env.htmlFailure === undefined ? htmlFailure : env.htmlFailure;
    lines.push(failure ? `HTML 渲染：最近一次失败（${pad(failure.at.getHours())}:${pad(failure.at.getMinutes())}:${pad(failure.at.getSeconds())}）${failure.why}` : 'HTML 渲染：本页没有失败过');
    const stall = env.htmlStall === undefined ? htmlStall : env.htmlStall;
    if (stall) lines.push(`HTML 卡住：${stall.stage}${stall.single ? '（已试过单层小窗）' : ''}${stall.csp.length ? ` · 被拦：${stall.csp.join('；')}` : ''}`);
    const singles = env.singleCount ?? singleCount;
    if (singles) lines.push(`HTML 单层小窗：${singles} 块`);
    if (!open) lines.push('最近一次打开：本页还没打开过聊天');
    else {
        const t = open.at;
        lines.push(`最近一次打开（${pad(t.getHours())}:${pad(t.getMinutes())}:${pad(t.getSeconds())}）`,
            `  从点击到能滚动：${ms(open.totalMs)}`,
            `  阅读器外壳：${ms(open.shellMs)}`,
            `  命中缓存：${open.cacheHit ? '是' : '否'}`);
        if (!open.cacheHit) {
            lines.push(`  读角色卡：${ms(open.cardsMs)}`,
                `  查聊天摘要（ST 扫这个角色的全部聊天）：${SUMMARY[open.summary] ?? '—'}${Number.isFinite(open.summaryMs) ? ` ${open.summaryMs} ms` : ''}`,
                `  等 ST 返回聊天文件：${ms(open.fileMs)}`,
                `  解析与建模型：${ms(open.parseMs)}`);
        }
        lines.push(`  读批注与收藏：${ms(open.marksMs)}`,
            `  建首批楼层（正则、格式化、样式清洗）：${ms(open.buildMs)}（${open.builtFloors ?? '?'} 楼）`,
            `  首屏排版到能滚动：${ms(open.layoutMs)}`,
            `  首屏时的沙箱：${open.sandboxes ?? 0} 个`,
            `  聊天：${open.floors ?? '?'} 楼${open.fileSize ? ` · ${open.fileSize}` : ''}`);
    }
    lines.push(`备份：${Number.isFinite(env.backupBytes) ? `JSON ${formatSize(env.backupBytes)}` : '还没备份过'}${Number.isFinite(env.mirrorMs) ? ` · 上次镜像 ${env.mirrorMs} ms` : ''}${env.mirrorState ? ` · ${env.mirrorState}` : ''}`);
    return lines.join('\n');
}

function formatSize(bytes) {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1048576).toFixed(2)} MB`;
}
