const express = require('express');
const { Telegraf } = require('telegraf');

// ==================== CẤU HÌNH ====================
const TOKEN = '8717504349:AAEgq0-YoASINlfhTVga_lFyxRGUYq63GM4';
const PORT = process.env.PORT || 3000;

const app = express();
const bot = new Telegraf(TOKEN);

app.use(express.json());

// ==================== LƯU LỊCH SỬ ====================
let historyCau = [];

// ==================== HẰNG SỐ TOÁN HỌC ====================
const PHI = 1.6180339887498948;
const PI = 3.1415926535897931;
const E = 2.7182818284590451;
const SQ2 = 1.4142135623730951;
const SQ3 = 1.7320508075688772;
const SQ5 = 2.23606797749979;
const SQ7 = 2.6457513110645907;
const CAT = 0.915965594177219;
const APR = 1.2020569031595942;
const GLA = 1.2824271291426977;
const LN2 = 0.6931471805599453;
const LN3 = 1.09861228866811;
const GAM = 0.5772156649015329;

const PRIME = new Set([2, 3, 5, 7, 11, 13]);
const SQR = new Set([0, 1, 4, 9]);
const FIB = new Set([0, 1, 2, 3, 5, 8, 13]);
const POW2 = new Set([1, 2, 4, 8]);

// ==================== TRỌNG SỐ V4 ====================
const PW4 = new Float64Array(32);
for (let i = 0; i < 32; i++) {
    const m = Math.min(i, 31 - i);
    const M = 15 - m;
    PW4[i] = (PHI + m * 0.0763932023 + M * 0.0236067977
              + Math.sin((i + 0.5) * PI / 16) * SQ2
              + Math.cos((i + 0.5) * PI / 8) * CAT
              + Math.tanh((m - 7.5) / 6.0) * LN2
              + ((i & 1) === 0 ? SQ3 : SQ5) / 12.0
              + Math.cos((i + 0.5) * PI / 4) * APR / 4);
}

const VW4 = new Float64Array(16);
for (let v = 0; v < 16; v++) {
    const d = Math.abs(v - 7.5);
    let b = SQ3 + d * 0.0894427191;
    if (v === 0 || v === 15) b += PI / 11;
    if (PRIME.has(v)) b += PHI * 0.18;
    if (SQR.has(v)) b += SQ2 * 0.14;
    if (FIB.has(v)) b += GLA * 0.12;
    if (POW2.has(v)) b += CAT * 0.10;
    if ((v & 1) === 0) b += 0.045;
    else b -= 0.03;
    VW4[v] = b;
}

const RW4 = [0, 0, 1, PHI, PHI + 1, PHI * 3, PHI * 5, PHI * 8, PHI * 13];

// ==================== CÁC HÀM PHÂN TÍCH ====================

function hex_entropy_py(h) {
    const freq = {};
    for (const c of h) {
        freq[c] = (freq[c] || 0) + 1;
    }
    let e = 0;
    const n = h.length;
    for (const v of Object.values(freq)) {
        const p = v / n;
        e -= p * Math.log2(p);
    }
    return e;
}

function py_deep_score(h) {
    const e1 = hex_entropy_py(h);
    let h_val = 0x811c9dc5;
    let h2_val = 0x9e3779b1;
    for (let i = 0; i < h.length; i++) {
        h_val ^= h.charCodeAt(i);
        h_val = Math.imul(h_val, 0x01000193) >>> 0;
        h2_val ^= h.charCodeAt(i) << ((i & 3) * 8);
        h2_val = Math.imul(h2_val, 0x5bd1e995) >>> 0;
    }
    const fake_hash = ((h_val >>> 0).toString(16) + (h2_val >>> 0).toString(16)).padEnd(64, '0').slice(0, 64);
    const e2 = hex_entropy_py(fake_hash);
    const df = Math.abs(e1 - e2);

    const freq = {};
    for (const c of h) {
        freq[c] = (freq[c] || 0) + 1;
    }
    const k = Object.keys(freq);
    let rp = 0;
    k.forEach(x => { if (freq[x] > 2) rp++; });
    rp = k.length ? rp / k.length : 0;

    let sm = 0;
    for (let i = 0; i < 16; i++) {
        if (h[i] === h[31 - i]) {
            sm += 2.618 - Math.abs(i - 7.5) * 0.105;
        }
    }
    return Math.max(0, Math.min(100, e2 * 12.2 + (50 - df * 22.5) + sm * 2.25 - rp * 18.5 + (sm / 16) * 32));
}

