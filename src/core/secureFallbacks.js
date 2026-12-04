// ST Reader — AGPL-3.0
// I070：crypto.randomUUID 和 crypto.subtle 只在"安全页面"里有（https、localhost、127.0.0.1）。
// 很多人用 http://局域网 IP 或 http://服务器 IP 打开 ST，那里两样都没有：HTML 小剧场一建沙箱就抛错，
// 划线算原文哈希也抛错。这里给两样不挑页面的替代；有原生的就用原生的，结果格式完全一样。

/** 与 crypto.randomUUID() 同格式（v4）的随机 id。crypto.getRandomValues 在 http 页面里也有。 */
export function randomId() {
    if (typeof globalThis.crypto?.randomUUID === 'function') return globalThis.crypto.randomUUID();
    const bytes = globalThis.crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

const K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

/** 纯 JS 的 SHA-256（FIPS 180-4），只在没有 crypto.subtle 时用。返回 32 字节。 */
export function sha256Bytes(input) {
    const length = input.length, total = ((length + 9 + 63) >> 6) << 6;
    const data = new Uint8Array(total);
    data.set(input); data[length] = 0x80;
    const view = new DataView(data.buffer);
    view.setUint32(total - 8, Math.floor(length / 0x20000000)); // 比特长度的高 32 位
    view.setUint32(total - 4, (length << 3) >>> 0);
    const h = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]);
    const w = new Uint32Array(64);
    const rotr = (x, n) => (x >>> n) | (x << (32 - n));
    for (let offset = 0; offset < total; offset += 64) {
        for (let i = 0; i < 16; i++) w[i] = view.getUint32(offset + i * 4);
        for (let i = 16; i < 64; i++) {
            const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
            const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
            w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
        }
        let [a, b, c, d, e, f, g, k] = h;
        for (let i = 0; i < 64; i++) {
            const t1 = (k + (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) >>> 0;
            const t2 = ((rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) >>> 0;
            k = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0;
        }
        h[0] += a; h[1] += b; h[2] += c; h[3] += d; h[4] += e; h[5] += f; h[6] += g; h[7] += k;
    }
    const out = new Uint8Array(32), outView = new DataView(out.buffer);
    for (let i = 0; i < 8; i++) outView.setUint32(i * 4, h[i]);
    return out;
}

/** SHA-256 摘要：有 crypto.subtle 用它，没有（http 页面）用上面的纯 JS 版，结果逐字节相同。 */
export async function sha256(input) {
    const subtle = globalThis.crypto?.subtle;
    if (subtle) return new Uint8Array(await subtle.digest('SHA-256', input));
    return sha256Bytes(input);
}

/** I071：AbortSignal.timeout 要 iOS 16 / Safari 16 起才有。旧 iPhone 上直接调用会抛错，备份和检查更新就全挂了。 */
export function timeoutSignal(ms) {
    if (typeof AbortSignal.timeout === 'function') return AbortSignal.timeout(ms);
    const controller = new AbortController();
    const timer = setTimeout(() => {
        let reason;
        try { reason = new DOMException('signal timed out', 'TimeoutError'); } catch { reason = Object.assign(new Error('signal timed out'), { name: 'TimeoutError' }); }
        controller.abort(reason);
    }, ms);
    timer?.unref?.(); // Node（自测）里别让这个计时器拖住进程退出；浏览器没有 unref
    return controller.signal;
}

/** I071：把浏览器给的原始错误压成一句（类型 + 说明），只给诊断看；不含正文。 */
export function errorDetail(error) {
    if (error == null) return '';
    const kind = error.name && error.name !== 'Error' ? `${error.name}: ` : '';
    return `${kind}${String(error.message ?? error)}`.replace(/\s+/g, ' ').trim().slice(0, 160);
}
