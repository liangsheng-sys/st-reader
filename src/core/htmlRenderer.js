// ST Reader — AGPL-3.0
// D15/D16：交互文档永远不与宿主同源；不导入 ST 上下文或存储。
import { removeNetworkResources } from './htmlResources.js';
import { installSnapshotChannel } from './htmlSnapshot.js';
import { randomId } from './secureFallbacks.js';
const MAX_HEIGHT = 16384;
export function htmlWidth(width = 390) {
    if (!Number.isInteger(width) || width < 1 || width > 8192) throw new RangeError('HTML 宽度须为 1–8192 的整数');
    return width;
}
const requireHtml = html => { if (typeof html !== 'string') throw new TypeError('HTML 必须为字符串'); return html; };

// D35 ①：只有这些标签能在顶层起始一段裸 HTML；其余（details/summary/p/h1–h6/span…、自定义标签）在顶层既不起始也不延伸，交给正文格式化器。
const START_TAGS = new Set('html body style div section article main header footer aside nav table figure dl'.split(' '));
// D35 ②：正文里的容器。顶层打开着它们时，里面的 div 等也算正文（不能把一个 details 切成两半）。
// 不含常省略闭合的 p/li：漏写 </p> 不能让后面的网页再也认不出来。
const PROSE_CONTAINERS = new Set('details blockquote ul ol'.split(' '));
const VOID_TAGS = new Set('area base br col embed hr img input link meta param source track wbr'.split(' '));

// 只用于找原文边界，不修复或执行 HTML。保留原始偏移，属性内的 >、CSS/脚本里的伪标签不参与配对。
function detectRawHtml(rawText) {
    const tokens = [], pattern = /<!--[\s\S]*?(?:-->|$)|`+[^`]*`+|<\/?([a-z][\w:-]*)\b(?:[^"'<>]|"[^"]*"|'[^']*')*>/gi;
    let cursor = 0, tagLength = 0, structuralLength = 0, hasDocumentTag = false;
    for (let match; (match = pattern.exec(rawText));) {
        structuralLength += rawText.slice(cursor, match.index).replace(/\s/g, '').length;
        cursor = pattern.lastIndex;
        if (!match[1]) continue; // 注释与行内代码不参与识别密度，但仍留在原文。
        const name = match[1].toLowerCase(), closing = match[0].startsWith('</');
        const token = { name, closing, start: match.index, end: cursor, void: VOID_TAGS.has(name) || /\/\s*>$/.test(match[0]) };
        tokens.push(token); tagLength += match[0].length; structuralLength += match[0].replace(/\s/g, '').length;
        if (!closing && ['html', 'body', 'style'].includes(name)) hasDocumentTag = true;
        if (!closing && ['script', 'style', 'textarea', 'title', 'xmp'].includes(name)) {
            const closePattern = new RegExp(`</${name}\\s*>`, 'gi'); closePattern.lastIndex = cursor;
            const close = closePattern.exec(rawText);
            if (!close) { cursor = rawText.length; break; }
            tokens.push({ name, closing: true, start: close.index, end: closePattern.lastIndex });
            tagLength += close[0].length; structuralLength += close[0].replace(/\s/g, '').length;
            if (!['script', 'style'].includes(name)) structuralLength += rawText.slice(cursor, close.index).replace(/\s/g, '').length;
            cursor = pattern.lastIndex = closePattern.lastIndex;
        }
    }
    structuralLength += rawText.slice(cursor).replace(/\s/g, '').length;
    // 沿用 D15 的识别门槛；D26 只收窄区间，不把散文偶然提到的标签或普通内联 HTML 变成网页。
    if (!hasDocumentTag || tokens.length < 2 || tagLength / Math.max(1, structuralLength) < .12) return [];
    const blocks = [], stack = [], prose = [];
    let start = null, end = null, closedDocument = false;
    const finish = () => {
        if (start !== null && end !== null) blocks.push({ start, end, html: rawText.slice(start, end), kind: 'raw' });
        start = end = null; closedDocument = false; stack.length = 0;
    };
    for (const token of tokens) {
        const starts = !token.closing && START_TAGS.has(token.name);
        // D35 ③④：栈归零即一段结束；到下一个起始标签之间只有空白/注释才并入（例如 style + div），散文或非起始标签就此截断。
        if (start !== null && !stack.length && end !== null && (!starts || rawText.slice(end, token.start).replace(/<!--[\s\S]*?-->/g, '').trim()
            || (closedDocument && ['html', 'body'].includes(token.name)))) finish();
        if (start === null) {
            if (PROSE_CONTAINERS.has(token.name) && !token.void) {
                if (!token.closing) prose.push(token.name);
                else if (prose.includes(token.name)) prose.length = prose.lastIndexOf(token.name);
                continue;
            }
            if (!starts || prose.length) continue;
            start = token.start;
        }
        if (token.closing) {
            const index = stack.lastIndexOf(token.name);
            if (index < 0) continue;
            stack.length = index;
            if (!stack.length) { end = token.end; closedDocument ||= ['html', 'body'].includes(token.name); }
        } else if (!token.void) stack.push(token.name);
    }
    finish();
    return blocks;
}

/** 返回 UTF-16 原文区间；围栏区间含围栏行，html 只含内部代码；裸 HTML 不含前后或段间散文。 */
export function detectHtmlBlocks(rawText) {
    requireHtml(rawText);
    const blocks = []; let open = null, sawFence = false;
    const hasBody = html => /<body(?:\s[^<>]*|\s*)>/i.test(html.replace(/<!--[\s\S]*?-->/g, ''));
    for (const line of rawText.matchAll(/[^\n]*(?:\n|$)/g)) {
        if (!line[0]) continue;
        const text = line[0].replace(/\r?\n$/, ''), fence = text.match(/^ {0,3}(`{3,}|~{3,})(.*)$/);
        if (!open && fence) { open = { start: line.index, content: line.index + line[0].length, char: fence[1][0], length: fence[1].length }; sawFence = true; }
        else if (open && fence && fence[1][0] === open.char && fence[1].length >= open.length && !fence[2].trim()) {
            const html = rawText.slice(open.content, line.index);
            if (hasBody(html)) blocks.push({ start: open.start, end: line.index + line[0].length, html, kind: 'fenced' });
            open = null;
        }
    }
    if (open) { const html = rawText.slice(open.content); if (hasBody(html)) blocks.push({ start: open.start, end: rawText.length, html, kind: 'fenced' }); }
    if (sawFence) return blocks;
    return detectRawHtml(rawText);
}