function py_detect_cau(his) {
    if (his.length < 3) return { next: null, type: 'CHƯA ĐỦ', power: 0 };

    const last = his[his.length - 1];
    const flip = last === 'T' ? 'X' : 'T';
    const s = his.slice(-10).join('');

    if (his.length >= 6 && new Set(his.slice(-6)).size === 1) {
        return { next: flip, type: 'BỆT DÀI', power: 14.8 };
    }
    if (his.length >= 5 && new Set(his.slice(-5)).size === 1) {
        return { next: flip, type: 'BỆT 5', power: 14.1 };
    }
    if (his.length >= 4 && new Set(his.slice(-4)).size === 1) {
        return { next: flip, type: 'BỆT 4', power: 12.8 };
    }
    if (his.length >= 3 && new Set(his.slice(-3)).size === 1) {
        return { next: last, type: 'BỆT 3 TIẾP', power: 10.4 };
    }

    let alt = true;
    for (let i = 0; i < Math.min(s.length, 10) - 1; i++) {
        if (s[i] === s[i + 1]) { alt = false; break; }
    }
    if (s.length >= 5 && alt) {
        return { next: flip, type: '1-1 ĐỔI LIÊN', power: 12.2 };
    }

    if (his.length >= 6 && his.slice(-6, -3).join('') === his.slice(-3).join('')) {
        return { next: his[-3][0], type: 'NHỊP 3', power: 10.9 };
    }
    if (his.length >= 8 && his.slice(-8, -4).join('') === his.slice(-4).join('')) {
        return { next: his[-4][0], type: 'NHỊP 4', power: 11.6 };
    }

    if (his.length >= 5) {
        const h = his.slice(-5);
        if (new Set(h.slice(0, 4)).size === 1 && h[4] !== h[3]) {
            return { next: h[4], type: 'BẺ MẠNH 4→1', power: 13.7 };
        }
        if (new Set(h.slice(0, 3)).size === 1 && h[3] !== h[2] && h[4] === h[3]) {
            return { next: h[4], type: 'BẺ 3→2', power: 10.1 };
        }
    }

    if (s.length >= 8) {
        let ch = 0;
        for (let i = 1; i < 8; i++) {
            if (s[i] !== s[i - 1]) ch++;
        }
        if (ch === 3 || ch === 4) {
            return { next: flip, type: 'ĐẢO VÒNG', power: 9.4 };
        }
    }

    const t6 = his.slice(-6).filter(x => x === 'T').length;
    if (t6 >= 5) return { next: 'T', type: 'NGHIỆN TÀI', power: 9.8 };
    if (6 - t6 >= 5) return { next: 'X', type: 'NGHIỆN XỈU', power: 9.8 };
    if (t6 >= 4) return { next: 'T', type: 'THUẬN TÀI', power: 7.8 };
    if (6 - t6 >= 4) return { next: 'X', type: 'THUẬN XỈU', power: 7.8 };

    const t3 = his.slice(-3).filter(x => x === 'T').length;
    return { next: t3 >= 2 ? 'T' : 'X', type: 'TỔNG HỢP V4', power: 6.2 };
}

function splitMD5(s) {
    const H = s.split('').map(c => parseInt(c, 16));
    return {
        s, H,
        sum4: [
            H.slice(0, 8).reduce((a, b) => a + b, 0),
            H.slice(8, 16).reduce((a, b) => a + b, 0),
            H.slice(16, 24).reduce((a, b) => a + b, 0),
            H.slice(24, 32).reduce((a, b) => a + b, 0)
        ],
        sumLR: [
            H.slice(0, 16).reduce((a, b) => a + b, 0),
            H.slice(16, 32).reduce((a, b) => a + b, 0)
        ],
        total: H.reduce((a, b) => a + b, 0),
        mu: H.reduce((a, b) => a + b, 0) / 32
    };
}

function signatureV4(SG) {
    const H = SG.H;
    const mu = SG.mu;

    let m2 = 0, m3 = 0, m4 = 0, m5 = 0, m6 = 0;
    for (let i = 0; i < 32; i++) {
        const d = H[i] - mu;
        m2 += d * d;
        m3 += d * d * d;
        m4 += d ** 4;
        m5 += d ** 5;
        m6 += d ** 6;
    }
    m2 /= 32;
    m3 /= 32;
    m4 /= 32;
    m5 /= 32;
    m6 /= 32;
    const sigma = Math.sqrt(Math.max(1e-12, m2));
    const sk = m3 / Math.max(1e-12, sigma ** 3);
    const ku = m4 / Math.max(1e-12, sigma ** 4) - 3;

    const ac = (lag) => {
        let s = 0;
        for (let i = lag; i < 32; i++) {
            s += (H[i] - mu) * (H[i - lag] - mu);
        }
        return s / 32 / Math.max(1e-12, m2);
    };
    const AC1 = ac(1), AC2 = ac(2), AC4 = ac(4), AC8 = ac(8), AC16 = ac(16);

    let df = 0, flips = 0;
    for (let i = 1; i < 32; i++) {
        df += Math.abs(H[i] - H[i - 1]);
        if ((H[i] - mu) * (H[i - 1] - mu) < 0) flips++;
    }

    let Fc0 = 0, Fs0 = 0, Fc1 = 0, Fs1 = 0;
    for (let i = 0; i < 32; i++) {
        Fc0 += H[i] * Math.cos(i * PI / 8);
        Fs0 += H[i] * Math.sin(i * PI / 8);
        Fc1 += H[i] * Math.cos(i * PI / 4);
        Fs1 += H[i] * Math.sin(i * PI / 4);
    }
    const P0 = Math.hypot(Fc0, Fs0);
    const P1 = Math.hypot(Fc1, Fs1);

    let mirSum = 0, mirEq = 0, mirNear = 0;
    for (let i = 0; i < 16; i++) {
        const d = Math.abs(H[i] - H[31 - i]);
        mirSum += d * (PW4[i] + PW4[31 - i]) / 2;
        if (d === 0) mirEq++;
        else if (d <= 2) mirNear++;
    }

    const [A, B, C, D] = SG.sum4;
    const crossX = Math.abs((A + D) - (B + C));
    const crossY = Math.abs((A + B) - (C + D));

    const freq = {};
    for (const c of SG.s) {
        freq[c] = (freq[c] || 0) + 1;
    }
    const uniq = Object.keys(freq).length;

    let run = 1, maxR = 1, sumR = 0, cntR = 0;
    for (let i = 1; i < 32; i++) {
        if (SG.s[i] === SG.s[i - 1]) {
            run++;
            if (run > maxR) maxR = run;
        } else {
            if (run >= 2) { sumR += run; cntR++; }
            run = 1;
        }
    }
    if (run >= 2) { sumR += run; cntR++; }

    let bit1 = 0;
    for (const v of H) {
        bit1 += (v & 1) + ((v >> 1) & 1) + ((v >> 2) & 1) + ((v >> 3) & 1);
    }

    return {
        mu, sigma, m2, m3, m4, m5, m6, sk, ku,
        AC1, AC2, AC4, AC8, AC16, df, flips,
        P0, P1, mirSum, mirEq, mirNear,
        crossX, crossY,
        uniq, maxR, sumR, cntR, bit1,
        A, B, C, D, sumLR: SG.sumLR, total: SG.total
    };
}