function policy(allowNetwork, shell = false) {
    if (typeof allowNetwork !== 'boolean') throw new TypeError('allowNetwork 必须为布尔值');
    const network = allowNetwork ? ' https:' : '';
    return `default-src 'none'; style-src 'unsafe-inline'${network}; script-src 'unsafe-inline'${network}; img-src data: blob:${network}; font-src data:${network}; connect-src ${allowNetwork ? 'https:' : "'none'"}; media-src data: blob:${network}; frame-src ${shell ? 'about:' : "'none'"}; object-src 'none'; base-uri 'none'; form-action 'none';`;
}
const jsonScript = value => JSON.stringify(value).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
const meta = csp => `<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${csp}"><meta name="referrer" content="no-referrer">`;

// 此函数会序列化进不透明源文档；只能使用函数内部的变量。
function reportHeight(token) {
    let scheduled = false, previous = 0;
    const report = () => {
        scheduled = false;
        const body = document.body, html = document.documentElement; if (!body) return;
        const style = getComputedStyle(body), rect = body.getBoundingClientRect();
        // 根盒包含实际折叠外边距；scrollHeight 至少等于视口高，不能据其是否溢出切换量高算法。
        // 转回文档坐标，保留 body 内溢出；不把上次 iframe 高度当下限，内容收起时仍可缩短。
        const bodyBottom = rect.top + scrollY + Math.max(rect.height, style.overflowY === 'visible' ? body.scrollHeight + (parseFloat(style.borderTopWidth) || 0) + (parseFloat(style.borderBottomWidth) || 0) : 0) + (parseFloat(style.marginBottom) || 0);
        const rootBottom = html.getBoundingClientRect().bottom + scrollY + (parseFloat(getComputedStyle(html).marginBottom) || 0);
        let bottom = Math.max(rootBottom, bodyBottom);
        // 脱离文档流的元素可能不撑开根盒。仅有额外滚动范围时检查其实际边界，
        // 跳过固定定位与内部裁切/滚动区的后代；不把 iframe 视口底线当成内容高度。
        if (html.scrollHeight > Math.ceil(bottom) && style.overflowY === 'visible') {
            const nodes = [...body.children];
            while (nodes.length) {
                const node = nodes.pop(), css = getComputedStyle(node);
                if (css.display === 'none' || css.position === 'fixed') continue;
                bottom = Math.max(bottom, node.getBoundingClientRect().bottom + scrollY + (parseFloat(css.marginBottom) || 0));
                if (css.overflowY === 'visible') for (const child of node.children) nodes.push(child);
            }
        }
        const height = Math.min(16384, Math.max(1, Math.ceil(bottom)));
        if (height !== previous) { previous = height; parent.postMessage({ type: 'stcr:html-height', token, height }, '*'); }
    };
    // 跨源且暂在视口外的 iframe 会暂停 rAF；首报不能依赖它，否则预加载会永久等不到高度。
    const schedule = () => { if (!scheduled) { scheduled = true; queueMicrotask(report); } };
    let started = false;
    const start = () => {
        if (started || !document.body) return; started = true;
        const observer = new ResizeObserver(schedule); observer.observe(document.documentElement); observer.observe(document.body);
        new MutationObserver(schedule).observe(document.body, { subtree: true, childList: true, attributes: true, characterData: true });
        document.fonts.ready.then(schedule); schedule();
    };
    // I069：解析完（readyState 变 interactive）就开始量，不等 DOMContentLoaded。head 里连不上的外链模块 / defer 脚本
    // 会把 DOMContentLoaded 拖住几十秒，内容其实早已画出来；以前要等它，超过 15 秒沙箱就被当成失败拆掉。
    // 不在 body 刚出现时就量：那时可能只解析了一半，先报一个偏小的高度，阅读器里上面的楼会跳一下。
    document.addEventListener('readystatechange', () => { if (document.readyState !== 'loading') start(); });
    addEventListener('DOMContentLoaded', start, { once: true });
    // 正文中间有同步外链脚本卡住、解析停在半路：body 出现 3 秒后先把已经出来的部分显示出来
    const watch = new MutationObserver(() => { if (document.body) { watch.disconnect(); setTimeout(start, 3000); } });
    watch.observe(document, { childList: true, subtree: true });
    addEventListener('resize', schedule); addEventListener('load', schedule);
}
// 此函数会序列化进不透明源文档。沙箱没有同源权限，读 localStorage / sessionStorage 会直接抛错，
// 小手机这类模板一读就整段脚本中断（I069）。读不到时换成只在这一页内存里的替身：不落盘、关掉就没。
function provideStorage() {
    for (const name of ['localStorage', 'sessionStorage']) {
        try { void window[name]; continue; } catch { /* 沙箱拒绝：换替身 */ }
        const data = new Map();
        const api = {
            get length() { return data.size; },
            key(index) { return [...data.keys()][index] ?? null; },
            getItem(key) { key = String(key); return data.has(key) ? data.get(key) : null; },
            setItem(key, value) { data.set(String(key), String(value)); },
            removeItem(key) { data.delete(String(key)); },
            clear() { data.clear(); },
        };
        // 也支持 localStorage.foo = 'x' / Object.keys(localStorage) 这类写法
        const store = new Proxy(api, {
            get: (target, key) => typeof key === 'symbol' || key in target ? Reflect.get(target, key) : data.get(key),
            set: (target, key, value) => { if (typeof key !== 'symbol' && !(key in target)) data.set(key, String(value)); return true; },
            has: (target, key) => key in target || data.has(key),
            deleteProperty: (target, key) => { data.delete(key); return true; },
            ownKeys: () => [...data.keys()],
            getOwnPropertyDescriptor: (target, key) => data.has(key) ? { value: data.get(key), writable: true, enumerable: true, configurable: true } : undefined,
        });
        try { Object.defineProperty(window, name, { configurable: true, enumerable: true, get: () => store }); } catch { /* 改不了就保持原样 */ }
    }
}
// 此函数会序列化进不透明源文档。I071：一启动就报"我已运行"，并把被 CSP 拦下的东西（只报指令名和 inline / 协议名，
// 不报地址全文）报出去，宿主据此分辨卡在哪一步。
function announceStage(token, where) {
    const post = data => { try { parent.postMessage({ type: 'stcr:html-stage', token, where, ...data }, '*'); } catch { /* 报不出去就算了 */ } };
    post({ stage: where });
    addEventListener('securitypolicyviolation', event => {
        const blocked = String(event.blockedURI || '');
        post({ stage: 'csp', directive: String(event.effectiveDirective || event.violatedDirective || '').slice(0, 40),
            blocked: /^(inline|eval|wasm-eval|trusted-types-sink)$/.test(blocked) ? blocked : ((/^[a-z][\w+.-]*:/i.exec(blocked) || [''])[0]) });
    });
}
function shellBootstrap(source, token, neutralize, stallInner) {
    const child = document.createElement('iframe');
    child.setAttribute('sandbox', 'allow-scripts'); child.setAttribute('title', 'HTML 内容'); child.referrerPolicy = 'no-referrer';
    child.setAttribute('allowtransparency', 'true');
    child.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;border:0;background:transparent;';
    const requests = new Map();
    addEventListener('message', event => {
        const data = event.data;
        if (data?.token !== token) return;
        if (event.source === parent && data.type === 'stcr:html-snapshot-cancel' && requests.has(data.requestId)) {
            clearTimeout(requests.get(data.requestId)); requests.delete(data.requestId); return;
        }
        if (event.source === parent && data.type === 'stcr:html-snapshot-request' && typeof data.requestId === 'string' && data.requestId.length <= 80 && requests.size < 8 && !requests.has(data.requestId)) {
            requests.set(data.requestId, setTimeout(() => requests.delete(data.requestId), 30000));
            child.contentWindow.postMessage(data, '*'); return;
        }
        if (event.source === child.contentWindow && data.type === 'stcr:html-snapshot-result' && requests.has(data.requestId)) {
            clearTimeout(requests.get(data.requestId)); requests.delete(data.requestId);
            if (typeof data.html === 'string' && data.html.length <= 8_000_000) parent.postMessage({ type: data.type, token, requestId: data.requestId, html: data.html }, '*');
            else parent.postMessage({ type: data.type, token, requestId: data.requestId, error: typeof data.error === 'string' ? data.error.slice(0, 240) : '快照响应无效或过大' }, '*');
            return;
        }
        if (event.source === child.contentWindow && data.type === 'stcr:html-stage') {
            parent.postMessage({ type: data.type, token, where: 'content', stage: String(data.stage).slice(0, 20),
                directive: typeof data.directive === 'string' ? data.directive.slice(0, 40) : undefined, blocked: typeof data.blocked === 'string' ? data.blocked.slice(0, 40) : undefined }, '*');
            return;
        }
        if (event.source === child.contentWindow && data?.type === 'stcr:html-height' && data.token === token
            && Number.isFinite(data.height) && data.height > 0 && data.height <= 16384) parent.postMessage(data, '*');
    });
    if (neutralize) {
        const doc = new DOMParser().parseFromString(source, 'text/html'); neutralize(doc);
        source = '<!doctype html>' + doc.documentElement.outerHTML;
    }
    if (stallInner) return; // 只给自测用：模拟内层装不上（I071 回退路径）
    child.srcdoc = source; document.body.append(child);
}
function contentDocument(html, { allowNetwork = false, width = 390 } = {}, token) {
    return `<!doctype html>${meta(policy(allowNetwork))}<meta name="viewport" content="width=${width},initial-scale=1"><style>@layer{:where(html,body){background:transparent}}</style><script>(${announceStage})(${jsonScript(token)},"content");(${reportHeight})(${jsonScript(token)});(${installSnapshotChannel})(${jsonScript(token)});(${provideStorage})()</script>${html}`;
}
/** I071：单层（不套外壳）的内容文档。外壳那层在某些浏览器里装不上内层时用。断网时在宿主这边先去掉外链（DOMParser 文档是惰性的，不加载任何东西）。 */
function singleDocument(html, options, token) {
    const content = contentDocument(html, options, token);
    if (options.allowNetwork) return content;
    const doc = new DOMParser().parseFromString(content, 'text/html'); removeNetworkResources(doc);
    return '<!doctype html>' + doc.documentElement.outerHTML;
}
function assemble(html, { allowNetwork = false, width = 390, stallInner = false } = {}, token = randomId()) {
    requireHtml(html); htmlWidth(width);
    // 最先声明的匿名层、零特异性：内容自己的 body/html 背景（含 @layer）可覆盖默认透明底。
    const content = contentDocument(html, { allowNetwork, width }, token);
    // 可信外壳的 frame-src 只允许 srcdoc：也阻止内容脚本通过 location/链接导航绕过资源 CSP。
    return `<!doctype html><html><head>${meta(policy(allowNetwork, true))}<style>html,body{margin:0;width:100%;height:100%;overflow:hidden;background:transparent}</style></head><body><script>(${announceStage})(${jsonScript(token)},"shell");(${shellBootstrap})(${jsonScript(content)},${jsonScript(token)},${allowNetwork ? 'null' : `(${removeNetworkResources})`},${stallInner ? 'true' : 'false'})</script></body></html>`;
}