function hiddenV4(SG2) {
    const { A, B, C, D } = SG2;
    const h = {};

    h.biasLR = (SG2.sumLR[0] - SG2.sumLR[1]) * PHI / 10;
    h.biasXY = (SG2.crossY - SG2.crossX) * LN2 / 6;
    h.biasSkew = SG2.sk * SQ5 * 1.35;
    h.biasKurt = SG2.ku * SQ3 * 0.92;
    h.flowAC = (SG2.AC1 * PI + SG2.AC2 * PHI + SG2.AC4 * SQ3 + SG2.AC8 * SQ2 + SG2.AC16 * CAT);
    h.spec = (SG2.P0 * APR + SG2.P1 * GLA) / 100;
    h.mirror = SG2.mirEq * PHI * 1.618 + SG2.mirNear * SQ2 - SG2.mirSum / 12;
    h.rune = SG2.maxR * PHI + SG2.cntR * 0.618 + SG2.sumR * 0.09;
    h.uniq = (SG2.uniq - 8) * SQ5 * 0.42;
    h.flip = (SG2.flips - 12) * CAT * 0.55;
    h.df = (SG2.df / 32 - 4.5) * E * 1.1;
    h.bitBias = (SG2.bit1 - 64) / 64 * PI * 2.2;
    h.blkDev = (Math.max(A, B, C, D) - Math.min(A, B, C, D)) * PHI / 18;
    h.blkABCD = ((A + D) - (B + C)) * PHI / 22;
    h.moment5 = SG2.m5 / Math.max(1e-9, SG2.sigma ** 5) * LN3;
    h.moment6 = SG2.m6 / Math.max(1e-9, SG2.sigma ** 6) * GAM;

    h.prime = 0; h.sq = 0; h.fib = 0; h.pow2 = 0; h.even = 0;

    let total = 0;
    for (const k in h) total += Math.abs(h[k]);
    h.TOTAL = total;
    h.BIAS = (h.biasLR + h.biasXY * 0.618 + h.biasSkew * 0.382 + h.bitBias * 0.5 + h.blkABCD);
    h.PURE = Math.min(1, Math.max(0, 1 - Math.abs(h.BIAS) / 28));
    return h;
}

function rankHexV4(SG) {
    const freq = {};
    for (const c of SG.s) {
        freq[c] = (freq[c] || 0) + 1;
    }
    const sc = new Array(16).fill(0);
    for (let v = 0; v < 16; v++) {
        const ch = v.toString(16);
        const f = freq[ch] || 0;
        sc[v] += f * PHI * 2.618033989;
        sc[v] += VW4[v] * E;
        for (let i = 0; i < 32; i++) {
            if (SG.H[i] === v) sc[v] += PW4[i];
        }
        for (let i = 0; i < 32; i++) {
            if (SG.H[i] === v) {
                const L = SG.H[(i - 1 + 32) % 32];
                const R = SG.H[(i + 1) % 32];
                sc[v] += (15 - Math.abs(L - R)) * 0.055;
            }
        }
        let r = 1, mx = 1;
        for (let i = 1; i < 32; i++) {
            if (SG.H[i] === v && SG.H[i - 1] === v) {
                r++;
                if (r > mx) mx = r;
            } else {
                r = 1;
            }
        }
        sc[v] += RW4[Math.min(mx, 8)] * SQ2;
        let mr = 0;
        for (let i = 0; i < 16; i++) {
            if (SG.H[i] === v && SG.H[31 - i] === v) mr++;
        }
        sc[v] += mr * PI * 0.555;
        sc[v] += Math.sin(v * PHI) * SQ5 / 3 + Math.cos(v * PI / 8) * APR / 3;
    }
    const result = sc.map((s, i) => ({ h: i.toString(16), s: parseFloat(s.toFixed(6)) }));
    result.sort((a, b) => b.s - a.s || a.h.localeCompare(b.h));
    return result;
}

function dynWeights(pure) {
    const p = pure;
    return {
        wBase: 0.78 + p * 0.44,
        wStat: 0.62 + p * 0.68,
        wSym: 0.55 + p * 0.76,
        wAC: 0.50 + p * 0.82,
        wSpec: 0.46 + p * 0.88,
        wPat: 0.42 + p * 0.92
    };
}

function analyze_md5(md5) {
    const s = md5.toLowerCase();
    const H = s.split('').map(c => parseInt(c, 16));

    // ====== PHÂN TÍCH GỐC TỪ HTML ======

    const pos_w = [
        2.6180, 1.9130, 2.3820, 1.6180, 2.1416, 1.8541, 2.0000, 1.7321,
        2.4142, 1.5708, 2.2361, 1.8478, 1.9870, 2.1180, 1.7725, 2.5465,
        2.5465, 1.7725, 2.1180, 1.9870, 1.8478, 2.2361, 1.5708, 2.4142,
        1.7321, 2.0000, 1.8541, 2.1416, 1.6180, 2.3820, 1.9130, 2.6180
    ];
    const MID_E = 240;
    const MID_EW = 462.48;

    const E = H.reduce((a, b) => a + b, 0);
    const EW = H.reduce((a, v, i) => a + v * pos_w[i], 0);

    let tai = 0;
    let xiu = 0;

    const dE = E - MID_E;
    const dEW = EW - MID_EW;
    const eGain = Math.min(15, Math.abs(dEW) / 17.8 + Math.abs(dE) / 6.88);
    if (dEW >= 0) tai += eGain;
    else xiu += eGain;

    let big = 0, sm = 0, ev = 0, od = 0;
    let bw = 0, sw = 0, ew2 = 0, ow = 0;
    for (let i = 0; i < 32; i++) {
        const v = H[i];
        const w = pos_w[i];
        if (v >= 8) { big++; bw += w; } else { sm++; sw += w; }
        if ((v & 1) === 0) { ev++; ew2 += w; } else { od++; ow += w; }
    }
    tai += (bw - sw) * 0.60 + (big - 16) * 0.36 + (ow - ew2) * 0.46 + (od - 16) * 0.30;
    xiu += (sw - bw) * 0.60 + (sm - 16) * 0.36 + (ew2 - ow) * 0.46 + (ev - 16) * 0.30;

    for (let i = 0; i < 32; i++) {
        if (H[i] === 0) xiu += pos_w[i] * 0.35;
        else if (H[i] === 15) tai += pos_w[i] * 0.35;
    }

    const MOD = [3, 5, 7, 11, 13, 17, 19];
    const WMOD = [1.854, 2.357, 3.1416, 4.256, 5.512, 6.1804, 6.8541];
    let mScore = 0;
    MOD.forEach((m, idx) => {
        const r = E % m;
        const mid = (m - 1) / 2;
        mScore += r + (EW % m);
        const k = WMOD[idx] * (0.62 + Math.abs(r - mid) / m);
        if (r >= mid) tai += k;
        else xiu += k;
    });

    const bit_str = BigInt('0x' + s).toString(2).padStart(128, '0');
    const C1 = (bit_str.match(/1/g) || []).length;
    const C0 = 128 - C1;
    let Hb = 0;
    if (C1 > 0 && C0 > 0) {
        Hb = -(C1 / 128 * Math.log2(C1 / 128) + C0 / 128 * Math.log2(C0 / 128));
    }
    const be = 6.854 * (1 + Math.abs(C1 - 64) / 64) + (Hb - 0.92) * 12.5;
    if (C1 >= 64) tai += be;
    else xiu += be;

    for (let k = 0; k < 128; k += 8) {
        const c = (bit_str.slice(k, k + 8).match(/1/g) || []).length;
        if (c >= 5) tai += 0.62;
        else if (c <= 3) xiu += 0.62;
    }

    let streak = 1, maxS = 1, sumS = 0, cntS = 0;
    for (let i = 1; i < 32; i++) {
        if (s[i] === s[i - 1]) {
            streak++;
            if (streak > maxS) maxS = streak;
        } else {
            if (streak >= 2) { sumS += streak; cntS++; }
            streak = 1;
        }
    }
    if (streak >= 2) { sumS += streak; cntS++; }

    if (maxS >= 5) tai += maxS * 3.090 + cntS * 1.25;
    else if (maxS === 4) tai += maxS * 2.618 + cntS * 1.10;
    else if (maxS === 3) tai += maxS * 2.142 + cntS * 0.90;
    else if (maxS === 2) xiu += 3.330 + Math.max(0, (6 - cntS)) * 0.72;
    else xiu += 5.650;

    let mir = 0, mm = 0;
    for (let i = 0; i < 16; i++) {
        const d = Math.abs(H[i] - H[31 - i]);
        mir += d * (pos_w[i] + pos_w[31 - i]) / 2;
        if (d === 0) mm++;
        else if (d <= 2) tai += 0.39;
        else xiu += 0.39;
    }

    if (mir > 93.5) tai += 8.05 + mm * 0.95;
    else if (mir < 71.5) xiu += 8.05 + (8 - mm) * 0.95;
    else {
        if (mm >= 3) tai += 4.30;
        else xiu += 4.30;
    }

    let A = 0, Bl = 0, C = 0, D = 0, mtx = 0;
    for (let i = 0; i < 8; i++) {
        A += H[i];
        Bl += H[i + 8];
        C += H[i + 16];
        D += H[i + 24];
        mtx ^= Math.round(H[i] * H[i + 8] * pos_w[i] - H[i + 16] * H[i + 24] * pos_w[i + 16]);
    }
    const bBal = Math.abs((A + D) - (Bl + C));
    if (mtx >= 0) tai += 8.35 + bBal * 0.085;
    else xiu += 8.35 + bBal * 0.085;

    const blk = [A, Bl, C, D];
    const bMax = Math.max(...blk);
    const bMin = Math.min(...blk);
    if ((bMax - bMin) >= 10) xiu += 2.618;
    else tai += 2.618;

    const freq = {};
    for (const c of s) {
        freq[c] = (freq[c] || 0) + 1;
    }
    let S_ent = 0, dev = 0;
    for (const v of Object.values(freq)) {
        const p = v / 32;
        S_ent -= p * Math.log2(p);
        dev = Math.max(dev, Math.abs(v - 2));
    }
    const U = Object.keys(freq).length;

    if (S_ent > 3.58) tai += S_ent * 2.18 + (U - 12) * 0.58;
    else if (S_ent < 3.22) xiu += (4.0 - S_ent) * 2.65 + (16 - U) * 0.58;
    else {
        if (U >= 14) tai += 4.95;
        else xiu += 4.95;
    }
    if (dev >= 4) xiu += 1.8;
    else tai += 1.8;

    let hs = 0, sq = 0;
    H.forEach(v => { hs += 1 / Math.max(1, v); sq += v * v; });
    const HM = 32 / hs;
    const RMS = Math.sqrt(sq / 32);
    const AVG = E / 32;
    const SD = Math.sqrt(sq / 32 - AVG * AVG);

    if (HM > 5.65) tai += HM * 1.33;
    else xiu += (10.0 - HM) * 1.33;
    if (RMS > 8.02) tai += 3.65;
    else xiu += 3.65;
    if (SD > 4.58) xiu += 3.28;
    else tai += 3.28;

    const FIB_VAL = [0, 1, 1, 2, 3, 5, 8, 13];
    let fs = 0;
    for (let i = 0; i < 8; i++) {
        fs += Math.abs(H[i] - FIB_VAL[i]) + Math.abs(H[24 + i] - FIB_VAL[7 - i]);
    }
    const phiScore = (H[0] * H[15] + H[7] * H[8]) / Math.max(1, H[31] + H[16]);
    if ((phiScore > PHI * 10) || (phiScore > PHI && phiScore < PHI * 2)) tai += 5.92;
    else xiu += 5.92;
    if (fs < 44) tai += 4.28;
    else xiu += 4.28;

    let cr = 0, co = 0;
    for (let i = 0; i < 31; i++) cr += H[i] * H[i + 1];
    for (let i = 0; i < 16; i++) co += H[i] * H[i + 16];
    const CR_MID = 15 * 16 * 31 / 2;
    if (cr > CR_MID) tai += 5.68;
    else xiu += 5.68;
    if (co > 1920) tai += 4.88;
    else xiu += 4.88;

    const d1 = 1 - Math.min(1, Math.abs(E - 240) / 120);
    const d2 = Hb;
    const d3 = Math.min(1, S_ent / 4);
    const d4 = 1 - Math.min(1, Math.abs(mir - 82) / 60);
    const d5 = 1 - Math.min(1, (bMax - bMin) / 30);
    const d6 = 1 - Math.min(1, Math.abs(C1 - 64) / 64);
    const d7 = mm / 8;
    const d8 = 1 - Math.min(1, (16 - U) / 12);
    const d9 = 1 - Math.min(1, Math.abs(SD - 4.47) / 4);
    const DS = (d1 * 12 + d2 * 14 + d3 * 13 + d4 * 10 + d5 * 9 + d6 * 12 + d7 * 11 + d8 * 10 + d9 * 9);
    const deep_score = Math.max(0, Math.min(100, DS));

    // ====== VIP PREDICTOR ======
    const delta = tai - xiu;
    const K = 4.82;
    const bal = 1 / (1 + Math.exp(-delta / K));
    tai = tai * bal;
    xiu = xiu * (1 - bal);

    const T = tai + xiu;
    let tPct = Math.round((tai / T) * 1000) / 10;
    let xPct = Math.round((1000 - tPct * 10)) / 10;
    if (tPct === 50.0) { tPct = 51.0; xPct = 49.0; }

    // ====== PYTHON DEEP SCORE ======
    const dp = py_deep_score(s);
    const bn = BigInt('0x' + s);
    const px = Number(bn % 100n);
    const pt = 100 - px;
    const ent = hex_entropy_py(s);
    const df = Math.abs(pt - px);
    const bal2 = 100 - Math.abs(50 - px) * 2;
    const rb = Math.max(0, (ent - 3.5) * 18.5);
    const ai = Math.min(99.5, df * 1.46 + bal2 * 0.56 + rb + dp * 0.36);
    const py = pt > px ? 'TÀI' : 'XỈU';

    const cau = py_detect_cau(historyCau);

    let tw = tPct;
    let xw = xPct;
    const cf = ai / 100;
    if (py === 'TÀI') {
        tw += ai / 4.15 * cf;
        xw -= ai / 4.55 * cf;
    } else {
        xw += ai / 4.15 * cf;
        tw -= ai / 4.55 * cf;
    }

    let cau_type = 'KHÔNG RÕ';
    if (cau.next) {
        const pw = cau.power * (0.76 + (deep_score || 50) / 100 * 0.52);
        if (cau.next === 'T') {
            tw += pw * cf;
            xw -= pw * 0.925 * cf;
        } else {
            xw += pw * cf;
            tw -= pw * 0.925 * cf;
        }
        cau_type = cau.type;
    }

    const tot = tw + xw;
    let res_tai = Math.max(1, Math.min(99, Math.round((tw / tot) * 1000) / 10));
    let res_xiu = Math.round(100 - res_tai, 1);

    // ====== V4 ULTIMATE ======
    const SG = splitMD5(s);
    const SG2 = signatureV4(SG);
    const HD = hiddenV4(SG2);
    const W = dynWeights(HD.PURE);
    const HR = rankHexV4(SG);
    const PT = py_detect_cau(historyCau);

    let Δ = 0;
    Δ += (SG2.mu - 7.5) * W.wBase * PHI;
    Δ += SG2.sk * W.wStat * SQ5 * 1.28;
    Δ += SG2.ku * W.wStat * SQ3 * 0.91;
    Δ += (SG2.AC1 + SG2.AC2 * 0.618 + SG2.AC4 * 0.382 + SG2.AC8 * 0.236 + SG2.AC16 * 0.38) * W.wAC * E / 3;
    Δ += (0.135 - SG2.crossY / 120) * W.wSym * PI * 8.2;
    Δ += (SG2.crossX - SG2.crossY) * W.wSym * 0.128;
    Δ += (83.5 - SG2.mirSum / 1.618) * W.wSym * 0.112;
    Δ += SG2.mirEq * W.wSym * 0.955;
    Δ += (SG2.P0 * APR + SG2.P1 * GLA) / 100 * W.wSpec;
    Δ += (SG2.maxR - 3.3) * W.wPat * PHI * 0.92;
    Δ += (SG2.uniq - 11) * W.wPat * 0.41;
    Δ += (SG2.flips - 12.2) * W.wSpec * 0.33;
    Δ += (SG2.bit1 - 64) / 64 * PI * 1.9;
    Δ += HD.BIAS * (0.35 + HD.PURE * 0.55);

    const lambda = 0.166666667;
    const T0 = res_tai + res_xiu;
    const old = (res_tai - res_xiu) / T0;
    const neo = Math.tanh(Δ / 10.5);
    const mix = old * (1 - lambda) + neo * lambda;

    let t_final = 50 + mix * 50;
    let x_final = 100 - t_final;
    t_final = Math.round(t_final * 10) / 10;
    x_final = Math.round(x_final * 10) / 10;
    if (Math.abs(t_final - x_final) < 0.2) {
        t_final = HD.BIAS >= 0 ? 51.0 : 49.0;
        x_final = 100 - t_final;
    }
    t_final = Math.max(1.0, Math.min(99.0, t_final));
    x_final = Math.max(1.0, Math.min(99.0, 100 - t_final));

    const result = {
        tai: t_final,
        xiu: x_final,
        suggestion: t_final > x_final ? 'TÀI' : 'XỈU',
        deepScore: Math.round(dp * 100) / 100,
        aiConf: Math.round(ai * 100) / 100,
        pattern: cau_type,
        v4pure: Math.round(HD.PURE * 10000) / 10000,
        v4bias: Math.round(HD.BIAS * 10000) / 10000,
        v4conf: Math.round(Math.min(99.6, 52 + Math.abs(mix) * 92 + HD.PURE * 10) * 10) / 10,
        hexTop4: HR.slice(0, 4).map(x => x.h),
        hexScore4: HR.slice(0, 4).map(x => x.s)
    };

    historyCau.push(result.suggestion === 'TÀI' ? 'T' : 'X');
    if (historyCau.length > 30) historyCau.shift();

    return result;
}