/** 同步生成 srcdoc；每次调用独立随机 token。可信外壳与内容两层均为 allow-scripts 沙箱。 */
export function buildSrcdoc(html, options = {}) { return assemble(html, options); }

/** 返回未挂载的 iframe；UI append 后 await ready。update 重建文档且重新生成 token。 */
export function createSandbox(html, options = {}) {
    const iframe = document.createElement('iframe'); iframe.dataset.stcrHtmlFrame = '1';
    iframe.setAttribute('sandbox', 'allow-scripts'); iframe.setAttribute('title', '阅读器 HTML 沙箱'); iframe.referrerPolicy = 'no-referrer';
    iframe.setAttribute('allowtransparency', 'true');
    iframe.style.cssText = 'display:block;border:0;max-width:none;flex-shrink:0;height:150px;background:transparent;';
    let token, timer, fallbackTimer, resolveReady, rejectReady, destroyed = false, currentOptions, currentHtml;
    // I071：卡在哪一步。stage：created（外壳没报到）→ shell → content → height；mode：nested 两层 / single 单层回退
    let state;
    const pending = new Map();
    const handle = { iframe, ready: null, update, destroy, snapshot, state: () => ({ ...state, csp: [...state.csp] }) };
    const STAGES = ['created', 'shell', 'content', 'height'];
    const advance = stage => { if (STAGES.indexOf(stage) > STAGES.indexOf(state.stage)) state.stage = stage; };
    /** 两层装不上：5 秒内内容页没报到，就换单层再试一次（同一个 token、同一个 ready）。 */
    function fallbackToSingle() {
        if (destroyed || state.mode !== 'nested' || STAGES.indexOf(state.stage) >= STAGES.indexOf('content')) return;
        state.mode = 'single'; state.fellBack = state.stage;
        iframe.srcdoc = singleDocument(currentHtml, { allowNetwork: currentOptions.allowNetwork, width: currentOptions.width }, token);
    }
    function cancelSnapshots(message) { for (const call of [...pending.values()]) call.finish(new Error(message)); }
    async function snapshot({ timeoutMs = 10000, signal } = {}) {
        if (!Number.isInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 30000) throw new RangeError('快照等待时间须为 1–30000 毫秒');
        const generation = token;
        if (destroyed) throw new Error('HTML 沙箱已销毁');
        if (signal?.aborted) throw signal.reason ?? new Error('快照已取消');
        if (pending.size >= 8) throw new Error('快照请求过多，请等待上一张完成');
        return new Promise((resolve, reject) => {
            const requestId = randomId(); let expiry;
            const abort = () => finish(signal.reason ?? new Error('快照已取消'));
            const finish = (error, html) => {
                if (!pending.has(requestId)) return;
                clearTimeout(expiry); signal?.removeEventListener('abort', abort); pending.delete(requestId);
                if (error && token === generation) iframe.contentWindow?.postMessage({ type: 'stcr:html-snapshot-cancel', token: generation, requestId }, '*');
                error ? reject(error) : resolve(html);
            };
            expiry = setTimeout(() => finish(new Error('当前画面快照超时，请重试')), timeoutMs);
            pending.set(requestId, { finish }); signal?.addEventListener('abort', abort, { once: true });
            handle.ready.then(() => {
                if (!pending.has(requestId)) return;
                if (destroyed || token !== generation) { finish(new Error('HTML 沙箱已重建或销毁')); return; }
                iframe.contentWindow.postMessage({ type: 'stcr:html-snapshot-request', token, requestId }, '*');
            }, error => finish(error));
        });
    }
    function receive(event) {
        const data = event.data;
        if (destroyed || event.source !== iframe.contentWindow || data?.token !== token) return;
        if (data.type === 'stcr:html-stage') {
            if (data.stage === 'csp') {
                state.csp = [...state.csp, `${data.where === 'shell' ? '外壳' : '内容'} ${String(data.directive || '?').slice(0, 40)}${data.blocked ? `(${String(data.blocked).slice(0, 40)})` : ''}`].slice(-3);
            } else if (['shell', 'content'].includes(data.stage)) advance(data.stage);
            return;
        }
        if (data.type === 'stcr:html-snapshot-result') {
            const call = pending.get(data.requestId); if (!call) return;
            if (typeof data.html === 'string' && data.html.length <= 8_000_000) call.finish(null, data.html);
            else call.finish(new Error(typeof data.error === 'string' ? data.error.slice(0, 240) : '快照响应无效或过大'));
            return;
        }
        if (data.type !== 'stcr:html-height' || !Number.isFinite(data.height) || data.height <= 0 || data.height > MAX_HEIGHT) return;
        advance('height');
        iframe.style.height = `${Math.ceil(data.height)}px`; clearTimeout(timer); clearTimeout(fallbackTimer); resolveReady(handle);
        currentOptions.onHeight?.(Math.ceil(data.height));
    }
    function update(nextHtml = currentHtml, nextOptions = {}) {
        if (destroyed) throw new Error('HTML 沙箱已销毁');
        const width = htmlWidth(nextOptions.width ?? currentOptions?.width), allowNetwork = nextOptions.allowNetwork ?? false;
        if (nextOptions.onHeight !== undefined && typeof nextOptions.onHeight !== 'function') throw new TypeError('onHeight 必须为函数');
        if (nextOptions.onSlow !== undefined && typeof nextOptions.onSlow !== 'function') throw new TypeError('onSlow 必须为函数');
        const nextToken = randomId(), source = assemble(nextHtml, { width, allowNetwork, stallInner: nextOptions.stallInner === true }, nextToken);
        clearTimeout(timer); clearTimeout(fallbackTimer); rejectReady?.(new Error('HTML 沙箱已重建')); cancelSnapshots('HTML 沙箱已重建');
        state = { stage: 'created', mode: 'nested', fellBack: null, csp: [] };
        currentHtml = nextHtml; currentOptions = { ...nextOptions, width, allowNetwork }; token = nextToken;
        iframe.style.width = `${width}px`; iframe.style.height = '150px';
        handle.ready = new Promise((resolve, reject) => { resolveReady = resolve; rejectReady = reject; });
        // 返回者可以稍后才 await；仍保留拒绝结果，但不产生未处理 Promise 提示。
        handle.ready.catch(() => {});
        // 15 秒还没量到高度：没挂载才算失败；挂着的说明网页自己在等外链资源（例如 head 里的同步脚本），
        // 不拆，接着等，只通知一声 onSlow（I069）。
        timer = setTimeout(() => {
            if (!iframe.isConnected) { rejectReady(new Error('HTML 沙箱加载超时，请检查是否已挂载')); destroy(); return; }
            try { currentOptions.onSlow?.(handle.state()); } catch (error) { console.warn('[st-reader] onSlow 回调出错', error); }
        }, 15000);
        fallbackTimer = setTimeout(fallbackToSingle, 5000);
        iframe.srcdoc = source; return handle.ready;
    }
    function destroy() {
        if (destroyed) return; destroyed = true; clearTimeout(timer); clearTimeout(fallbackTimer);
        cancelSnapshots('HTML 沙箱已销毁');
        window.removeEventListener('message', receive); iframe.remove(); rejectReady?.(new Error('HTML 沙箱已销毁'));
    }
    update(html, options); window.addEventListener('message', receive);
    return handle;
}

export { renderStatic, exportRenderedHtml } from './htmlStatic.js';