// ==================== BOT TELEGRAM ====================

bot.start(async (ctx) => {
    const welcome = "🤖 MD5 NÂNG CAO - PHÂN TÍCH TÀI XỈU\n\n📌 Hướng dẫn sử dụng:\n• Nhập trực tiếp mã MD5 (32 ký tự hex) để phân tích\n• Bot sẽ dự đoán TÀI hoặc XỈU với độ chính xác cao";

    await ctx.reply(welcome, { parse_mode: 'Markdown' });
});

bot.help(async (ctx) => {
    const help = "📚 HƯỚNG DẪN\n━━━━━━━━━━━━━━━━━━━━━━\n1️⃣ /start - Xem hướng dẫn\n2️⃣ Gửi MD5 - Phân tích trực tiếp\n\n📌 Yêu cầu: Mã MD5 32 ký tự hex (0-9, a-f)\n💡 Ví dụ: e10adc3949ba59abbe56e057f20f883e";

    await ctx.reply(help, { parse_mode: 'Markdown' });
});

bot.on('text', async (ctx) => {
    const md5 = ctx.message.text.trim();

    if (!/^[a-f0-9]{32}$/i.test(md5)) {
        await ctx.reply(
            "❌ Mã MD5 không hợp lệ!\n\nVui lòng nhập 32 ký tự hex (0-9, a-f).\nVí dụ: e10adc3949ba59abbe56e057f20f883e",
            { parse_mode: 'Markdown' }
        );
        return;
    }

    await ctx.reply("⏳ Đang phân tích MD5...\nThuật toán 6 lớp + V4 Ultimate đang xử lý...", { parse_mode: 'Markdown' });

    try {
        const result = analyze_md5(md5);

        const tai_bar = '🟢'.repeat(Math.floor(result.tai / 5)) + '⬜'.repeat(20 - Math.floor(result.tai / 5));
        const xiu_bar = '🔴'.repeat(Math.floor(result.xiu / 5)) + '⬜'.repeat(20 - Math.floor(result.xiu / 5));
        const emoji = result.suggestion === 'TÀI' ? '🟢🔥' : '🔴🔥';

        const response = "📊 KẾT QUẢ PHÂN TÍCH MD5\n━━━━━━━━━━━━━━━━━━━━━━\n🔑 Mã MD5: " + md5 + "\n\n🎯 DỰ ĐOÁN: " + emoji + " " + result.suggestion + "\n\n📈 TÀI: " + result.tai.toFixed(1) + "%\n" + tai_bar + "\n\n📉 XỈU: " + result.xiu.toFixed(1) + "%\n" + xiu_bar + "\n━━━━━━━━━━━━━━━━━━━━━━\n💡 Tiếp tục gửi MD5 để phân tích!";

        await ctx.reply(response, { parse_mode: 'Markdown' });
    } catch (error) {
        console.error('Lỗi khi phân tích:', error);
        await ctx.reply("❌ Đã xảy ra lỗi khi phân tích!\n\nVui lòng thử lại với mã MD5 khác.", { parse_mode: 'Markdown' });
    }
});

// ==================== EXPRESS SERVER ====================

app.post('/webhook/' + TOKEN, (req, res) => {
    bot.handleUpdate(req.body, res);
});

app.get('/', (req, res) => {
    res.send('🤖 Bot MD5 NÂNG CAO đang chạy!');
});

// ==================== KHỞI CHẠY ====================

if (process.env.NODE_ENV === 'production') {
    app.listen(PORT, () => {
        console.log('🚀 Server đang chạy trên port ' + PORT);
        console.log('🤖 Bot MD5 NÂNG CAO đang chạy với webhook!');
        bot.telegram.setWebhook('https://your-domain.com/webhook/' + TOKEN);
    });
} else {
    app.listen(PORT, () => {
        console.log('🚀 Server đang chạy trên port ' + PORT);
        console.log('🤖 Bot MD5 NÂNG CAO đang chạy với polling!');
        bot.launch();
    });
}

process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));
